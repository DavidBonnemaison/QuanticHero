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

function drawPortalTexture(g: Phaser.GameObjects.Graphics): void {
  const cx = PORTAL_TEXTURE_SIZE / 2;
  const cy = PORTAL_TEXTURE_SIZE / 2;

  // Engraved recessed cavity bevel (315° light)
  g.fillStyle(SHADOW_TINT, 0.12);
  g.fillCircle(cx + 1.5, cy + 1.5, 56);
  g.lineStyle(1.5, 0xffffff, 0.65);
  g.strokeCircle(cx + 1, cy + 1, 54);

  // Outer engraved slate architectural ring (#2F3A4D)
  g.lineStyle(5, SLATE_DARK_HEX, 0.94);
  if (typeof g.arc === 'function') {
    g.beginPath();
    g.arc(cx, cy, 46, 0.15, Math.PI * 0.85, false);
    g.strokePath();

    g.beginPath();
    g.arc(cx, cy, 46, Math.PI + 0.15, Math.PI * 1.85, false);
    g.strokePath();
  } else {
    g.strokeCircle(cx, cy, 46);
  }

  // Secondary inner cyan ring (#52C4D6)
  g.lineStyle(2.8, WALL_KICK_FACE, 0.94);
  g.strokeCircle(cx, cy, 35);

  // Matte dial markers on outer ring
  g.fillStyle(IVORY_CARD_HEX, 0.98);
  g.fillCircle(cx + 46, cy, 4.5);
  g.fillCircle(cx - 46, cy, 4.5);
  g.fillStyle(SLATE_DARK_HEX, 0.95);
  g.fillCircle(cx + 46, cy, 2);
  g.fillCircle(cx - 46, cy, 2);

  // Matte core (#1F2733) — zero #050814 / #000000
  g.fillStyle(INK_PRIMARY_HEX, 0.96);
  g.fillCircle(cx, cy, 25);

  // Crisp inner bevel rim & matte ivory center dot
  g.lineStyle(2, WALL_KICK_FACE, 0.9);
  g.strokeCircle(cx, cy, 25);
  g.fillStyle(IVORY_CARD_HEX, 0.92);
  g.fillCircle(cx, cy, 4.5);
}

function drawSpikeTexture(g: Phaser.GameObjects.Graphics): void {
  drawTwoFacetSpikes(g, 0, 0, SPIKE_TEXTURE_WIDTH, SPIKE_TEXTURE_HEIGHT, 'up', 2);
}

function drawParticleBadgeFrame(g: Phaser.GameObjects.Graphics, spec: ParticleVisualSpec): void {
  const cx = PARTICLE_TEXTURE_SIZE / 2;
  const cy = PARTICLE_TEXTURE_SIZE / 2;

  // Soft 315° offset drop shadow (rgba(38, 42, 54, 0.18))
  g.fillStyle(SHADOW_TINT, 0.08);
  g.fillCircle(cx + 3.5, cy + 4.5, 26);
  g.fillStyle(SHADOW_TINT, 0.18);
  g.fillCircle(cx + 2.5, cy + 3.5, 24.5);

  // Sculptural matte ivory puck (#F6F3EC)
  g.fillStyle(IVORY_CARD_HEX, 1);
  g.fillCircle(cx, cy, 24.5);

  // Subtle top-left bevel highlight
  if (typeof g.arc === 'function') {
    g.lineStyle(1.5, 0xffffff, 0.72);
    g.beginPath();
    g.arc(cx, cy, 21.5, Math.PI * 0.85, Math.PI * 1.65, false);
    g.strokePath();
  }

  // Light-calibrated colored border ring
  g.lineStyle(3.5, spec.colorInt, 1);
  g.strokeCircle(cx, cy, 24);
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

  ensureTexture(PORTAL_TEXTURE_KEY, PORTAL_TEXTURE_SIZE, PORTAL_TEXTURE_SIZE, drawPortalTexture);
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
}

/**
 * Draws the architectural concentric exit portal in Maquette Épurée grammar:
 * - Open: slate #2F3A4D outer engraved ring + cyan #52C4D6 (or beta plum #7E4E88) inner ring + matte #1F2733 core
 * - Locked: slow ochre #D9A13B rings + sealed containment X-bars
 * - Zero #050814 / #000000 black discs or additive glow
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
  const outerRadius = (isLocked ? 30 : 35) * pulse;
  const innerRadius = (isLocked ? 18 : 22) * pulse;

  // Recessed cavity bevel shadow & highlight (skipped in FX:LO)
  if (!reducedEffects) {
    g.fillStyle(SHADOW_TINT, isLocked ? 0.08 : 0.11);
    g.fillCircle(x + 1.5, y + 1.5, outerRadius + 6);
    g.lineStyle(1, 0xffffff, 0.58);
    g.strokeCircle(x + 1, y + 1, outerRadius + 4);
  }

  // Outer rotating architectural arcs
  const rotSpeed = isLocked ? 0.45 : 1.15;
  const rot = t * rotSpeed;
  g.lineStyle(isLocked ? 2.5 : 3.5, outerRingColor, isLocked ? 0.84 : 0.94);
  if (typeof g.arc === 'function') {
    g.beginPath();
    g.arc(x, y, outerRadius, rot, rot + Math.PI * 0.72, false);
    g.strokePath();

    g.beginPath();
    g.arc(x, y, outerRadius, rot + Math.PI, rot + Math.PI * 1.72, false);
    g.strokePath();
  } else {
    g.strokeCircle?.(x, y, outerRadius);
  }

  // Counter-rotating inner accent ring (skipped in FX:LO)
  if (!reducedEffects) {
    const innerRot = -t * (isLocked ? 0.35 : 1.6);
    g.lineStyle(2.2, accentRingColor, isLocked ? 0.55 : 0.92);
    if (typeof g.arc === 'function') {
      g.beginPath();
      g.arc(x, y, innerRadius + 6, innerRot, innerRot + Math.PI * 1.15, false);
      g.strokePath();
    } else {
      g.strokeCircle?.(x, y, innerRadius + 6);
    }
  }

  // Matte #1F2733 portal core
  g.fillStyle(INK_PRIMARY_HEX, 0.96);
  g.fillCircle(x, y, innerRadius * 0.78);

  if (isLocked) {
    // Ochre #D9A13B containment ring & X-bars when gates remain closed
    g.lineStyle(2, BUMPER_FACE, 0.92);
    g.strokeCircle(x, y, innerRadius * 0.82);
    g.lineBetween(x - 10, y - 10, x + 10, y + 10);
    g.lineBetween(x + 10, y - 10, x - 10, y + 10);
  } else {
    g.lineStyle(2, accentRingColor, 0.92);
    g.strokeCircle(x, y, innerRadius * 0.82);
    g.fillStyle(isBeta ? 0xd896b8 : WALL_KICK_EDGE, 0.9);
    g.fillCircle(x, y, 4.2 * pulse);
  }
}
