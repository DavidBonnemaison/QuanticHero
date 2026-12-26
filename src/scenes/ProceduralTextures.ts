import type Phaser from 'phaser';
import type { ParticleType } from '../types';
import {
  BUMPER_FACE,
  INK_PRIMARY_HEX,
  IVORY_CARD_HEX,
  PLUM_BETA_HEX,
  SHADOW_TINT,
  SLATE_DARK_HEX,
  WALL_KICK_EDGE,
  WALL_KICK_FACE,
  drawTwoFacetSpikes
} from './systems/MaquetteRenderer';

export const PORTAL_TEXTURE_KEY = 'portal';
export const SPIKE_TEXTURE_KEY = 'spike';
export const PARTICLE_TEXTURE_SIZE = 64;
export const PORTAL_TEXTURE_SIZE = 128;
export const SPIKE_TEXTURE_WIDTH = 64;
export const SPIKE_TEXTURE_HEIGHT = 32;

export interface ParticleVisualSpec {
  type: ParticleType;
  textureKey: string;
  shapeId:
    | 'double_rings'
    | 'kinetic_chevrons'
    | 'orbital_arrow_up'
    | 'orbital_arrow_down'
    | 'wave_barrier'
    | 'opposite_spins'
    | 'relativistic_hourglass'
    | 'crystallized_sinusoid';
  symbol: string;
  colorHex: string;
  colorInt: number;
  accentInt: number;
  darkText?: boolean;
}

export const PARTICLE_VISUAL_SPECS: Record<ParticleType, ParticleVisualSpec> = {
  duplicate: {
    type: 'duplicate',
    textureKey: 'particle-duplicate',
    shapeId: 'double_rings',
    symbol: '◎',
    colorHex: '#2B9EB3',
    colorInt: 0x2b9eb3,
    accentInt: INK_PRIMARY_HEX,
    darkText: true
  },
  speed: {
    type: 'speed',
    textureKey: 'particle-speed',
    shapeId: 'kinetic_chevrons',
    symbol: '>>',
    colorHex: '#C86D2D',
    colorInt: 0xc86d2d,
    accentInt: INK_PRIMARY_HEX,
    darkText: true
  },
  lowGravity: {
    type: 'lowGravity',
    textureKey: 'particle-lowGravity',
    shapeId: 'orbital_arrow_up',
    symbol: '↑',
    colorHex: '#2E8B6E',
    colorInt: 0x2e8b6e,
    accentInt: INK_PRIMARY_HEX,
    darkText: true
  },
  antiGravity: {
    type: 'antiGravity',
    textureKey: 'particle-antiGravity',
    shapeId: 'orbital_arrow_down',
    symbol: '↓',
    colorHex: '#2B7A9B',
    colorInt: 0x2b7a9b,
    accentInt: INK_PRIMARY_HEX,
    darkText: true
  },
  tunnel: {
    type: 'tunnel',
    textureKey: 'particle-tunnel',
    shapeId: 'wave_barrier',
    symbol: '~|~',
    colorHex: '#C28B22',
    colorInt: 0xc28b22,
    accentInt: INK_PRIMARY_HEX,
    darkText: true
  },
  pauli: {
    type: 'pauli',
    textureKey: 'particle-pauli',
    shapeId: 'opposite_spins',
    symbol: '↑↓',
    colorHex: '#B86B28',
    colorInt: 0xb86b28,
    accentInt: INK_PRIMARY_HEX,
    darkText: true
  },
  timeDilation: {
    type: 'timeDilation',
    textureKey: 'particle-timeDilation',
    shapeId: 'relativistic_hourglass',
    symbol: '⌛',
    colorHex: '#5D5499',
    colorInt: 0x5d5499,
    accentInt: INK_PRIMARY_HEX,
    darkText: true
  },
  condense: {
    type: 'condense',
    textureKey: 'particle-condense',
    shapeId: 'crystallized_sinusoid',
    symbol: '◇',
    colorHex: '#2A8F88',
    colorInt: 0x2a8f88,
    accentInt: INK_PRIMARY_HEX,
    darkText: true
  }
};

export const PARTICLE_TEXTURE_KEYS: Record<ParticleType, string> = {
  duplicate: PARTICLE_VISUAL_SPECS.duplicate.textureKey,
  speed: PARTICLE_VISUAL_SPECS.speed.textureKey,
  lowGravity: PARTICLE_VISUAL_SPECS.lowGravity.textureKey,
  antiGravity: PARTICLE_VISUAL_SPECS.antiGravity.textureKey,
  tunnel: PARTICLE_VISUAL_SPECS.tunnel.textureKey,
  pauli: PARTICLE_VISUAL_SPECS.pauli.textureKey,
  timeDilation: PARTICLE_VISUAL_SPECS.timeDilation.textureKey,
  condense: PARTICLE_VISUAL_SPECS.condense.textureKey
};

export const ALL_PARTICLE_TYPES: readonly ParticleType[] = [
  'duplicate',
  'speed',
  'lowGravity',
  'antiGravity',
  'tunnel',
  'pauli',
  'timeDilation',
  'condense'
];

function createOffscreenGraphics(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  if (scene.make && typeof scene.make.graphics === 'function') {
    return scene.make.graphics({ x: 0, y: 0 }, false);
  }
  return scene.add.graphics();
}

function createPortalCanvasTexture(scene: Phaser.Scene): boolean {
  if (!scene?.textures || typeof scene.textures.createCanvas !== 'function') {
    return false;
  }
  try {
    if (scene.textures.exists(PORTAL_TEXTURE_KEY)) {
      return true;
    }
    const size = PORTAL_TEXTURE_SIZE;
    const tex = scene.textures.createCanvas(PORTAL_TEXTURE_KEY, size, size) as unknown as {
      getContext?: () => CanvasRenderingContext2D | null;
      canvas?: HTMLCanvasElement;
      refresh?: () => void;
    } | null;
    if (!tex) return false;
    const ctx =
      typeof tex.getContext === 'function'
        ? tex.getContext()
        : (tex.canvas?.getContext?.('2d') ?? null);
    if (!ctx) return false;

    const cx = size / 2;
    const cy = size / 2;
    ctx.clearRect?.(0, 0, size, size);

    // Recessed circular Z2 cavity + top-left inner shadow + bright bottom-right rim (aligned with 0.56 portalSprite scale -> 33.6 px world)
    ctx.save?.();
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(220, 224, 232, 0.85)';
    ctx.fill();
    ctx.clip?.();
    ctx.shadowColor = 'rgba(38, 42, 54, 0.22)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 4;
    ctx.strokeStyle = 'rgba(38, 42, 54, 0.24)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 60, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore?.();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + 1, cy + 1, 59, -0.2, Math.PI * 0.65);
    ctx.stroke();

    // Outer slate ring (#2F3A4D, 53.5 * 0.56 = 30.0 px world)
    ctx.strokeStyle = '#2F3A4D';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 53.5, 0, Math.PI * 2);
    ctx.stroke();

    // Inner cyan ring (#52C4D6, 32 * 0.56 = 17.9 px world)
    ctx.strokeStyle = '#52C4D6';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.stroke();

    // Matte #1F2733 central focal core (10.7 * 0.56 = 6.0 px world)
    ctx.fillStyle = '#1F2733';
    ctx.beginPath();
    ctx.arc(cx, cy, 10.7, 0, Math.PI * 2);
    ctx.fill();

    tex.refresh?.();
    return true;
  } catch {
    return false;
  }
}

function drawPortalTexture(g: Phaser.GameObjects.Graphics): void {
  const cx = PORTAL_TEXTURE_SIZE / 2;
  const cy = PORTAL_TEXTURE_SIZE / 2;

  // Engraved recessed cavity bevel (315° light, aligned with 0.56 portalSprite scale)
  g.fillStyle(SHADOW_TINT, 0.14);
  g.fillCircle(cx + 1.5, cy + 1.5, 60);
  g.lineStyle(1.5, 0xffffff, 0.72);
  g.strokeCircle(cx + 1, cy + 1, 59);

  // Outer engraved slate architectural ring (#2F3A4D)
  g.lineStyle(5, SLATE_DARK_HEX, 0.94);
  g.strokeCircle(cx, cy, 53.5);

  // Secondary inner cyan ring (#52C4D6)
  g.lineStyle(2.8, WALL_KICK_FACE, 0.94);
  g.strokeCircle(cx, cy, 32);

  // Matte dial markers on outer ring
  g.fillStyle(IVORY_CARD_HEX, 0.98);
  g.fillCircle(cx + 53.5, cy, 4);
  g.fillCircle(cx - 53.5, cy, 4);
  g.fillStyle(SLATE_DARK_HEX, 0.95);
  g.fillCircle(cx + 53.5, cy, 1.8);
  g.fillCircle(cx - 53.5, cy, 1.8);

  // Matte core (#1F2733) — zero #050814 / #000000
  g.fillStyle(INK_PRIMARY_HEX, 0.96);
  g.fillCircle(cx, cy, 10.7);

  // Crisp inner bevel rim
  g.lineStyle(2, WALL_KICK_FACE, 0.95);
  g.strokeCircle(cx, cy, 10.7);
}

function drawSpikeTexture(g: Phaser.GameObjects.Graphics): void {
  drawTwoFacetSpikes(g, 0, 0, SPIKE_TEXTURE_WIDTH, SPIKE_TEXTURE_HEIGHT, 'up', 2);
}

function tracePolygon(
  g: Phaser.GameObjects.Graphics,
  pts: ReadonlyArray<readonly [number, number]>,
  fill: boolean
): void {
  if (
    typeof g.beginPath !== 'function' ||
    typeof g.moveTo !== 'function' ||
    typeof g.lineTo !== 'function' ||
    typeof g.closePath !== 'function'
  ) {
    return;
  }
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    g.lineTo(pts[i][0], pts[i][1]);
  }
  g.closePath();
  if (fill) {
    g.fillPath?.();
  } else {
    g.strokePath?.();
  }
}

function getSpecimenPolygon(
  type: ParticleType,
  cx: number,
  cy: number,
  r: number
): ReadonlyArray<readonly [number, number]> | null {
  switch (type) {
    case 'speed':
      return [
        [cx - r * 0.78, cy - r * 0.72],
        [cx + r * 0.96, cy],
        [cx - r * 0.78, cy + r * 0.72],
        [cx - r * 0.42, cy]
      ];
    case 'lowGravity':
      return [
        [cx, cy - r * 1.04],
        [cx + r * 0.88, cy + r * 0.42],
        [cx + r * 0.36, cy + r * 0.92],
        [cx - r * 0.36, cy + r * 0.92],
        [cx - r * 0.88, cy + r * 0.42]
      ];
    case 'antiGravity':
      return [
        [cx - r * 0.36, cy - r * 0.92],
        [cx + r * 0.36, cy - r * 0.92],
        [cx + r * 0.88, cy - r * 0.42],
        [cx, cy + r * 1.04],
        [cx - r * 0.88, cy - r * 0.42]
      ];
    case 'pauli':
      return Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
      });
    case 'timeDilation':
      return Array.from({ length: 8 }, (_, i) => {
        const a = (Math.PI / 4) * i + Math.PI / 8;
        return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
      });
    case 'condense':
      return [
        [cx, cy - r * 1.06],
        [cx + r * 0.84, cy - r * 0.25],
        [cx + r * 0.84, cy + r * 0.25],
        [cx, cy + r * 1.06],
        [cx - r * 0.84, cy + r * 0.25],
        [cx - r * 0.84, cy - r * 0.25]
      ];
    default:
      return null;
  }
}

function drawParticleBadgeFrame(g: Phaser.GameObjects.Graphics, spec: ParticleVisualSpec): void {
  const cx = PARTICLE_TEXTURE_SIZE / 2;
  const cy = PARTICLE_TEXTURE_SIZE / 2;
  const poly = getSpecimenPolygon(spec.type, cx, cy, 24.5);
  const canFillPoly = Boolean(poly && typeof g.fillPath === 'function');

  // Soft 315° offset drop shadow (preserves SHADOW_TINT @ 0.24 contract)
  g.fillStyle(SHADOW_TINT, 0.12);
  if (canFillPoly && poly) {
    tracePolygon(
      g,
      poly.map(([px, py]) => [px + 3.5, py + 4.5] as const),
      true
    );
  } else {
    g.fillCircle(cx + 3.5, cy + 4.5, 26.5);
  }
  g.fillStyle(SHADOW_TINT, 0.24);
  if (canFillPoly && poly) {
    tracePolygon(
      g,
      poly.map(([px, py]) => [px + 2.5, py + 3.5] as const),
      true
    );
  } else {
    g.fillCircle(cx + 2.5, cy + 3.5, 25);
  }

  // Crisp pure white specimen face (preserves 0xffffff @ 1 contract)
  g.fillStyle(0xffffff, 1);
  if (canFillPoly && poly) {
    tracePolygon(g, poly, true);
    g.lineStyle(4, spec.colorInt, 1);
    tracePolygon(g, poly, false);
    const outerPoly = getSpecimenPolygon(spec.type, cx, cy, 26.2);
    if (outerPoly) {
      g.lineStyle(1.4, INK_PRIMARY_HEX, 0.72);
      tracePolygon(g, outerPoly, false);
    }
    return;
  }

  if (spec.type === 'duplicate') {
    // Bilobed double-capsule medallion
    g.fillCircle(cx - 8, cy, 18.5);
    g.fillCircle(cx + 8, cy, 18.5);
    g.lineStyle(4, spec.colorInt, 1);
    g.strokeCircle(cx - 8, cy, 17.5);
    g.strokeCircle(cx + 8, cy, 17.5);
    g.lineStyle(1.4, INK_PRIMARY_HEX, 0.7);
    g.strokeCircle(cx - 8, cy, 19.5);
    g.strokeCircle(cx + 8, cy, 19.5);
    return;
  }

  // 'tunnel': split ring puck with lateral pass-through notch
  g.fillCircle(cx, cy, 24.5);
  if (typeof g.arc === 'function') {
    g.lineStyle(1.5, 0xffffff, 0.8);
    g.beginPath();
    g.arc(cx, cy, 21.5, Math.PI * 0.85, Math.PI * 1.65, false);
    g.strokePath();

    g.lineStyle(4.2, spec.colorInt, 1);
    g.beginPath();
    g.arc(cx, cy, 23.5, 0.35, Math.PI - 0.35, false);
    g.strokePath();
    g.beginPath();
    g.arc(cx, cy, 23.5, Math.PI + 0.35, Math.PI * 2 - 0.35, false);
    g.strokePath();
  } else {
    g.lineStyle(4.2, spec.colorInt, 1);
    g.strokeCircle(cx, cy, 23.5);
  }
  g.lineStyle(1.5, INK_PRIMARY_HEX, 0.72);
  g.strokeCircle(cx, cy, 25.5);
}

function drawParticleGlyph(g: Phaser.GameObjects.Graphics, spec: ParticleVisualSpec): void {
  const cx = PARTICLE_TEXTURE_SIZE / 2;
  const cy = PARTICLE_TEXTURE_SIZE / 2;

  drawParticleBadgeFrame(g, spec);

  switch (spec.type) {
    case 'duplicate': {
      // Interlaced double rings (◎)
      g.lineStyle(3.2, spec.colorInt, 0.98);
      g.strokeCircle(cx - 6.5, cy, 9.5);
      g.lineStyle(3.2, spec.accentInt, 0.92);
      g.strokeCircle(cx + 6.5, cy, 9.5);
      g.fillStyle(spec.colorInt, 1);
      g.fillCircle(cx - 6.5, cy, 2.5);
      g.fillStyle(spec.accentInt, 0.95);
      g.fillCircle(cx + 6.5, cy, 2.5);
      break;
    }
    case 'speed': {
      // Kinetic chevrons (>>)
      g.lineStyle(4, spec.colorInt, 1);
      for (const offset of [-6.5, 5]) {
        g.beginPath();
        g.moveTo(cx + offset - 5.5, cy - 10);
        g.lineTo(cx + offset + 5, cy);
        g.lineTo(cx + offset - 5.5, cy + 10);
        g.strokePath();
      }
      break;
    }
    case 'lowGravity': {
      // Ascending orbital arrow (↑)
      g.lineStyle(3.5, spec.colorInt, 1);
      g.lineBetween(cx, cy + 10, cx, cy - 11);
      g.beginPath();
      g.moveTo(cx - 8.5, cy - 3);
      g.lineTo(cx, cy - 12);
      g.lineTo(cx + 8.5, cy - 3);
      g.strokePath();
      if (typeof g.arc === 'function') {
        g.lineStyle(2.4, spec.accentInt, 0.72);
        g.beginPath();
        g.arc(cx, cy + 15, 12, Math.PI * 1.18, Math.PI * 1.82, false);
        g.strokePath();
      }
      break;
    }
    case 'antiGravity': {
      // Inverted orbital arrow (↓)
      g.lineStyle(3.5, spec.colorInt, 1);
      g.lineBetween(cx, cy - 10, cx, cy + 11);
      g.beginPath();
      g.moveTo(cx - 8.5, cy + 3);
      g.lineTo(cx, cy + 12);
      g.lineTo(cx + 8.5, cy + 3);
      g.strokePath();
      if (typeof g.arc === 'function') {
        g.lineStyle(2.4, spec.accentInt, 0.72);
        g.beginPath();
        g.arc(cx, cy - 15, 12, Math.PI * 0.18, Math.PI * 0.82, false);
        g.strokePath();
      }
      break;
    }
    case 'tunnel': {
      // Wave passing through a vertical slate barrier (~|~)
      g.fillStyle(spec.accentInt, 0.88);
      g.fillRect(cx - 2, cy - 14, 4, 28);
      g.lineStyle(3.2, spec.colorInt, 1);
      g.beginPath();
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const px = cx - 15 + t * 30;
        const py = cy + Math.sin(t * Math.PI * 2) * 7.5;
        if (i === 0) {
          g.moveTo(px, py);
        } else {
          g.lineTo(px, py);
        }
      }
      g.strokePath();
      break;
    }
    case 'pauli': {
      // Opposite spin arrows (↑↓)
      g.lineStyle(3.2, spec.colorInt, 1);
      const lx = cx - 7.5;
      g.lineBetween(lx, cy + 10, lx, cy - 10);
      g.beginPath();
      g.moveTo(lx - 4.5, cy - 4.5);
      g.lineTo(lx, cy - 10);
      g.lineTo(lx + 4.5, cy - 4.5);
      g.strokePath();

      const rx = cx + 7.5;
      g.lineStyle(3.2, spec.accentInt, 0.92);
      g.lineBetween(rx, cy - 10, rx, cy + 10);
      g.beginPath();
      g.moveTo(rx - 4.5, cy + 4.5);
      g.lineTo(rx, cy + 10);
      g.lineTo(rx + 4.5, cy + 4.5);
      g.strokePath();

      g.lineStyle(2, spec.colorInt, 0.85);
      g.lineBetween(cx, cy - 4, cx, cy + 4);
      break;
    }
    case 'timeDilation': {
      // Relativistic hourglass (⌛)
      g.lineStyle(3, spec.colorInt, 1);
      g.lineBetween(cx - 10, cy - 12, cx + 10, cy - 12);
      g.lineBetween(cx - 10, cy + 12, cx + 10, cy + 12);
      g.beginPath();
      g.moveTo(cx - 8.5, cy - 12);
      g.lineTo(cx + 8.5, cy + 12);
      g.moveTo(cx + 8.5, cy - 12);
      g.lineTo(cx - 8.5, cy + 12);
      g.strokePath();
      g.fillStyle(spec.accentInt, 0.86);
      g.fillTriangle(cx - 4.5, cy + 10.5, cx, cy + 2.5, cx + 4.5, cy + 10.5);
      break;
    }
    case 'condense': {
      // Crystallized diamond wave (◇)
      g.lineStyle(3.2, spec.colorInt, 1);
      g.beginPath();
      g.moveTo(cx - 15, cy);
      g.lineTo(cx - 7.5, cy - 9);
      g.lineTo(cx, cy);
      g.lineTo(cx + 7.5, cy + 9);
      g.lineTo(cx + 15, cy);
      g.strokePath();
      g.fillStyle(spec.accentInt, 0.94);
      g.fillCircle(cx - 7.5, cy - 9, 2.8);
      g.fillCircle(cx, cy, 2.8);
      g.fillCircle(cx + 7.5, cy + 9, 2.8);
      break;
    }
  }
}

/**
 * Procedurally generates and registers all Maquette Épurée startup textures:
 * - 'portal': engraved slate/cyan concentric cavity with matte #1F2733 core
 * - 'spike': 2-facet terracotta pyramids on a neutral base
 * - 8 light-calibrated sculptural ivory particle pucks ('particle-<type>')
 */
export function generateProceduralTextures(scene: Phaser.Scene): string[] {
  const registered: string[] = [];

  const ensureTexture = (
    key: string,
    width: number,
    height: number,
    drawer: (g: Phaser.GameObjects.Graphics) => void
  ) => {
    if (!scene.textures?.exists(key)) {
      const g = createOffscreenGraphics(scene);
      drawer(g);
      g.generateTexture(key, width, height);
      g.destroy();
    }
    registered.push(key);
  };

  if (!createPortalCanvasTexture(scene)) {
    ensureTexture(PORTAL_TEXTURE_KEY, PORTAL_TEXTURE_SIZE, PORTAL_TEXTURE_SIZE, drawPortalTexture);
  } else {
    registered.push(PORTAL_TEXTURE_KEY);
  }
  ensureTexture(SPIKE_TEXTURE_KEY, SPIKE_TEXTURE_WIDTH, SPIKE_TEXTURE_HEIGHT, drawSpikeTexture);

  for (const type of ALL_PARTICLE_TYPES) {
    const spec = PARTICLE_VISUAL_SPECS[type];
    ensureTexture(spec.textureKey, PARTICLE_TEXTURE_SIZE, PARTICLE_TEXTURE_SIZE, (g) => {
      drawParticleGlyph(g, spec);
    });
  }

  return registered;
}

export interface PortalSingularityRenderOptions {
  primaryColor: number;
  accentColor: number;
  isLocked: boolean;
  reducedEffects: boolean;
  isBeta?: boolean;
  beatPulse?: number;
  ringPhaseRad?: number;
}

/**
 * Draws the high-contrast architectural concentric exit portal (Section 3.5.5):
 * - Recessed Z2 circular cavity + outer slate #2F3A4D ring (2.5 px)
 * - Inner cyan #52C4D6 (or beta plum #7E4E88) ring (2 px)
 * - Solid matte focal heart #1F2733 (r = 5-6 px)
 */
export function drawPortalSingularity(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  timeMs: number,
  options: PortalSingularityRenderOptions
): void {
  const t = timeMs * 0.001;
  const { primaryColor, isLocked, reducedEffects } = options;
  const beatPulse = reducedEffects ? 0 : Math.max(-0.15, Math.min(1, options.beatPulse ?? 0));
  const isBeta = Boolean(
    options.isBeta || primaryColor === PLUM_BETA_HEX || primaryColor === 0xec4899
  );

  const outerRingColor = isLocked ? BUMPER_FACE : SLATE_DARK_HEX;
  const accentRingColor = isLocked ? BUMPER_FACE : isBeta ? PLUM_BETA_HEX : WALL_KICK_FACE;
  const pulse = reducedEffects
    ? 1
    : isLocked
      ? 0.96 + Math.sin(t * 2.2) * 0.03
      : 1 + Math.sin(t * 3.2) * 0.04;
  const outerRadius = (isLocked ? 28 : 30) * pulse;
  const innerRadius = (isLocked ? 16 : 18) * pulse;
  const coreRadius = 6 * pulse * (1 + beatPulse * 0.14);

  // Recessed Z2 circular cavity bevel
  g.fillStyle(SHADOW_TINT, isLocked ? 0.1 : 0.14);
  g.fillCircle(x + 1.5, y + 1.5, outerRadius + 5);
  g.lineStyle(1.5, 0xffffff, 0.72);
  g.strokeCircle(x + 1, y + 1, outerRadius + 4);

  // Full outer slate ring (#2F3A4D, 2.5 px) + animated slate architectural brackets
  g.lineStyle(2.5, outerRingColor, 0.98);
  g.strokeCircle(x, y, outerRadius);

  if (!reducedEffects) {
    const rotSpeed = isLocked ? 0.45 : 1.15;
    const rot =
      options.ringPhaseRad !== undefined
        ? options.ringPhaseRad * (isLocked ? 0.45 : 1)
        : t * rotSpeed;
    g.lineStyle(3.2, outerRingColor, 0.94);
    if (typeof g.arc === 'function') {
      g.beginPath();
      g.arc(x, y, outerRadius + 3.5, rot, rot + Math.PI * 0.55, false);
      g.strokePath();

      g.beginPath();
      g.arc(x, y, outerRadius + 3.5, rot + Math.PI, rot + Math.PI * 1.55, false);
      g.strokePath();
    }
  }

  // Full inner cyan ring (#52C4D6, 2 px) + animated counter-rotating highlight arc
  g.lineStyle(
    2,
    isLocked ? BUMPER_FACE : accentRingColor,
    Math.min(1, 0.92 + Math.max(0, beatPulse) * 0.08)
  );
  g.strokeCircle(x, y, innerRadius);

  if (!reducedEffects) {
    const innerRot =
      options.ringPhaseRad !== undefined
        ? -options.ringPhaseRad * (isLocked ? 0.35 : 1.4)
        : -t * (isLocked ? 0.35 : 1.6);
    g.lineStyle(2, isLocked ? BUMPER_FACE : isBeta ? 0xd896b8 : WALL_KICK_EDGE, 0.85);
    if (typeof g.arc === 'function') {
      g.beginPath();
      g.arc(x, y, innerRadius - 3.5, innerRot, innerRot + Math.PI * 1.1, false);
      g.strokePath();
    }
  }

  // Solid matte focal heart #1F2733 (r = 5-6 px)
  g.fillStyle(INK_PRIMARY_HEX, 0.96);
  g.fillCircle(x, y, coreRadius);

  if (isLocked) {
    g.lineStyle(2, BUMPER_FACE, 0.92);
    g.strokeCircle(x, y, coreRadius + 4);
    g.lineBetween(x - 10, y - 10, x + 10, y + 10);
    g.lineBetween(x + 10, y - 10, x - 10, y + 10);
  }
}
