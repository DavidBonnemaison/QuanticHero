import type Phaser from 'phaser';
import { isReducedMotionActive } from '../audio/BeatPulseTracker';
import {
  type ChemicalFamily,
  type PeriodicBlock,
  getChemicalFamily,
  getElementAtmospherePalette,
  getPeriodicPosition
} from '../data/spectroscopy';
import { hexToNumber } from '../scenes/systems/MaquetteRenderer';

interface FarAmbientDisc {
  px: number;
  py: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  isHollow: boolean;
  color: number;
  phase: number;
}

type MidMoteKind = 'circle' | 'ring' | 'diamond' | 'dumbbell';

interface MidAmbientMote {
  px: number;
  py: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  kind: MidMoteKind;
  color: number;
  phase: number;
  rot: number;
  rotSpeed: number;
}

export interface AmbientCameraView {
  scrollX?: number;
  scrollY?: number;
  width?: number;
  height?: number;
  zoom?: number;
}

export interface AmbientMotionOptions {
  reducedEffects?: boolean;
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function wrapCoord(val: number, min: number, span: number): number {
  const safeSpan = Math.max(1, span);
  return min + ((((val - min) % safeSpan) + safeSpan) % safeSpan);
}

/**
 * Multi-parallax continuous living ambient atmosphere behind Z2/Z3 gameplay.
 * Zero CanvasTexture redraws in update(): draws onto two lightweight Graphics layers
 * (Far depth 0.8 @ scrollFactor 0.20 and Mid depth 2.2 @ scrollFactor 0.52) with
 * camera-zoom viewport wrapping so every arena is alive edge-to-edge.
 */
export class AmbientMotionLayer {
  public static readonly FAR_DEPTH = 0.8;
  public static readonly FAR_SCROLL_FACTOR = 0.2;
  public static readonly MID_DEPTH = 2.2;
  public static readonly MID_SCROLL_FACTOR = 0.52;

  private readonly z: number;
  private readonly block: PeriodicBlock;
  private readonly chemicalFamily: ChemicalFamily;
  private readonly spectralColors: number[];
  private readonly reducedEffectsOption?: boolean;

  private farGfx: Phaser.GameObjects.Graphics | null = null;
  private midGfx: Phaser.GameObjects.Graphics | null = null;
  private farDiscs: FarAmbientDisc[] = [];
  private midMotes: MidAmbientMote[] = [];
  private elapsedSec = 0;

  constructor(scene: Phaser.Scene, z: number, options?: AmbientMotionOptions) {
    this.z = Math.max(1, Math.min(118, Math.round(z)));
    this.block = getPeriodicPosition(this.z).block;
    this.chemicalFamily = getChemicalFamily(this.z);
    this.reducedEffectsOption = options?.reducedEffects;

    const atmosphere = getElementAtmospherePalette(this.z);
    this.spectralColors = atmosphere.accentSpectralHexes.map((hex) => hexToNumber(hex));
    if (this.spectralColors.length === 0) {
      this.spectralColors = [hexToNumber(atmosphere.dominantAccentHex)];
    }

    if (scene?.add && typeof scene.add.graphics === 'function') {
      const fg = scene.add.graphics();
      fg.setDepth?.(AmbientMotionLayer.FAR_DEPTH);
      fg.setScrollFactor?.(AmbientMotionLayer.FAR_SCROLL_FACTOR);
      fg.setBlendMode?.(0);
      this.farGfx = fg;

      const mg = scene.add.graphics();
      mg.setDepth?.(AmbientMotionLayer.MID_DEPTH);
      mg.setScrollFactor?.(AmbientMotionLayer.MID_SCROLL_FACTOR);
      mg.setBlendMode?.(0);
      this.midGfx = mg;
    }

    this.initParticles();
  }

  private resolveFamilyMoteKinds(): MidMoteKind[] {
    switch (this.chemicalFamily) {
      case 'noble_gas':
        return ['ring', 'circle', 'ring', 'ring'];
      case 'alkali_alkaline_earth':
        return ['circle', 'circle', 'dumbbell', 'circle'];
      case 'transition_metal':
        return ['diamond', 'diamond', 'circle', 'ring'];
      case 'nonmetal_halogen':
        return ['dumbbell', 'ring', 'diamond', 'dumbbell'];
      case 'lanthanide_actinide':
        return ['ring', 'diamond', 'ring', 'diamond'];
      case 'metalloid':
        return ['diamond', 'circle', 'diamond', 'circle'];
      case 'post_transition':
        return ['dumbbell', 'circle', 'diamond', 'circle'];
    }
  }

  private resolveFlowVelocity(rng: () => number, speedScale: number): { vx: number; vy: number } {
    const familyBoost =
      this.chemicalFamily === 'noble_gas'
        ? 0.58
        : this.chemicalFamily === 'lanthanide_actinide'
          ? 1.25
          : this.chemicalFamily === 'nonmetal_halogen'
            ? 1.15
            : this.chemicalFamily === 'transition_metal'
              ? 0.9
              : 1.0;
    const s = speedScale * familyBoost;
    if (this.block === 's') {
      return {
        vx: (rng() - 0.5) * 18 * s,
        vy: -(20 + rng() * 20) * s
      };
    }
    if (this.block === 'p') {
      return {
        vx: (18 + rng() * 18) * s,
        vy: -(12 + rng() * 16) * s
      };
    }
    if (this.block === 'd') {
      return {
        vx: (24 + rng() * 20) * s,
        vy: (rng() - 0.5) * 12 * s
      };
    }
    const angle = rng() * Math.PI * 2;
    const speed = (22 + rng() * 20) * s;
    return {
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed
    };
  }

  private initParticles(): void {
    const rng = createSeededRng(this.z * 7919 + 131);
    const kinds = this.resolveFamilyMoteKinds();
    const hollowMask = this.chemicalFamily === 'noble_gas' ? 2 : 3;

    this.farDiscs = [];
    for (let i = 0; i < 12; i++) {
      const flow = this.resolveFlowVelocity(rng, 0.35);
      this.farDiscs.push({
        px: rng() * 1600,
        py: rng() * 1200,
        vx: flow.vx,
        vy: flow.vy,
        radius: 10 + rng() * 14,
        alpha: 0.045 + rng() * 0.04,
        isHollow: i % hollowMask === 0,
        color: this.spectralColors[i % this.spectralColors.length],
        phase: rng() * Math.PI * 2
      });
    }

    this.midMotes = [];
    for (let i = 0; i < 22; i++) {
      const flow = this.resolveFlowVelocity(rng, 1.0);
      this.midMotes.push({
        px: rng() * 1600,
        py: rng() * 1200,
        vx: flow.vx,
        vy: flow.vy,
        radius: 2.0 + rng() * 3.5,
        alpha: 0.09 + rng() * 0.09,
        kind: kinds[i % kinds.length],
        color: this.spectralColors[(i * 3) % this.spectralColors.length],
        phase: rng() * Math.PI * 2,
        rot: rng() * Math.PI * 2,
        rotSpeed: (rng() - 0.5) * 1.6
      });
    }
  }

  public update(
    _timeMs: number,
    deltaMs: number,
    cam?: AmbientCameraView,
    dioramaPx = 0,
    dioramaPy = 0,
    reducedOverride?: boolean
  ): void {
    const reduced =
      reducedOverride !== undefined
        ? isReducedMotionActive(reducedOverride)
        : isReducedMotionActive(this.reducedEffectsOption);
    const dt = reduced ? 0 : Math.min(Math.max(0, deltaMs), 50) * 0.001;
    this.elapsedSec += dt;

    for (const d of this.farDiscs) {
      if (dt > 0) {
        d.px += (d.vx + Math.cos(this.elapsedSec * 0.6 + d.phase) * 4) * dt;
        d.py += (d.vy + Math.sin(this.elapsedSec * 0.5 + d.phase) * 4) * dt;
      }
    }
    for (const m of this.midMotes) {
      if (dt > 0) {
        m.px += (m.vx + Math.sin(this.elapsedSec * 1.15 + m.phase) * 8) * dt;
        m.py += (m.vy + Math.cos(this.elapsedSec * 0.95 + m.phase) * 8) * dt;
        m.rot += m.rotSpeed * dt;
      }
    }

    const zoom = Math.max(0.25, cam?.zoom ?? 1);
    const invZoom = 1 / zoom;
    const camW = cam?.width ?? 800;
    const camH = cam?.height ?? 600;
    const scrollX = cam?.scrollX ?? 0;
    const scrollY = cam?.scrollY ?? 0;
    const spanW = camW * invZoom + 80;
    const spanH = camH * invZoom + 80;

    if (this.farGfx?.active !== false && this.farGfx) {
      const fg = this.farGfx;
      fg.clear?.();
      const sf = AmbientMotionLayer.FAR_SCROLL_FACTOR;
      const cx = scrollX * sf + camW * 0.5;
      const cy = scrollY * sf + camH * 0.5;
      const left = cx - spanW * 0.5;
      const top = cy - spanH * 0.5;

      // Translucent slow far depth discs
      for (const d of this.farDiscs) {
        const wx = wrapCoord(d.px - dioramaPx * 18, left, spanW);
        const wy = wrapCoord(d.py - dioramaPy * 18, top, spanH);
        const alpha = reduced ? d.alpha * 0.65 : d.alpha;
        const r = d.radius * invZoom;
        if (d.isHollow) {
          fg.lineStyle?.(1.5 * invZoom, d.color, alpha);
          fg.strokeCircle?.(wx, wy, r);
        } else {
          fg.fillStyle?.(d.color, alpha);
          fg.fillCircle?.(wx, wy, r);
        }
      }

      // 4 undulating spectral field ribbons sweeping smoothly across viewport (omitted in reduced mode)
      if (!reduced) {
        const ribbonSteps = 18;
        for (let rIdx = 0; rIdx < 4; rIdx++) {
          const ribbonColor = this.spectralColors[rIdx % this.spectralColors.length];
          const baseY = top + ((rIdx + 0.6) / 4.2) * spanH - dioramaPy * (10 + rIdx * 2);
          const amp = (14 + rIdx * 4) * invZoom;
          const speed = 0.55 + rIdx * 0.14;
          const freq = 1.4 + rIdx * 0.35;
          fg.lineStyle?.((1.5 + rIdx * 0.2) * invZoom, ribbonColor, 0.055 + rIdx * 0.01);
          fg.beginPath?.();
          for (let s = 0; s <= ribbonSteps; s++) {
            const frac = s / ribbonSteps;
            const rx = left + frac * spanW;
            const ry =
              baseY + Math.sin(frac * Math.PI * 2 * freq + this.elapsedSec * speed + rIdx) * amp;
            if (s === 0) {
              fg.moveTo?.(rx, ry);
            } else {
              fg.lineTo?.(rx, ry);
            }
          }
          fg.strokePath?.();
        }
      }
    }

    if (this.midGfx?.active !== false && this.midGfx) {
      const mg = this.midGfx;
      mg.clear?.();
      const sf = AmbientMotionLayer.MID_SCROLL_FACTOR;
      const cx = scrollX * sf + camW * 0.5;
      const cy = scrollY * sf + camH * 0.5;
      const left = cx - spanW * 0.5;
      const top = cy - spanH * 0.5;
      const activeCount = reduced ? Math.min(8, this.midMotes.length) : this.midMotes.length;

      for (let i = 0; i < activeCount; i++) {
        const m = this.midMotes[i];
        const wx = wrapCoord(m.px - dioramaPx * 8, left, spanW);
        const wy = wrapCoord(m.py - dioramaPy * 8, top, spanH);
        const alpha = reduced ? m.alpha * 0.65 : m.alpha;
        const r = m.radius * invZoom;

        if (m.kind === 'circle') {
          mg.fillStyle?.(m.color, alpha);
          mg.fillCircle?.(wx, wy, r);
        } else if (m.kind === 'ring') {
          mg.lineStyle?.(1.4 * invZoom, m.color, alpha);
          mg.strokeCircle?.(wx, wy, r);
        } else if (m.kind === 'diamond') {
          const cosR = Math.cos(m.rot);
          const sinR = Math.sin(m.rot);
          const rx0 = wx + cosR * r;
          const ry0 = wy + sinR * r;
          const rx1 = wx - sinR * (r * 0.65);
          const ry1 = wy + cosR * (r * 0.65);
          const rx2 = wx - cosR * r;
          const ry2 = wy - sinR * r;
          const rx3 = wx + sinR * (r * 0.65);
          const ry3 = wy - cosR * (r * 0.65);
          mg.fillStyle?.(m.color, alpha);
          mg.beginPath?.();
          mg.moveTo?.(rx0, ry0);
          mg.lineTo?.(rx1, ry1);
          mg.lineTo?.(rx2, ry2);
          mg.lineTo?.(rx3, ry3);
          mg.closePath?.();
          mg.fillPath?.();
        } else {
          // Compact 2-atom dumbbell molecule
          const sep = r * 1.15;
          const dx = Math.cos(m.rot) * sep;
          const dy = Math.sin(m.rot) * sep;
          mg.lineStyle?.(1.2 * invZoom, m.color, alpha * 0.8);
          mg.lineBetween?.(wx - dx, wy - dy, wx + dx, wy + dy);
          mg.fillStyle?.(m.color, alpha);
          mg.fillCircle?.(wx - dx, wy - dy, r * 0.48);
          mg.fillCircle?.(wx + dx, wy + dy, r * 0.48);
        }
      }
    }
  }

  public getFarMoteCount(): number {
    return this.farDiscs.length;
  }

  public getMidMoteCount(): number {
    return this.midMotes.length;
  }

  public getElapsedSec(): number {
    return this.elapsedSec;
  }

  public getMoteSamplePosition(index = 0): { px: number; py: number } {
    const mote = this.midMotes[index % Math.max(1, this.midMotes.length)];
    return mote ? { px: mote.px, py: mote.py } : { px: 0, py: 0 };
  }

  public getSpectralColors(): number[] {
    return [...this.spectralColors];
  }

  public destroy(): void {
    this.farGfx?.destroy?.();
    this.farGfx = null;
    this.midGfx?.destroy?.();
    this.midGfx = null;
    this.farDiscs = [];
    this.midMotes = [];
  }
}
