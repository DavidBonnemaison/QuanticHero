import type Phaser from 'phaser';
import {
  type PeriodicBlock,
  type PeriodicPosition,
  getBlockBackground,
  getPeriodicPosition
} from '../data/spectroscopy';
import {
  ENGRAVED_STONE_HEX,
  SHADOW_TINT,
  hexToHsl,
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

export interface BohrRendererOptions {
  reducedEffects?: boolean;
}

interface CanvasLikeTexture {
  getContext?: () => CanvasRenderingContext2D | null;
  canvas?: HTMLCanvasElement;
  refresh?: () => void;
}

/**
 * Renders the Z1 Bas-Relief Schrödinger Orbital etched softly into the Z0 plate.
 * Uses pre-rendered CanvasTexture true double-pass recessed grooves (depth 1,
 * scrollFactor 0.25) with strict contrast caps: <= 8% for s/p and <= 6.5% for d/f.
 */
export class BohrBackgroundRenderer {
  private scene: Phaser.Scene;
  private z: number;
  private centerX: number;
  private centerY: number;
  private shells: number[];
  private positionInfo: PeriodicPosition;
  private z0Hex: string;
  private reducedEffectsOption?: boolean;

  private orbitalImage: Phaser.GameObjects.Image | null = null;
  private orbitalTextureKey: string | null = null;
  private shadowGraphics: Phaser.GameObjects.Graphics | null = null;
  private reliefGraphics: Phaser.GameObjects.Graphics | null = null;
  private valenceGraphics: Phaser.GameObjects.Graphics | null = null;

  private valenceNodes: EngravedValenceNode[] = [];
  private orbitalCount = 1;
  private shadowAlpha = 0.085;
  private reliefFillColor = 0xe5e0d5;
  private reliefFillHex = '#e5e0d5';
  private reliefFillAlpha = 0.05;
  private rotation = 0;
  private beatPulse = 0;
  private unsubBeat: (() => void) | null = null;

  public static readonly SCROLL_FACTOR = 0.25;
  public static readonly DEPTH = 1;
  public static readonly ROTATION_SPEED_RAD_S = 0.06;
  private static readonly BASE_RADIUS = 168;
  private static readonly TEXTURE_SIZE = 440;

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
    this.z0Hex = getBlockBackground(this.z);
    this.reducedEffectsOption = options?.reducedEffects;

    this.configureBlockTokens();
    this.build();

    this.unsubBeat = gameEvents.on('bgm:beat', () => {
      this.pulseOnBeat();
    });
  }

  private configureBlockTokens(): void {
    const { block, period, isActinide } = this.positionInfo;
    const isDenseBlock = block === 'd' || block === 'f';

    // Section 3.5.3 / 5.1 strict contrast ceiling: <= 8% (s/p), <= 6.5% (d/f)
    this.shadowAlpha = isDenseBlock ? 0.065 : 0.08;
    this.reliefFillAlpha = isDenseBlock ? 0.045 : 0.065;

    const z0Hsl = hexToHsl(this.z0Hex);
    const lDelta = isDenseBlock ? 2.2 : 2.8;
    const targetL = Math.max(70, z0Hsl.l - lDelta);
    const targetS = Math.max(4, z0Hsl.s - 2);
    this.reliefFillColor = hslToNumber(z0Hsl.h, targetS, targetL);
    this.reliefFillHex = hslToHex(z0Hsl.h, targetS, targetL);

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
    if (override !== undefined) return override;
    if (this.reducedEffectsOption !== undefined) return this.reducedEffectsOption;
    try {
      return Boolean(useGameStore.getState?.()?.reducedEffects);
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

  private build(): void {
    // Prefer double-pass recessed CanvasTexture Z1 bas-relief when supported
    if (
      this.scene?.textures &&
      typeof this.scene.textures.createCanvas === 'function' &&
      this.scene?.add &&
      typeof this.scene.add.image === 'function'
    ) {
      const texKey = this.createOrbitalCanvasTexture();
      if (texKey) {
        this.orbitalTextureKey = texKey;
        const size = BohrBackgroundRenderer.TEXTURE_SIZE;
        const img = this.scene.add.image(this.centerX, this.centerY, texKey);
        img.setOrigin?.(0.5, 0.5);
        img.setDisplaySize?.(size, size);
        img.setScrollFactor?.(BohrBackgroundRenderer.SCROLL_FACTOR);
        img.setDepth?.(BohrBackgroundRenderer.DEPTH);
        this.orbitalImage = img;
        this.valenceGraphics = this.createLayerGraphics(this.centerX, this.centerY);
        this.drawValenceNodes();
        return;
      }
    }

    // Graphics fallback for headless Vitest environments
    this.shadowGraphics = this.createLayerGraphics(this.centerX + 2, this.centerY + 2);
    this.reliefGraphics = this.createLayerGraphics(this.centerX, this.centerY);
    this.valenceGraphics = this.createLayerGraphics(this.centerX, this.centerY);

    this.drawOrbitalGeometry();
    this.drawValenceNodes();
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

  private createOrbitalCanvasTexture(): string | null {
    const { block, period, isActinide } = this.positionInfo;
    const isDenseBlock = block === 'd' || block === 'f';
    const size = BohrBackgroundRenderer.TEXTURE_SIZE;
    const dpr =
      typeof window !== 'undefined' ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : 1;
    const orientationKey = block === 'p' ? `_o${this.z % 3}` : '';
    const key = `bohr_z1_${block}_p${period}_${isActinide ? 'act' : 'std'}${orientationKey}_${this.z0Hex}`;

    try {
      if (this.scene.textures.exists?.(key)) {
        return key;
      }
      const tex = this.scene.textures.createCanvas(
        key,
        size * dpr,
        size * dpr
      ) as unknown as CanvasLikeTexture | null;
      if (!tex) return null;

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
        const grooveW = ringCount <= 2 ? 12 : 9;
        for (let i = 0; i < ringCount; i++) {
          const radius = R * ((i + 1) / ringCount);
          const outerR = radius + grooveW / 2;
          const innerR = Math.max(4, radius - grooveW / 2);

          // Annulus carved groove (-2.8% L fill + top-left inner shadow +2/+2, blur 4)
          ctx.save?.();
          ctx.beginPath();
          ctx.arc(cx, cy, outerR, 0, Math.PI * 2, false);
          ctx.moveTo(cx + innerR, cy);
          ctx.arc(cx, cy, innerR, 0, Math.PI * 2, true);
          ctx.closePath();
          ctx.clip?.();

          ctx.fillStyle = this.reliefFillHex;
          ctx.fill?.();

          ctx.shadowColor = shadowColorRgba(this.shadowAlpha);
          ctx.shadowBlur = 4;
          ctx.shadowOffsetX = 2;
          ctx.shadowOffsetY = 2;
          ctx.strokeStyle = shadowColorRgba(this.shadowAlpha);
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, outerR, 0, Math.PI * 2, false);
          ctx.stroke?.();
          ctx.restore?.();

          // Bright 1.5 px bottom-right carved lip rim
          ctx.save?.();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx + 0.8, cy + 0.8, outerR, -Math.PI * 0.15, Math.PI * 0.65, false);
          ctx.stroke?.();
          ctx.restore?.();
        }

        // Subtle recessed central s-node pocket
        this.drawRecessedPolarShape(ctx, cx, cy, 32, () => 14, 6, 0.9);
      } else if (block === 'p') {
        const angleOffset = (this.z % 3) * (Math.PI / 4);
        const outerFn = (theta: number) => R * Math.abs(Math.cos(theta - angleOffset)) ** 1.5;
        this.drawRecessedPolarShape(ctx, cx, cy, 84, outerFn, 10, 1.0);
        if (period >= 2) {
          const innerFn = (theta: number) =>
            R * 0.56 * Math.abs(Math.cos(theta - angleOffset)) ** 1.5;
          this.drawRecessedPolarShape(ctx, cx, cy, 72, innerFn, 8, 0.82);
        }
      } else if (block === 'd') {
        // 4-lobe diagonal clover rotated 45° (includes Au Z=79) — contrast <= 6.5%
        const diagOffset = Math.PI / 4;
        const outerFn = (theta: number) => R * Math.abs(Math.cos(2 * (theta - diagOffset)));
        this.drawRecessedPolarShape(ctx, cx, cy, 96, outerFn, 9, 1.0);
        const innerFn = (theta: number) => R * 0.55 * Math.abs(Math.cos(2 * (theta - diagOffset)));
        this.drawRecessedPolarShape(ctx, cx, cy, 84, innerFn, 7, 0.8);
      } else {
        // Block f: 6-lobe Lanthanide or 8-lobe Actinide rosette — contrast <= 6.5%
        const petalFreq = isActinide ? 4 : 3;
        const rFn = (theta: number) =>
          R * (0.1 + 0.9 * Math.abs(Math.cos(petalFreq * theta)) ** 1.35);
        this.drawRecessedPolarShape(ctx, cx, cy, 120, rFn, isDenseBlock ? 7 : 8, 1.0);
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
      // Bilobed figure-8 drops oriented 0° / 45° / 90° by z % 3
      const angleOffset = (this.z % 3) * (Math.PI / 4);
      const drawLobes = (scale: number, alphaScale: number) => {
        const rFn = (theta: number) => R * scale * Math.abs(Math.cos(theta - angleOffset)) ** 1.5;

        shadowG.fillStyle(SHADOW_TINT, this.shadowAlpha * alphaScale);
        shadowG.lineStyle(2, SHADOW_TINT, this.shadowAlpha * alphaScale);
        this.tracePolarCurve(shadowG, 84, rFn);
        shadowG.fillPath?.();
        shadowG.strokePath?.();

        reliefG.fillStyle(this.reliefFillColor, this.reliefFillAlpha * alphaScale);
        this.tracePolarCurve(reliefG, 84, rFn);
        reliefG.fillPath?.();

        reliefG.lineStyle(1.5, 0xffffff, 0.72);
        this.tracePolarCurve(reliefG, 84, rFn, 0.8, 0.8);
        reliefG.strokePath?.();
      };

      drawLobes(1.0, 1.0);
      if (period >= 2) {
        drawLobes(0.56, 0.75);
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

  private drawValenceNodes(): void {
    const g = this.valenceGraphics;
    if (!g) return;
    g.clear?.();
    if (this.valenceNodes.length === 0) return;

    for (const node of this.valenceNodes) {
      const px = Math.cos(node.angle) * node.radius;
      const py = Math.sin(node.angle) * node.radius;
      // Muted engraved stone dot (0x8c877b, low alpha) — zero neon circles
      g.fillStyle(ENGRAVED_STONE_HEX, 0.28);
      g.fillCircle?.(px, py, 3.5);
      g.lineStyle(1, 0xffffff, 0.45);
      g.strokeCircle?.(px, py, 3.5);
    }
  }

  /**
   * Triggers a subtle harmonic pulse on the Z1 bas-relief on BGM beat.
   */
  public pulseOnBeat(): void {
    this.beatPulse = 1.0;
  }

  /**
   * Adds an engraved valence node when the player collects a particle in the level.
   */
  public addValenceElectron(): number {
    const valenceIdx = Math.max(0, this.shells.length - 1);
    const radius = BohrBackgroundRenderer.BASE_RADIUS * 0.78;
    const angle = (this.valenceNodes.length * 2.39996 + this.rotation) % (Math.PI * 2);
    const angularSpeed = (valenceIdx % 2 === 0 ? 1 : -1) * (0.35 / (valenceIdx + 1));

    this.shells[valenceIdx] = (this.shells[valenceIdx] ?? 0) + 1;
    this.valenceNodes.push({ radius, angle, angularSpeed });
    this.beatPulse = Math.max(this.beatPulse, 0.9);
    this.drawValenceNodes();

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
    this.drawValenceNodes();
  }

  public update(_time: number, delta: number, reducedEffects?: boolean): void {
    const dt = Math.min(Math.max(0, delta), 50) / 1000;
    const reduced = this.isReducedEffects(reducedEffects);

    if (this.beatPulse > 0) {
      this.beatPulse = Math.max(0, this.beatPulse - dt * 3.2);
    }

    if (reduced) {
      this.orbitalImage?.setScale?.(1);
      this.shadowGraphics?.setScale?.(1);
      this.reliefGraphics?.setScale?.(1);
      return;
    }

    this.rotation += BohrBackgroundRenderer.ROTATION_SPEED_RAD_S * dt;
    const pulseScale = 1 + this.beatPulse * 0.012;

    if (this.orbitalImage) {
      this.orbitalImage.setScale?.(pulseScale);
      this.orbitalImage.setRotation?.(this.rotation);
    }
    if (this.shadowGraphics) {
      this.shadowGraphics.setScale?.(pulseScale);
      this.shadowGraphics.setRotation?.(this.rotation);
    }
    if (this.reliefGraphics) {
      this.reliefGraphics.setScale?.(pulseScale);
      this.reliefGraphics.setRotation?.(this.rotation);
    }

    if (this.valenceNodes.length > 0) {
      for (const node of this.valenceNodes) {
        node.angle += node.angularSpeed * dt;
      }
      this.drawValenceNodes();
    }
  }

  public resize(centerX: number, centerY: number): void {
    this.centerX = centerX;
    this.centerY = centerY;

    this.orbitalImage?.setPosition?.(centerX, centerY);
    this.shadowGraphics?.setPosition?.(centerX + 2, centerY + 2);
    this.reliefGraphics?.setPosition?.(centerX, centerY);
    this.valenceGraphics?.setPosition?.(centerX, centerY);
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

  public getRotation(): number {
    return this.rotation;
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
    this.orbitalImage?.destroy?.();
    this.orbitalImage = null;
    this.orbitalTextureKey = null;
    this.shadowGraphics?.destroy?.();
    this.shadowGraphics = null;
    this.reliefGraphics?.destroy?.();
    this.reliefGraphics = null;
    this.valenceGraphics?.destroy?.();
    this.valenceGraphics = null;
    this.valenceNodes = [];
  }
}
