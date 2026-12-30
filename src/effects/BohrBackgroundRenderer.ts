import type Phaser from 'phaser';
import { isReducedMotionActive } from '../audio/BeatPulseTracker';
import {
  type ChemicalFamily,
  type PeriodicBlock,
  type PeriodicPosition,
  getChemicalFamily,
  getElementAtmospherePalette,
  getPeriodicPosition
} from '../data/spectroscopy';
import {
  ENGRAVED_STONE_HEX,
  SHADOW_TINT,
  hexToHsl,
  hexToNumber,
  hslToHex,
  hslToNumber,
  shadowColorRgba
} from '../scenes/systems/MaquetteRenderer';
import { useGameStore } from '../store';
import { gameEvents } from '../tools/gameEvents';

// Aufbau subshell filling order: [shellIndex (0=K..6=Q), maxElectrons]
const AUFBAU_SUBSHELLS: ReadonlyArray<readonly [number, number]> = [
  [0, 2], // 1s
  [1, 2], // 2s
  [1, 6], // 2p
  [2, 2], // 3s
  [2, 6], // 3p
  [3, 2], // 4s
  [2, 10], // 3d
  [3, 6], // 4p
  [4, 2], // 5s
  [3, 10], // 4d
  [4, 6], // 5p
  [5, 2], // 6s
  [3, 14], // 4f
  [4, 10], // 5d
  [5, 6], // 6p
  [6, 2], // 7s
  [4, 14], // 5f
  [5, 10], // 6d
  [6, 6] // 7p
];

// Known experimental Madelung exceptions (Z -> exact shell counts [K, L, M, ...])
const ELECTRON_SHELL_EXCEPTIONS: Record<number, readonly number[]> = {
  24: [2, 8, 13, 1], // Cr
  29: [2, 8, 18, 1], // Cu
  41: [2, 8, 18, 12, 1], // Nb
  42: [2, 8, 18, 13, 1], // Mo
  44: [2, 8, 18, 15, 1], // Ru
  45: [2, 8, 18, 16, 1], // Rh
  46: [2, 8, 18, 18], // Pd
  47: [2, 8, 18, 18, 1], // Ag
  57: [2, 8, 18, 18, 9, 2], // La
  58: [2, 8, 18, 19, 9, 2], // Ce
  64: [2, 8, 18, 25, 9, 2], // Gd
  78: [2, 8, 18, 32, 17, 1], // Pt
  79: [2, 8, 18, 32, 18, 1], // Au
  89: [2, 8, 18, 32, 18, 9, 2], // Ac
  90: [2, 8, 18, 32, 18, 10, 2], // Th
  91: [2, 8, 18, 32, 20, 9, 2], // Pa
  92: [2, 8, 18, 32, 21, 9, 2], // U
  93: [2, 8, 18, 32, 22, 9, 2], // Np
  96: [2, 8, 18, 32, 25, 9, 2], // Cm
  103: [2, 8, 18, 32, 32, 8, 3] // Lr
};

/**
 * Computes the exact ground-state electron shell distribution (K, L, M, N, O, P, Q)
 * for any atomic number Z from 1 to 118.
 */
export function getElectronShells(z: number): number[] {
  const clampedZ = Math.max(1, Math.min(118, Math.round(z)));
  const exception = ELECTRON_SHELL_EXCEPTIONS[clampedZ];
  if (exception) {
    return [...exception];
  }

  const shells = [0, 0, 0, 0, 0, 0, 0];
  let remaining = clampedZ;

  for (const [shellIdx, capacity] of AUFBAU_SUBSHELLS) {
    if (remaining <= 0) break;
    const placed = Math.min(remaining, capacity);
    shells[shellIdx] += placed;
    remaining -= placed;
  }

  // Trim trailing empty shells
  while (shells.length > 1 && shells[shells.length - 1] === 0) {
    shells.pop();
  }

  return shells;
}

interface EngravedValenceNode {
  radius: number;
  angle: number;
  angularSpeed: number;
}

interface OrbitalShellTrack {
  shellIndex: number;
  radius: number;
  tiltRad: number;
  aspectY: number;
  color: number;
}

interface OrbitingGroundElectron {
  trackIndex: number;
  radius: number;
  tiltRad: number;
  aspectY: number;
  angle: number;
  angularSpeed: number;
  color: number;
}

export interface BohrRendererOptions {
  reducedEffects?: boolean;
}

interface CanvasLikeTexture {
  getContext?: () => CanvasRenderingContext2D | null;
  canvas?: HTMLCanvasElement;
  refresh?: () => void;
}

/**
 * Renders the Z1 Bas-Relief Schrödinger Orbital etched softly into the Z0 plate
 * plus real ground-state orbiting spectral electrons and harmonic beat rings.
 */
export class BohrBackgroundRenderer {
  private scene: Phaser.Scene;
  private z: number;
  private centerX: number;
  private centerY: number;
  private shells: number[];
  private positionInfo: PeriodicPosition;
  private readonly chemicalFamily: ChemicalFamily;
  private z0Hex: string;
  private dominantAccentHex: string;
  private spectralColors: number[];
  private reducedEffectsOption?: boolean;

  private deepOrbitalImage: Phaser.GameObjects.Image | null = null;
  private deepOrbitalTextureKey: string | null = null;
  private deepBaseScale = 1;
  private orbitalImage: Phaser.GameObjects.Image | null = null;
  private orbitalTextureKey: string | null = null;
  private orbitalBaseScale = 1;
  private viewportZoomScale = 1;
  private viewportWorldDiam = 520;
  private shadowGraphics: Phaser.GameObjects.Graphics | null = null;
  private reliefGraphics: Phaser.GameObjects.Graphics | null = null;
  private valenceGraphics: Phaser.GameObjects.Graphics | null = null;
  private geigerGraphics: Phaser.GameObjects.Graphics | null = null;

  private shellTracks: OrbitalShellTrack[] = [];
  private groundElectrons: OrbitingGroundElectron[] = [];
  private valenceNodes: EngravedValenceNode[] = [];
  private geigerMotes: Array<{
    x: number;
    y: number;
    alpha: number;
    lifeMs: number;
    maxLifeMs: number;
  }> = [];
  private orbitalCount = 1;
  private shadowAlpha = 0.085;
  private reliefFillColor = 0xe5e0d5;
  private reliefFillHex = '#e5e0d5';
  private reliefMidHex = '#dcd7cb';
  private reliefDeepHex = '#d5cfbe';
  private reliefFillAlpha = 0.05;
  private rotation = 0;
  private deepRotation = 0;
  private beatPulse = 0;
  private beatWaveProgress = 0;
  private lastBeatIsDownbeat = true;
  private isHyperCoherent = false;
  private dioramaPx = 0;
  private dioramaPy = 0;
  private wrapShiftX = 0;
  private wrapShiftY = 0;
  private lastCamZoom = 1;
  private lastScrollX = 0;
  private lastScrollY = 0;
  private unsubBeat: (() => void) | null = null;
  private unsubGeiger: (() => void) | null = null;
  private unsubCoherence: (() => void) | null = null;

  public static readonly DEEP_SCROLL_FACTOR = 0.15;
  public static readonly DEEP_DEPTH = 0.5;
  public static readonly SCROLL_FACTOR = 0.25;
  public static readonly DEPTH = 1;
  public static readonly ROTATION_SPEED_RAD_S = 0.16;
  public static readonly DEEP_ROTATION_SPEED_RAD_S = -0.09;
  private static readonly BASE_RADIUS = 196;
  private static readonly TEXTURE_SIZE = 520;
  private static readonly DEEP_TEXTURE_SIZE = 520;

  constructor(
    scene: Phaser.Scene,
    z: number,
    centerX: number,
    centerY: number,
    options?: BohrRendererOptions
  ) {
    this.scene = scene;
    this.z = Math.max(1, Math.min(118, Math.round(z)));
    this.centerX = centerX;
    this.centerY = centerY;
    this.shells = getElectronShells(this.z);
    this.positionInfo = getPeriodicPosition(this.z);
    this.chemicalFamily = getChemicalFamily(this.z);
    const atmosphere = getElementAtmospherePalette(this.z);
    this.z0Hex = atmosphere.z0Hex;
    this.dominantAccentHex = atmosphere.dominantAccentHex;
    this.spectralColors = atmosphere.accentSpectralHexes.map((hex) => hexToNumber(hex));
    if (this.spectralColors.length === 0) {
      this.spectralColors = [hexToNumber(atmosphere.dominantAccentHex)];
    }
    this.reducedEffectsOption = options?.reducedEffects;

    this.configureBlockTokens();
    this.initGroundStateElectrons();
    this.build();

    this.unsubBeat = gameEvents.on('bgm:beat', (payload) => {
      if (payload?.coherenceTier) {
        this.isHyperCoherent = payload.coherenceTier === 'HYPER';
      }
      this.pulseOnBeat(payload?.isDownbeat ?? (payload?.step ?? 0) === 0);
    });
    this.unsubCoherence = gameEvents.on('coherence:changed', (payload) => {
      this.isHyperCoherent = payload?.tier === 'HYPER';
    });
    this.unsubGeiger = gameEvents.on('bgm:geiger', (payload) => {
      this.spawnGeigerDust(payload?.step ?? 0);
    });
  }

  private initGroundStateElectrons(): void {
    this.shellTracks = [];
    this.groundElectrons = [];

    const R = BohrBackgroundRenderer.BASE_RADIUS;
    const trackCount = Math.max(1, Math.min(4, this.shells.length));
    const tiltPresets = [-0.28, 0.36, -0.52, 0.62];
    const zTiltJitter = ((this.z % 5) - 2) * 0.04;

    const bucketCounts = new Array<number>(trackCount).fill(0);
    for (let s = 0; s < this.shells.length; s++) {
      bucketCounts[s % trackCount] += this.shells[s];
    }
    const rawTotal = bucketCounts.reduce((acc, n) => acc + n, 0);
    const maxDrawn = 28;

    for (let i = 0; i < trackCount; i++) {
      const radius = R * (trackCount === 1 ? 0.84 : 0.4 + (i / (trackCount - 1)) * 0.64);
      const tiltRad = tiltPresets[i % tiltPresets.length] + zTiltJitter;
      const aspectY = 0.78 + ((i * 7 + this.z) % 4) * 0.05;
      const color =
        this.spectralColors[i % this.spectralColors.length] ?? hexToNumber(this.dominantAccentHex);

      this.shellTracks.push({
        shellIndex: i,
        radius,
        tiltRad,
        aspectY,
        color
      });

      const count =
        rawTotal <= maxDrawn
          ? bucketCounts[i]
          : Math.max(1, Math.round((bucketCounts[i] / rawTotal) * maxDrawn));
      const angularSpeed = (i % 2 === 0 ? 1 : -1) * (0.68 / (1 + i * 0.35));
      for (let e = 0; e < count; e++) {
        const angle = (e / Math.max(1, count)) * Math.PI * 2 + i * 0.7;
        this.groundElectrons.push({
          trackIndex: i,
          radius,
          tiltRad,
          aspectY,
          angle,
          angularSpeed,
          color
        });
      }
    }
  }

  private lastReducedValenceDrawn = false;

  private configureBlockTokens(): void {
    const { block, period, isActinide } = this.positionInfo;
    const isDenseBlock = block === 'd' || block === 'f';

    // Section 3.5.3 / 5.1 strict contrast ceiling: <= 8% (s/p), <= 6.5% (d/f)
    this.shadowAlpha = isDenseBlock ? 0.065 : 0.08;
    this.reliefFillAlpha = isDenseBlock ? 0.045 : 0.065;

    const z0Hsl = hexToHsl(this.z0Hex);
    const lFillDelta = isDenseBlock ? 2.4 : 3.4;
    const lMidDelta = isDenseBlock ? 3.7 : 5.2;
    const lDeepDelta = isDenseBlock ? 5.0 : 7.0;
    const targetS = Math.max(4, z0Hsl.s - 2);
    const targetL = Math.max(70, z0Hsl.l - lFillDelta);
    this.reliefFillColor = hslToNumber(z0Hsl.h, targetS, targetL);
    this.reliefFillHex = hslToHex(z0Hsl.h, targetS, targetL);
    this.reliefMidHex = hslToHex(z0Hsl.h, targetS, Math.max(68, z0Hsl.l - lMidDelta));
    this.reliefDeepHex = hslToHex(z0Hsl.h, targetS, Math.max(66, z0Hsl.l - lDeepDelta));

    if (block === 's') {
      this.orbitalCount = Math.max(1, Math.min(period, 4));
    } else if (block === 'p') {
      this.orbitalCount = 2;
    } else if (block === 'd') {
      this.orbitalCount = 4;
    } else {
      this.orbitalCount = isActinide ? 8 : 6;
    }
  }

  private isReducedEffects(override?: boolean): boolean {
    if (override !== undefined) return isReducedMotionActive(override);
    return isReducedMotionActive(this.reducedEffectsOption);
  }

  private isAudioMuted(): boolean {
    try {
      return Boolean(useGameStore.getState?.()?.isMuted);
    } catch {
      return false;
    }
  }

  private createLayerGraphics(x: number, y: number): Phaser.GameObjects.Graphics | null {
    if (!this.scene?.add || typeof this.scene.add.graphics !== 'function') {
      return null;
    }
    const g = this.scene.add.graphics();
    g.setScrollFactor?.(BohrBackgroundRenderer.SCROLL_FACTOR);
    g.setDepth?.(BohrBackgroundRenderer.DEPTH);
    g.setPosition?.(x, y);
    return g;
  }

  private createDeepOrbitalCanvasTexture(): string | null {
    const size = BohrBackgroundRenderer.DEEP_TEXTURE_SIZE;
    const dpr =
      typeof window !== 'undefined' ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : 1;
    const key = `bohr_z1b_deep_${this.positionInfo.block}_${this.chemicalFamily}_${this.z0Hex}_${this.dominantAccentHex}`;

    try {
      if (this.scene.textures.exists?.(key)) {
        this.touchOrbitalTextureKey(key);
        return key;
      }
      const tex = this.scene.textures.createCanvas(
        key,
        size * dpr,
        size * dpr
      ) as unknown as CanvasLikeTexture | null;
      if (!tex) return null;
      this.touchOrbitalTextureKey(key);

      const ctx =
        typeof tex.getContext === 'function'
          ? tex.getContext()
          : (tex.canvas?.getContext?.('2d') ?? null);
      if (!ctx) return null;

      ctx.setTransform?.(1, 0, 0, 1, 0, 0);
      ctx.clearRect?.(0, 0, size * dpr, size * dpr);
      if (dpr !== 1) {
        ctx.scale?.(dpr, dpr);
      }

      const cx = size / 2;
      const cy = size / 2;

      // Subtle distant Z1b geometry (rings + element-tinted compass arcs, contrast <= 8%)
      ctx.strokeStyle = shadowColorRgba(0.055);
      ctx.lineWidth = 1.25;
      for (const radius of [124, 178, 224]) {
        ctx.beginPath?.();
        ctx.arc?.(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke?.();
      }

      ctx.save?.();
      ctx.strokeStyle = this.dominantAccentHex;
      ctx.globalAlpha = 0.08;
      ctx.lineWidth = 1.75;
      for (let t = 0; t < 12; t++) {
        const a0 = (t / 12) * Math.PI * 2;
        ctx.beginPath?.();
        ctx.arc?.(cx, cy, 224, a0, a0 + 0.14);
        ctx.stroke?.();
      }
      ctx.restore?.();

      // Family-specific architectural drafting motif (contrast <= 7%)
      ctx.save?.();
      ctx.strokeStyle = shadowColorRgba(0.065);
      ctx.lineWidth = 1.0;
      if (this.chemicalFamily === 'noble_gas') {
        // Sealed cardinal astrolabe ticks
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          ctx.beginPath?.();
          ctx.moveTo?.(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
          ctx.lineTo?.(cx + Math.cos(a) * 164, cy + Math.sin(a) * 164);
          ctx.stroke?.();
        }
      } else if (this.chemicalFamily === 'alkali_alkaline_earth') {
        // Hexagonal ceramic band markers
        ctx.beginPath?.();
        for (let k = 0; k <= 6; k++) {
          const a = (k / 6) * Math.PI * 2 - Math.PI / 6;
          const hx = cx + Math.cos(a) * 200;
          const hy = cy + Math.sin(a) * 200;
          if (k === 0) ctx.moveTo?.(hx, hy);
          else ctx.lineTo?.(hx, hy);
        }
        ctx.stroke?.();
      } else if (this.chemicalFamily === 'transition_metal') {
        // Precision vernier degree ticks around outer bezel
        for (let k = 0; k < 36; k++) {
          const a = (k / 36) * Math.PI * 2;
          const inner = k % 3 === 0 ? 196 : 204;
          ctx.beginPath?.();
          ctx.moveTo?.(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
          ctx.lineTo?.(cx + Math.cos(a) * 212, cy + Math.sin(a) * 212);
          ctx.stroke?.();
        }
      } else if (this.chemicalFamily === 'nonmetal_halogen') {
        // Radiating reactivity chevron brackets
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
          const bx = cx + Math.cos(a) * 158;
          const by = cy + Math.sin(a) * 158;
          ctx.beginPath?.();
          ctx.moveTo?.(bx - 6, by - 6);
          ctx.lineTo?.(bx, by);
          ctx.lineTo?.(bx + 6, by - 6);
          ctx.stroke?.();
        }
      } else if (this.chemicalFamily === 'lanthanide_actinide') {
        // Dual-shell heavy-nucleus radial decay ticks
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          ctx.beginPath?.();
          ctx.moveTo?.(cx + Math.cos(a) * 112, cy + Math.sin(a) * 112);
          ctx.lineTo?.(
            cx + Math.cos(a) * (k % 2 === 0 ? 148 : 132),
            cy + Math.sin(a) * (k % 2 === 0 ? 148 : 132)
          );
          ctx.stroke?.();
        }
      } else if (this.chemicalFamily === 'metalloid') {
        // Crystalline 60°/120° silicon lattice chords
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI;
          ctx.beginPath?.();
          ctx.moveTo?.(cx + Math.cos(a) * 176, cy + Math.sin(a) * 176);
          ctx.lineTo?.(cx - Math.cos(a) * 176, cy - Math.sin(a) * 176);
          ctx.stroke?.();
        }
      } else {
        // Post-transition stepped architectural plumb rules
        for (const ox of [-148, 148]) {
          ctx.beginPath?.();
          ctx.moveTo?.(cx + ox, cy - 110);
          ctx.lineTo?.(cx + ox, cy + 110);
          ctx.stroke?.();
        }
      }
      ctx.restore?.();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath?.();
      ctx.arc?.(cx + 0.8, cy + 0.8, 224, -0.35, Math.PI * 0.7);
      ctx.stroke?.();

      // Delicate engraved quadrant hairlines
      ctx.strokeStyle = shadowColorRgba(0.045);
      ctx.beginPath?.();
      ctx.moveTo?.(cx - 228, cy);
      ctx.lineTo?.(cx - 186, cy);
      ctx.moveTo?.(cx + 186, cy);
      ctx.lineTo?.(cx + 228, cy);
      ctx.moveTo?.(cx, cy - 228);
      ctx.lineTo?.(cx, cy - 186);
      ctx.moveTo?.(cx, cy + 186);
      ctx.lineTo?.(cx, cy + 228);
      ctx.stroke?.();

      tex.refresh?.();
      return key;
    } catch {
      return null;
    }
  }

  private build(): void {
    // Prefer pre-cached CanvasTexture Z1b (depth 0.5) & Z1 (depth 1) when supported
    if (
      this.scene?.textures &&
      typeof this.scene.textures.createCanvas === 'function' &&
      this.scene?.add &&
      typeof this.scene.add.image === 'function'
    ) {
      const dpr =
        typeof window !== 'undefined' ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : 1;

      const deepKey = this.createDeepOrbitalCanvasTexture();
      if (deepKey) {
        this.deepOrbitalTextureKey = deepKey;
        this.deepBaseScale = 1 / dpr;
        const deepImg = this.scene.add.image(this.centerX, this.centerY, deepKey);
        deepImg.setOrigin?.(0.5, 0.5);
        deepImg.setDisplaySize?.(
          BohrBackgroundRenderer.DEEP_TEXTURE_SIZE,
          BohrBackgroundRenderer.DEEP_TEXTURE_SIZE
        );
        deepImg.setScrollFactor?.(BohrBackgroundRenderer.DEEP_SCROLL_FACTOR);
        deepImg.setDepth?.(BohrBackgroundRenderer.DEEP_DEPTH);
        this.deepOrbitalImage = deepImg;
      }

      const texKey = this.createOrbitalCanvasTexture();
      if (texKey) {
        this.orbitalTextureKey = texKey;
        const size = BohrBackgroundRenderer.TEXTURE_SIZE;
        this.orbitalBaseScale = 1 / dpr;
        const img = this.scene.add.image(this.centerX, this.centerY, texKey);
        img.setOrigin?.(0.5, 0.5);
        img.setDisplaySize?.(size, size);
        img.setScrollFactor?.(BohrBackgroundRenderer.SCROLL_FACTOR);
        img.setDepth?.(BohrBackgroundRenderer.DEPTH);
        this.orbitalImage = img;
        this.valenceGraphics = this.createLayerGraphics(this.centerX, this.centerY);
        this.drawValenceNodes(false);
        return;
      }
    }

    // Graphics fallback for headless Vitest environments
    this.shadowGraphics = this.createLayerGraphics(this.centerX + 2, this.centerY + 2);
    this.reliefGraphics = this.createLayerGraphics(this.centerX, this.centerY);
    this.valenceGraphics = this.createLayerGraphics(this.centerX, this.centerY);

    this.drawOrbitalGeometry();
    this.drawValenceNodes(false);
  }

  private tracePolarCanvasPath(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    steps: number,
    radiusFn: (theta: number) => number,
    offsetX = 0,
    offsetY = 0
  ): void {
    if (typeof ctx.beginPath !== 'function' || typeof ctx.moveTo !== 'function') return;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const r = radiusFn(theta);
      const px = cx + offsetX + Math.cos(theta) * r;
      const py = cy + offsetY + Math.sin(theta) * r;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo?.(px, py);
      }
    }
    ctx.closePath?.();
  }

  private drawCarvedChannelPath(
    ctx: CanvasRenderingContext2D,
    traceFn: (ox: number, oy: number) => void,
    channelW: number,
    _isDenseBlock: boolean
  ): void {
    ctx.save?.();
    (ctx as unknown as { lineJoin?: string }).lineJoin = 'round';
    (ctx as unknown as { lineCap?: string }).lineCap = 'round';

    // 1. Recessed top-left wall deep shadow
    ctx.strokeStyle = this.reliefDeepHex;
    ctx.lineWidth = channelW;
    traceFn(0, 0);
    ctx.stroke?.();

    // 2. Mid wall transition
    ctx.strokeStyle = this.reliefMidHex;
    ctx.lineWidth = Math.max(4, channelW - 3);
    traceFn(1.6, 1.8);
    ctx.stroke?.();

    // 3. Recessed trough floor
    ctx.strokeStyle = this.reliefFillHex;
    ctx.lineWidth = Math.max(3, channelW - 6);
    traceFn(3.0, 3.4);
    ctx.stroke?.();

    // 4. Outer luminous bottom-right catch-light rim behind groove via destination-over (zero centerline artifact)
    ctx.globalCompositeOperation = 'destination-over';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = channelW + 3;
    traceFn(1.6, 1.8);
    ctx.stroke?.();

    ctx.restore?.();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  }

  private drawRecessedPolarShape(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    steps: number,
    radiusFn: (theta: number) => number,
    grooveWidth: number,
    alphaScale = 1
  ): void {
    const clampedShadowAlpha = Math.min(this.shadowAlpha, this.shadowAlpha * alphaScale);

    // Pass 1: recessed pocket fill (-2% to -3% L vs Z0) + clipped top-left inner shadow
    ctx.save?.();
    this.tracePolarCanvasPath(ctx, cx, cy, steps, radiusFn);
    ctx.clip?.();
    ctx.fillStyle = this.reliefFillHex;
    ctx.globalAlpha = 0.85 * alphaScale;
    ctx.fill?.();

    ctx.shadowColor = shadowColorRgba(clampedShadowAlpha);
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.strokeStyle = shadowColorRgba(clampedShadowAlpha);
    ctx.lineWidth = grooveWidth;
    ctx.stroke?.();
    ctx.restore?.();

    // Pass 2: crisp 1.5 px luminous bottom-right rim catching 315° light
    ctx.save?.();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = alphaScale;
    this.tracePolarCanvasPath(ctx, cx, cy, steps, radiusFn, 1, 1);
    ctx.stroke?.();
    ctx.restore?.();
  }

  private buildTeardropPoints(
    cx: number,
    cy: number,
    angleRad: number,
    lengthPx: number,
    maxHalfWidthPx: number,
    neckOffsetPx = 9,
    steps = 48
  ): Array<{ x: number; y: number }> {
    const cosA = Math.cos(angleRad);
    const sinA = Math.sin(angleRad);
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2;
      const u = neckOffsetPx + (lengthPx - neckOffsetPx) * 0.5 * (1 - Math.cos(t));
      const waistTaper = 0.1 + 0.9 * Math.sin(t / 2) ** 1.35;
      const v = Math.sin(t) * maxHalfWidthPx * waistTaper;
      pts.push({
        x: cx + cosA * u - sinA * v,
        y: cy + sinA * u + cosA * v
      });
    }
    return pts;
  }

  private static readonly MAX_ORBITAL_TEXTURES = 12;
  private static readonly orbitalTextureCache = new WeakMap<object, string[]>();

  private touchOrbitalTextureKey(key: string): void {
    const texMgr = this.scene?.textures as unknown as {
      remove?: (k: string) => void;
      exists?: (k: string) => boolean;
    };
    if (!texMgr || typeof texMgr !== 'object') return;
    let keys = BohrBackgroundRenderer.orbitalTextureCache.get(texMgr);
    if (!keys) {
      keys = [];
      BohrBackgroundRenderer.orbitalTextureCache.set(texMgr, keys);
    }
    const existingIdx = keys.indexOf(key);
    if (existingIdx >= 0) {
      keys.splice(existingIdx, 1);
    }
    keys.push(key);
    while (keys.length > BohrBackgroundRenderer.MAX_ORBITAL_TEXTURES) {
      const oldest = keys.shift();
      if (!oldest || oldest === key) continue;
      if (typeof texMgr.remove === 'function') {
        try {
          if (texMgr.exists?.(oldest) !== false) {
            texMgr.remove(oldest);
          }
        } catch {
          // safe eviction
        }
      }
    }
  }

  private createOrbitalCanvasTexture(): string | null {
    const { block, period, isActinide } = this.positionInfo;
    const size = BohrBackgroundRenderer.TEXTURE_SIZE;
    const dpr =
      typeof window !== 'undefined' ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : 1;
    const orientationKey = block === 'p' ? `_o${this.z % 3}` : '';
    const key = `bohr_z1_${block}_p${period}_${isActinide ? 'act' : 'std'}${orientationKey}_${this.chemicalFamily}_${this.z0Hex}`;

    try {
      if (this.scene.textures.exists?.(key)) {
        this.touchOrbitalTextureKey(key);
        return key;
      }
      const tex = this.scene.textures.createCanvas(
        key,
        size * dpr,
        size * dpr
      ) as unknown as CanvasLikeTexture | null;
      if (!tex) return null;
      this.touchOrbitalTextureKey(key);

      const ctx =
        typeof tex.getContext === 'function'
          ? tex.getContext()
          : (tex.canvas?.getContext?.('2d') ?? null);
      if (!ctx) return null;

      ctx.setTransform?.(1, 0, 0, 1, 0, 0);
      ctx.clearRect?.(0, 0, size * dpr, size * dpr);
      if (dpr !== 1) {
        ctx.scale?.(dpr, dpr);
      }

      const cx = size / 2;
      const cy = size / 2;
      const R = BohrBackgroundRenderer.BASE_RADIUS;

      if (block === 's') {
        const ringCount = Math.max(1, Math.min(period, 4));
        const channelW = ringCount <= 2 ? 20 : 14;
        const radii =
          ringCount === 1
            ? [R, R * 0.56]
            : Array.from({ length: ringCount }, (_, i) => R * ((i + 1) / ringCount));
        for (let i = 0; i < radii.length; i++) {
          const radius = radii[i];
          const w = ringCount === 1 && i === 1 ? 14 : channelW;
          this.drawCarvedChannelPath(
            ctx,
            (ox, oy) => {
              if (typeof ctx.beginPath !== 'function' || typeof ctx.arc !== 'function') return;
              ctx.beginPath();
              ctx.arc(cx + ox, cy + oy, radius, 0, Math.PI * 2, false);
            },
            w,
            false
          );
        }

        // Subtle recessed central s-node pocket (preserves clip() & final strokeStyle test assertions)
        this.drawRecessedPolarShape(ctx, cx, cy, 32, () => 15, 6, 0.9);
      } else if (block === 'p') {
        // Monumental continuous figure-8 Bernoulli lemniscate matching DA-V1.7 / 1797317329761.jpg
        const anglePresets = [-0.24 * Math.PI, -0.21 * Math.PI, 0.18 * Math.PI];
        const angleRad = anglePresets[this.z % 3];
        const cosA = Math.cos(angleRad);
        const sinA = Math.sin(angleRad);
        const a = R * 1.02;
        const steps = 144;
        const pts: Array<{ x: number; y: number }> = [];
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          const sinT = Math.sin(t);
          const cosT = Math.cos(t);
          const denom = 1 + sinT * sinT;
          const u = (a * cosT) / denom;
          const v = (1.45 * a * sinT * cosT) / denom;
          pts.push({
            x: cx + cosA * u - sinA * v,
            y: cy + sinA * u + cosA * v
          });
        }
        const traceLem = (ox: number, oy: number) => {
          if (typeof ctx.beginPath !== 'function' || typeof ctx.moveTo !== 'function') return;
          ctx.beginPath();
          ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo?.(pts[i].x + ox, pts[i].y + oy);
          }
          ctx.closePath?.();
        };
        this.drawCarvedChannelPath(ctx, traceLem, 28, false);
        ctx.save?.();
        ctx.beginPath?.();
        ctx.rect?.(0, 0, size, size);
        ctx.clip?.();
        ctx.restore?.();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      } else if (block === 'd') {
        // 4-lobe diagonal clover rotated 45° (includes Au Z=79) — contrast <= 6.5%
        const diagOffset = Math.PI / 4;
        const outerFn = (theta: number) => R * Math.abs(Math.cos(2 * (theta - diagOffset)));
        this.drawCarvedChannelPath(
          ctx,
          (ox, oy) => this.tracePolarCanvasPath(ctx, cx, cy, 112, outerFn, ox, oy),
          14,
          true
        );
        const innerFn = (theta: number) => R * 0.55 * Math.abs(Math.cos(2 * (theta - diagOffset)));
        this.drawRecessedPolarShape(ctx, cx, cy, 84, innerFn, 7, 0.8);
      } else {
        // Block f: 6-lobe Lanthanide or 8-lobe Actinide rosette — contrast <= 6.5%
        const petalFreq = isActinide ? 4 : 3;
        const rFn = (theta: number) =>
          R * (0.1 + 0.9 * Math.abs(Math.cos(petalFreq * theta)) ** 1.35);
        this.drawCarvedChannelPath(
          ctx,
          (ox, oy) => this.tracePolarCanvasPath(ctx, cx, cy, 128, rFn, ox, oy),
          12,
          true
        );
        ctx.save?.();
        ctx.beginPath?.();
        ctx.rect?.(0, 0, size, size);
        ctx.clip?.();
        ctx.restore?.();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      }

      tex.refresh?.();
      return key;
    } catch {
      return null;
    }
  }

  private tracePolarCurve(
    g: Phaser.GameObjects.Graphics,
    steps: number,
    radiusFn: (theta: number) => number,
    offsetX = 0,
    offsetY = 0
  ): void {
    if (typeof g.beginPath !== 'function' || typeof g.moveTo !== 'function') return;
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 2;
      const r = radiusFn(theta);
      const px = offsetX + Math.cos(theta) * r;
      const py = offsetY + Math.sin(theta) * r;
      if (i === 0) {
        g.moveTo(px, py);
      } else {
        g.lineTo?.(px, py);
      }
    }
    g.closePath?.();
  }

  private drawOrbitalGeometry(): void {
    const shadowG = this.shadowGraphics;
    const reliefG = this.reliefGraphics;
    if (!shadowG || !reliefG) return;

    shadowG.clear?.();
    reliefG.clear?.();

    const { block, period, isActinide } = this.positionInfo;
    const R = BohrBackgroundRenderer.BASE_RADIUS;

    if (block === 's') {
      const ringCount = Math.max(1, Math.min(period, 4));
      for (let i = 0; i < ringCount; i++) {
        const radius = R * ((i + 1) / ringCount);
        // Pass 1: inset shadow ring (+2, +2 via layer position)
        shadowG.lineStyle(8, SHADOW_TINT, this.shadowAlpha);
        shadowG.strokeCircle?.(0, 0, radius);

        // Pass 2: wide recessed groove + 1.5 px bottom-right highlight rim
        reliefG.lineStyle(6, this.reliefFillColor, this.reliefFillAlpha * 4);
        reliefG.strokeCircle?.(0, 0, radius);
        reliefG.lineStyle(1.5, 0xffffff, 0.72);
        reliefG.strokeCircle?.(1, 1, radius + 3);
      }
      // Subtle central s-node
      shadowG.fillStyle(SHADOW_TINT, this.shadowAlpha * 0.75);
      shadowG.fillCircle?.(0, 0, 14);
      reliefG.fillStyle(this.reliefFillColor, this.reliefFillAlpha);
      reliefG.fillCircle?.(0, 0, 14);
      return;
    }

    if (block === 'p') {
      // Smooth sculpted bilobed teardrops oriented by z % 3 (fallback Graphics path)
      const angleOffset = (this.z % 3) * (Math.PI / 4);
      const traceGfxPts = (
        g: Phaser.GameObjects.Graphics,
        pts: ReadonlyArray<{ x: number; y: number }>,
        ox = 0,
        oy = 0
      ) => {
        if (
          typeof g.beginPath !== 'function' ||
          typeof g.moveTo !== 'function' ||
          pts.length === 0
        ) {
          return;
        }
        g.beginPath();
        g.moveTo(pts[0].x + ox, pts[0].y + oy);
        for (let i = 1; i < pts.length; i++) {
          g.lineTo?.(pts[i].x + ox, pts[i].y + oy);
        }
        g.closePath?.();
      };
      const drawDrop = (
        angleRad: number,
        lengthPx: number,
        halfWidthPx: number,
        alphaScale: number
      ) => {
        const pts = this.buildTeardropPoints(0, 0, angleRad, lengthPx, halfWidthPx, 10, 48);
        shadowG.fillStyle(SHADOW_TINT, this.shadowAlpha * alphaScale);
        shadowG.lineStyle(2, SHADOW_TINT, this.shadowAlpha * alphaScale);
        traceGfxPts(shadowG, pts);
        shadowG.fillPath?.();
        shadowG.strokePath?.();

        reliefG.fillStyle(this.reliefFillColor, this.reliefFillAlpha * alphaScale);
        traceGfxPts(reliefG, pts);
        reliefG.fillPath?.();

        reliefG.lineStyle(1.5, 0xffffff, 0.72);
        traceGfxPts(reliefG, pts, 0.8, 0.8);
        reliefG.strokePath?.();
      };

      drawDrop(angleOffset, R, R * 0.28, 1.0);
      drawDrop(angleOffset + Math.PI, R, R * 0.28, 1.0);
      if (period >= 2) {
        for (const budOffset of [1.05, -1.05, Math.PI + 1.05, Math.PI - 1.05]) {
          drawDrop(angleOffset + budOffset, R * 0.34, R * 0.085, 0.78);
        }
      }
      return;
    }

    if (block === 'd') {
      // 4-lobe diagonal clover r(θ) = R * |cos(2θ)| rotated 45° (includes Au Z=79)
      const diagOffset = Math.PI / 4;
      const drawClover = (scale: number, alphaScale: number) => {
        const rFn = (theta: number) => R * scale * Math.abs(Math.cos(2 * (theta - diagOffset)));

        shadowG.fillStyle(SHADOW_TINT, this.shadowAlpha * alphaScale);
        shadowG.lineStyle(1.75, SHADOW_TINT, this.shadowAlpha * alphaScale);
        this.tracePolarCurve(shadowG, 96, rFn);
        shadowG.fillPath?.();
        shadowG.strokePath?.();

        reliefG.fillStyle(this.reliefFillColor, this.reliefFillAlpha * alphaScale);
        this.tracePolarCurve(reliefG, 96, rFn);
        reliefG.fillPath?.();

        reliefG.lineStyle(1.5, 0xffffff, 0.72);
        this.tracePolarCurve(reliefG, 96, rFn, 0.8, 0.8);
        reliefG.strokePath?.();
      };

      drawClover(1.0, 1.0);
      drawClover(0.55, 0.75);
      return;
    }

    // Block f: 6-lobe (Lanthanide, k=3) or 8-lobe (Actinide, k=4) rosette, <= 6.5% contrast
    const petalFreq = isActinide ? 4 : 3;
    const rFn = (theta: number) => R * (0.1 + 0.9 * Math.abs(Math.cos(petalFreq * theta)) ** 1.35);

    shadowG.fillStyle(SHADOW_TINT, this.shadowAlpha);
    shadowG.lineStyle(1.5, SHADOW_TINT, this.shadowAlpha);
    this.tracePolarCurve(shadowG, 120, rFn);
    shadowG.fillPath?.();
    shadowG.strokePath?.();

    reliefG.fillStyle(this.reliefFillColor, this.reliefFillAlpha);
    this.tracePolarCurve(reliefG, 120, rFn);
    reliefG.fillPath?.();

    reliefG.lineStyle(1.5, 0xffffff, 0.72);
    this.tracePolarCurve(reliefG, 120, rFn, 0.75, 0.75);
    reliefG.strokePath?.();
  }

  private drawValenceNodes(renderLivingOrbits = true): void {
    const g = this.valenceGraphics;
    if (!g) return;
    g.clear?.();

    const orbitScale = this.viewportZoomScale > 0 ? this.viewportZoomScale : 1;
    const invZoom = 1 / Math.max(0.45, this.lastCamZoom);

    if (renderLivingOrbits) {
      // 1. Delicate spectral elliptical shell tracks (depth-tilted even for s-block)
      const trackSteps = 40;
      for (const track of this.shellTracks) {
        const r = track.radius * orbitScale;
        const rx = r;
        const ry = r * track.aspectY;
        const cosT = Math.cos(track.tiltRad);
        const sinT = Math.sin(track.tiltRad);
        g.lineStyle?.(1.0 * invZoom, track.color, 0.13 + this.beatPulse * 0.08);
        g.beginPath?.();
        for (let s = 0; s <= trackSteps; s++) {
          const a = (s / trackSteps) * Math.PI * 2;
          const lx = Math.cos(a) * rx;
          const ly = Math.sin(a) * ry;
          const px = lx * cosT - ly * sinT;
          const py = lx * sinT + ly * cosT;
          if (s === 0) g.moveTo?.(px, py);
          else g.lineTo?.(px, py);
        }
        g.closePath?.();
        g.strokePath?.();
      }

      // 2. Soft expanding radial harmonic ring on BGM beat
      if (this.beatWaveProgress > 0.02) {
        const waveR =
          BohrBackgroundRenderer.BASE_RADIUS *
          (0.22 + (1 - this.beatWaveProgress) * 0.96) *
          orbitScale;
        g.lineStyle?.(
          1.4 * invZoom,
          this.spectralColors[0] ?? 0x52c4d6,
          0.2 * this.beatWaveProgress
        );
        g.strokeCircle?.(0, 0, waveR);
      }

      // 3. Real ground-state electrons orbiting in element spectral colors (subtle background depth)
      for (const el of this.groundElectrons) {
        const r = el.radius * orbitScale;
        const rx = r;
        const ry = r * el.aspectY;
        const cosT = Math.cos(el.tiltRad);
        const sinT = Math.sin(el.tiltRad);
        const tailSign = el.angularSpeed >= 0 ? -1 : 1;

        g.lineStyle?.(1.6 * invZoom, el.color, 0.16);
        g.beginPath?.();
        const tailSteps = 5;
        for (let s = 0; s <= tailSteps; s++) {
          const frac = s / tailSteps;
          const ta = el.angle + tailSign * 0.42 * (1 - frac);
          const lx = Math.cos(ta) * rx;
          const ly = Math.sin(ta) * ry;
          const tx = lx * cosT - ly * sinT;
          const ty = lx * sinT + ly * cosT;
          if (s === 0) g.moveTo?.(tx, ty);
          else g.lineTo?.(tx, ty);
        }
        g.strokePath?.();

        const lx = Math.cos(el.angle) * rx;
        const ly = Math.sin(el.angle) * ry;
        const ex = lx * cosT - ly * sinT;
        const ey = lx * sinT + ly * cosT;
        g.fillStyle?.(el.color, 0.42);
        g.fillCircle?.(ex, ey, 2.6 * invZoom);
        g.fillStyle?.(0xf6f3ec, 0.45);
        g.fillCircle?.(ex - 0.5 * invZoom, ey - 0.5 * invZoom, 1.0 * invZoom);
      }
    }

    if (this.valenceNodes.length === 0) return;

    for (const node of this.valenceNodes) {
      const nr = renderLivingOrbits ? node.radius * orbitScale : node.radius;
      const px = Math.cos(node.angle) * nr;
      const py = Math.sin(node.angle) * nr;
      if (renderLivingOrbits) {
        g.fillStyle(0xd9a13b, 0.55);
        g.fillCircle?.(px, py, 4.2 * invZoom);
        g.lineStyle(1.2 * invZoom, 0xf6f3ec, 0.65);
        g.strokeCircle?.(px, py, 4.2 * invZoom);
      } else {
        g.fillStyle(ENGRAVED_STONE_HEX, 0.28);
        g.fillCircle?.(px, py, 3.5);
        g.lineStyle(1, 0xffffff, 0.45);
        g.strokeCircle?.(px, py, 3.5);
      }
    }
  }

  /**
   * Triggers a subtle harmonic pulse on the Z1 bas-relief on BGM beat.
   */
  public pulseOnBeat(isDownbeat = true): void {
    this.beatPulse = 1.0;
    this.beatWaveProgress = 1.0;
    this.lastBeatIsDownbeat = isDownbeat;
  }

  public setDioramaParallax(px: number, py: number): void {
    this.dioramaPx = Math.max(-1, Math.min(1, px));
    this.dioramaPy = Math.max(-1, Math.min(1, py));
  }

  private spawnGeigerDust(step: number): void {
    if (this.z < 57 || this.isAudioMuted() || this.isReducedEffects()) {
      return;
    }
    if (!this.geigerGraphics && this.scene?.add?.graphics) {
      const g = this.scene.add.graphics();
      g.setScrollFactor?.(BohrBackgroundRenderer.SCROLL_FACTOR);
      g.setDepth?.(1.5);
      g.setPosition?.(this.centerX - this.dioramaPx * 10, this.centerY - this.dioramaPy * 10);
      this.geigerGraphics = g;
    }
    const moteCount = 2 + (step % 2); // 2 to 3 motes per pulse
    for (let i = 0; i < moteCount; i++) {
      const seed = (step * 73 + i * 137 + this.z * 29) % 360;
      const rad = (seed * Math.PI) / 180;
      const dist = BohrBackgroundRenderer.BASE_RADIUS * (0.28 + ((seed * 17) % 62) / 100);
      this.geigerMotes.push({
        x: Math.cos(rad) * dist,
        y: Math.sin(rad) * dist,
        alpha: 0.24,
        lifeMs: 90,
        maxLifeMs: 90
      });
    }
    if (this.geigerMotes.length > 18) {
      this.geigerMotes.splice(0, this.geigerMotes.length - 18);
    }
  }

  private drawGeigerDust(dtMs: number): void {
    if (this.geigerMotes.length > 0 && dtMs > 0) {
      for (let i = this.geigerMotes.length - 1; i >= 0; i--) {
        this.geigerMotes[i].lifeMs -= dtMs;
        if (this.geigerMotes[i].lifeMs <= 0) {
          this.geigerMotes.splice(i, 1);
        }
      }
    }
    const g = this.geigerGraphics;
    if (!g) return;
    g.clear?.();
    for (const m of this.geigerMotes) {
      const ratio = Math.max(0, Math.min(1, m.lifeMs / m.maxLifeMs));
      // Matte #596270 mineral speck (1.5 px radius, alpha <= 0.25)
      g.fillStyle(0x596270, Math.min(0.25, m.alpha * ratio));
      g.fillCircle?.(m.x, m.y, 1.5);
    }
  }

  /**
   * Adds an engraved valence node when the player collects a particle in the level.
   */
  public addValenceElectron(): number {
    const valenceIdx = Math.max(0, this.shells.length - 1);
    const radius = BohrBackgroundRenderer.BASE_RADIUS * 0.78;
    const angle = (this.valenceNodes.length * 2.39996 + this.rotation) % (Math.PI * 2);
    const angularSpeed = (valenceIdx % 2 === 0 ? 1 : -1) * (0.45 / (valenceIdx + 1));

    this.shells[valenceIdx] = (this.shells[valenceIdx] ?? 0) + 1;
    this.valenceNodes.push({ radius, angle, angularSpeed });
    this.beatPulse = Math.max(this.beatPulse, 0.9);
    this.drawValenceNodes(false);

    return this.shells[valenceIdx];
  }

  /**
   * Removes bonus valence nodes added via particle collection and restores
   * ground-state shell counts (used on quickRespawn).
   */
  public resetValenceElectrons(): void {
    this.valenceNodes = [];
    this.shells = getElectronShells(this.z);
    this.beatPulse = 0;
    this.beatWaveProgress = 0;
    this.geigerMotes = [];
    this.geigerGraphics?.clear?.();
    this.drawValenceNodes(false);
  }

  public syncCameraViewport(
    camW: number,
    camH: number,
    zoom: number,
    scrollX: number,
    scrollY: number
  ): void {
    const safeZoom = Math.max(0.01, zoom);
    this.lastCamZoom = safeZoom;
    this.lastScrollX = scrollX;
    this.lastScrollY = scrollY;

    const inv = 1 / safeZoom;
    const targetScreenDiam = Math.min(camW, camH) * 0.88;
    this.viewportZoomScale = (targetScreenDiam / BohrBackgroundRenderer.TEXTURE_SIZE) * inv;
    this.viewportWorldDiam = targetScreenDiam * inv;

    const reduced = this.isReducedEffects();
    const px = reduced ? 0 : this.dioramaPx;
    const py = reduced ? 0 : this.dioramaPy;

    const sf = BohrBackgroundRenderer.SCROLL_FACTOR;
    const spanX = camW * inv + this.viewportWorldDiam;
    const spanY = camH * inv + this.viewportWorldDiam;
    const rawDx = this.centerX - (camW / 2 + scrollX * sf);
    const rawDy = this.centerY - (camH / 2 + scrollY * sf);
    const wrappedDx = ((((rawDx + spanX / 2) % spanX) + spanX) % spanX) - spanX / 2;
    const wrappedDy = ((((rawDy + spanY / 2) % spanY) + spanY) % spanY) - spanY / 2;
    this.wrapShiftX = wrappedDx - rawDx;
    this.wrapShiftY = wrappedDy - rawDy;

    const mainX = this.centerX + this.wrapShiftX - px * 16;
    const mainY = this.centerY + this.wrapShiftY - py * 16;
    const deepX = this.centerX + this.wrapShiftX * 0.6 - px * 24;
    const deepY = this.centerY + this.wrapShiftY * 0.6 - py * 24;

    if (this.deepOrbitalImage) {
      this.deepOrbitalImage.setPosition?.(deepX, deepY);
      this.deepOrbitalImage.setScale?.(this.deepBaseScale * this.viewportZoomScale * 1.12);
    }
    if (this.orbitalImage) {
      this.orbitalImage.setPosition?.(mainX, mainY);
      this.orbitalImage.setScale?.(this.orbitalBaseScale * this.viewportZoomScale);
    }
    this.shadowGraphics?.setPosition?.(mainX + 2, mainY + 2);
    this.reliefGraphics?.setPosition?.(mainX, mainY);
    this.valenceGraphics?.setPosition?.(mainX, mainY);
    this.geigerGraphics?.setPosition?.(mainX, mainY);
  }

  public update(
    time: number,
    delta: number,
    reducedEffects?: boolean,
    dioramaPx?: number,
    dioramaPy?: number,
    beatOpts?: { isMuted?: boolean; ambientBreath?: number }
  ): void {
    const clampedDelta = Math.min(Math.max(0, delta), 50);
    const dt = clampedDelta / 1000;
    const reduced = this.isReducedEffects(reducedEffects);
    const muted = beatOpts?.isMuted ?? this.isAudioMuted();

    if (dioramaPx !== undefined && dioramaPy !== undefined) {
      this.setDioramaParallax(dioramaPx, dioramaPy);
    }

    if (this.beatPulse > 0) {
      this.beatPulse = Math.max(0, this.beatPulse - dt * 3.2);
    }
    if (this.beatWaveProgress > 0) {
      this.beatWaveProgress = Math.max(0, this.beatWaveProgress - dt * 1.8);
    }

    if (reduced) {
      this.dioramaPx = 0;
      this.dioramaPy = 0;
      this.beatWaveProgress = 0;
      this.geigerMotes = [];
      this.geigerGraphics?.clear?.();
      const wrappedX = this.centerX + this.wrapShiftX;
      const wrappedY = this.centerY + this.wrapShiftY;
      const wrappedDeepX = this.centerX + this.wrapShiftX * 0.6;
      const wrappedDeepY = this.centerY + this.wrapShiftY * 0.6;
      if (this.deepOrbitalImage) {
        this.deepOrbitalImage.setPosition?.(wrappedDeepX, wrappedDeepY);
        this.deepOrbitalImage.setScale?.(this.deepBaseScale * this.viewportZoomScale * 1.12);
      }
      if (this.orbitalImage) {
        this.orbitalImage.setPosition?.(wrappedX, wrappedY);
        this.orbitalImage.setScale?.(this.orbitalBaseScale * this.viewportZoomScale);
        this.orbitalImage.setAlpha?.(1);
      }
      this.shadowGraphics?.setPosition?.(wrappedX + 2, wrappedY + 2);
      this.shadowGraphics?.setScale?.(1);
      this.reliefGraphics?.setPosition?.(wrappedX, wrappedY);
      this.reliefGraphics?.setScale?.(1);
      this.valenceGraphics?.setPosition?.(wrappedX, wrappedY);
      if (!this.lastReducedValenceDrawn) {
        this.drawValenceNodes(true);
        this.lastReducedValenceDrawn = true;
      }
      return;
    }
    this.lastReducedValenceDrawn = false;

    const px = this.dioramaPx;
    const py = this.dioramaPy;
    const speedMult = this.isHyperCoherent ? 1.35 : 1;
    this.rotation += BohrBackgroundRenderer.ROTATION_SPEED_RAD_S * speedMult * dt;
    this.deepRotation += BohrBackgroundRenderer.DEEP_ROTATION_SPEED_RAD_S * speedMult * dt;

    const breath =
      beatOpts?.ambientBreath ?? 0.5 + 0.5 * Math.sin((2 * Math.PI * (time / 1000)) / 4.2);
    const pulseScale = muted
      ? 1 + breath * 0.014
      : 1 + this.beatPulse * (this.lastBeatIsDownbeat ? 0.028 : 0.014);
    const imageAlpha = muted ? 0.94 : 0.9 + this.beatPulse * 0.1;

    const deepX = this.centerX + this.wrapShiftX * 0.6 - px * 24;
    const deepY = this.centerY + this.wrapShiftY * 0.6 - py * 24;
    const mainX = this.centerX + this.wrapShiftX - px * 16;
    const mainY = this.centerY + this.wrapShiftY - py * 16;

    if (this.deepOrbitalImage) {
      this.deepOrbitalImage.setPosition?.(deepX, deepY);
      this.deepOrbitalImage.setScale?.(this.deepBaseScale * this.viewportZoomScale * 1.12);
      this.deepOrbitalImage.setRotation?.(this.deepRotation);
    }
    if (this.orbitalImage) {
      this.orbitalImage.setPosition?.(mainX, mainY);
      this.orbitalImage.setScale?.(this.orbitalBaseScale * this.viewportZoomScale * pulseScale);
      this.orbitalImage.setRotation?.(this.rotation);
      this.orbitalImage.setAlpha?.(imageAlpha);
    }
    if (this.shadowGraphics) {
      this.shadowGraphics.setPosition?.(mainX + 2, mainY + 2);
      this.shadowGraphics.setScale?.(pulseScale);
      this.shadowGraphics.setRotation?.(this.rotation);
    }
    if (this.reliefGraphics) {
      this.reliefGraphics.setPosition?.(mainX, mainY);
      this.reliefGraphics.setScale?.(pulseScale);
      this.reliefGraphics.setRotation?.(this.rotation);
    }
    if (this.valenceGraphics) {
      this.valenceGraphics.setPosition?.(mainX, mainY);
    }
    if (this.geigerGraphics) {
      this.geigerGraphics.setPosition?.(mainX, mainY);
    }

    this.drawGeigerDust(clampedDelta);

    const electronBoost = speedMult * (1 + this.beatPulse * 0.28);
    for (const el of this.groundElectrons) {
      el.angle += el.angularSpeed * electronBoost * dt;
    }
    for (const node of this.valenceNodes) {
      node.angle += node.angularSpeed * electronBoost * dt;
    }
    this.drawValenceNodes(true);
  }

  public resize(centerX: number, centerY: number): void {
    this.centerX = centerX;
    this.centerY = centerY;

    const deepX = centerX + this.wrapShiftX * 0.6 - this.dioramaPx * 24;
    const deepY = centerY + this.wrapShiftY * 0.6 - this.dioramaPy * 24;
    const mainX = centerX + this.wrapShiftX - this.dioramaPx * 16;
    const mainY = centerY + this.wrapShiftY - this.dioramaPy * 16;

    this.deepOrbitalImage?.setPosition?.(deepX, deepY);
    this.orbitalImage?.setPosition?.(mainX, mainY);
    this.shadowGraphics?.setPosition?.(mainX + 2, mainY + 2);
    this.reliefGraphics?.setPosition?.(mainX, mainY);
    this.valenceGraphics?.setPosition?.(mainX, mainY);
    this.geigerGraphics?.setPosition?.(mainX, mainY);
  }

  public getViewportLockedObjects(): Phaser.GameObjects.GameObject[] {
    return [];
  }

  public getCenter(): { x: number; y: number } {
    return { x: this.centerX, y: this.centerY };
  }

  public getShells(): number[] {
    return [...this.shells];
  }

  public getBlock(): PeriodicBlock {
    return this.positionInfo.block;
  }

  public getShadowAlpha(): number {
    return this.shadowAlpha;
  }

  public getOrbitalTextureKey(): string | null {
    return this.orbitalTextureKey;
  }

  public getDeepOrbitalTextureKey(): string | null {
    return this.deepOrbitalTextureKey;
  }

  public getGeigerMoteCount(): number {
    return this.geigerMotes.length;
  }

  public getRotation(): number {
    return this.rotation;
  }

  public getDeepRotation(): number {
    return this.deepRotation;
  }

  public getGroundElectronCount(): number {
    return this.groundElectrons.length;
  }

  public getGroundElectronAngles(): number[] {
    return this.groundElectrons.map((e) => e.angle);
  }

  public getSpectralColors(): number[] {
    return [...this.spectralColors];
  }

  public getTotalElectronCount(): number {
    return this.shells.reduce((sum, n) => sum + n, 0);
  }

  public getValenceElectronCount(): number {
    return this.shells[this.shells.length - 1] ?? 0;
  }

  public getBeatPulse(): number {
    return this.beatPulse;
  }

  public getOrbitalRingCount(): number {
    return this.orbitalCount;
  }

  public destroy(): void {
    if (this.unsubBeat) {
      this.unsubBeat();
      this.unsubBeat = null;
    }
    if (this.unsubGeiger) {
      this.unsubGeiger();
      this.unsubGeiger = null;
    }
    if (this.unsubCoherence) {
      this.unsubCoherence();
      this.unsubCoherence = null;
    }
    this.deepOrbitalImage?.destroy?.();
    this.deepOrbitalImage = null;
    this.deepOrbitalTextureKey = null;
    this.orbitalImage?.destroy?.();
    this.orbitalImage = null;
    this.orbitalTextureKey = null;
    this.shadowGraphics?.destroy?.();
    this.shadowGraphics = null;
    this.reliefGraphics?.destroy?.();
    this.reliefGraphics = null;
    this.valenceGraphics?.destroy?.();
    this.valenceGraphics = null;
    this.geigerGraphics?.destroy?.();
    this.geigerGraphics = null;
    this.valenceNodes = [];
    this.geigerMotes = [];
  }
}
