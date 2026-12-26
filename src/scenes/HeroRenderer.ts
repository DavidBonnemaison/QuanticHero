import type Phaser from 'phaser';
import type { CoherenceTier, HeroSkin, PlatformPhase } from '../types';
import type Hero from './Hero';
import { drawPixelArtHero, isPixelHeroSkin } from './PixelHeroSkins';
import type {
  HeroContactShadow,
  HeroMaterialBounce,
  HeroProximityEffects
} from './systems/DioramaDepthController';
import {
  createSoftShadowDiscTexture,
  easeOutCubic,
  hexToHsl,
  hslToNumber
} from './systems/MaquetteRenderer';

export const NUCLEUS_RADIUS = 17;
export const NUCLEUS_PHASE_FLIP_MS = 80;
export const NUCLEUS_DECOHERENCE_DURATION_MS = 220;

export type NucleusGhostVariant = 'best' | 'optimal' | 'rival' | 'swarm' | 'echo' | 'death_echo';

export interface HeroRenderOptions {
  skin: HeroSkin;
  reducedEffects: boolean;
  activePhase?: PlatformPhase;
  hasPhasePlatforms?: boolean;
  phaseShiftAtMs?: number;
  isPauliActive?: boolean;
  isTimeDilationActive?: boolean;
  timeDilationRemainingRatio?: number;
  coherence?: number;
  coherenceTier?: CoherenceTier;
  dioramaPx?: number;
  dioramaPy?: number;
  lightAzimuthDeg?: number;
  beatEnvelope?: number;
  ambientBreath?: number;
  isMuted?: boolean;
  tierUpPulse?: number;
  contactShadow?: HeroContactShadow | null;
  materialBounce?: HeroMaterialBounce | null;
  resolveProximity?: (hero: Hero) => HeroProximityEffects;
  portalX?: number;
  portalY?: number;
  gazeTargetX?: number;
  gazeTargetY?: number;
  isDilationFocus?: boolean;
}

export interface HeroVisualState {
  coreColor: number;
  envelopeColor: number;
  accentColor: number;
  alpha: number;
  scaleX: number;
  scaleY: number;
  leanRad: number;
  facingDir: 1 | -1;
  upsideDown: 1 | -1;
  isDiving: boolean;
  isRunning: boolean;
  isAirborne: boolean;
  speedRatio: number;
  isSuperQuanta: boolean;
  hasTunnelCharge: boolean;
  hasPauliAura: boolean;
  hasPhaseRing?: boolean;
  phaseRingColor?: number;
  phasePulseProgress?: number;
  isTimeDilationActive?: boolean;
  timeDilationRatio?: number;
  glowLayers: number;
  waveSegments: number;
  isGrounded?: boolean;
  isPhaseB?: boolean;
  isHyperCoherent?: boolean;
  coherence?: number;
  coherenceTier?: CoherenceTier;
  phaseFlipProgress?: number;
  phasePulseScale?: number;
  squashNormal?: number;
  squashTangent?: number;
  contactNormalX?: number;
  contactNormalY?: number;
  stretchDirX?: number;
  stretchDirY?: number;
  isLaunchStretch?: boolean;
  isSquinting?: boolean;
  wallSlideDir?: -1 | 0 | 1;
  gazeOffsetX?: number;
  gazeOffsetY?: number;
  ledgeTiltRad?: number;
  vx?: number;
  vy?: number;
  superScale?: number;
  nucleusBodyColor?: number;
  nucleusBodyLitColor?: number;
  nucleusBodyShadeColor?: number;
  nucleusGrooveColor?: number;
  nucleusElectronColor?: number;
  nucleusEyeColor?: number;
  ghostVariant?: NucleusGhostVariant;
  dioramaPx?: number;
  dioramaPy?: number;
  lightAzimuthDeg?: number;
  beatEnvelope?: number;
  ambientBreath?: number;
  isMuted?: boolean;
  tierUpPulse?: number;
  contactShadow?: HeroContactShadow | null;
  materialBounce?: HeroMaterialBounce | null;
  skipFarShadow?: boolean;
  nearMissActive?: boolean;
  isDilationFocus?: boolean;
  onCryo?: boolean;
  wetRatio?: number;
  isDocked?: boolean;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Pure state-to-visuals mapper for procedural hero skins (`nucleus`, `gameboy`, `neo`, `quantum`, etc.).
 * Expresses all gameplay states visually without text.
 */
export function computeHeroVisualState(
  hero: Pick<
    Hero,
    | 'isFocused'
    | 'isEntangled'
    | 'isBeta'
    | 'fusionStack'
    | 'tunnelCharges'
    | 'pauliGraceUntil'
    | 'upsideDown'
    | 'isDiving'
    | 'flipX'
    | 'scaleX'
    | 'scaleY'
    | 'body'
  > &
    Partial<
      Pick<
        Hero,
        | 'visualScaleX'
        | 'visualScaleY'
        | 'squashNormal'
        | 'squashTangent'
        | 'contactNormalX'
        | 'contactNormalY'
        | 'stretchDirX'
        | 'stretchDirY'
        | 'isLaunchStretch'
        | 'impactSquintUntilMs'
        | 'impactSquintRemainingMs'
        | 'wallSlideDir'
        | 'x'
        | 'y'
        | 'idleMs'
        | 'ledgeBalanceDir'
        | 'nearMissUntilMs'
        | 'wetUntilMs'
        | 'onCryo'
        | 'enteredPortal'
      >
    >,
  timeMs: number,
  options: Omit<HeroRenderOptions, 'skin'> & { skin?: HeroSkin }
): HeroVisualState {
  const vx = hero.body?.velocity?.x ?? 0;
  const vy = hero.body?.velocity?.y ?? 0;
  const upsideDown: 1 | -1 = hero.upsideDown === -1 ? -1 : 1;
  const facingDir: 1 | -1 = hero.flipX ? -1 : 1;
  const isSuperQuanta = (hero.fusionStack ?? 1) >= 2;
  const hasTunnelCharge = (hero.tunnelCharges ?? 0) > 0;
  const hasPauliAura = Boolean(options.isPauliActive) || (hero.pauliGraceUntil ?? 0) > timeMs;
  const isPhaseB = Boolean(options.hasPhasePlatforms && options.activePhase === 'magenta');
  const hasPhaseRing = Boolean(options.hasPhasePlatforms && options.activePhase && hero.isFocused);
  const isNucleus = options.skin === 'nucleus';
  const phaseRingColor = options.activePhase === 'magenta' ? 0x7e4e88 : 0x52c4d6;
  const phaseElapsed =
    options.phaseShiftAtMs !== undefined && options.phaseShiftAtMs > 0
      ? Math.max(0, timeMs - options.phaseShiftAtMs)
      : Number.POSITIVE_INFINITY;
  const phasePulseProgress =
    !options.reducedEffects && phaseElapsed < 280 ? 1 - phaseElapsed / 280 : 0;
  const phaseFlipProgress =
    phaseElapsed < NUCLEUS_PHASE_FLIP_MS ? clamp(phaseElapsed / NUCLEUS_PHASE_FLIP_MS, 0, 1) : 1;
  const phasePulseScale =
    !options.reducedEffects && phaseElapsed < NUCLEUS_PHASE_FLIP_MS
      ? 1 + 0.12 * (1 - easeOutCubic(phaseFlipProgress))
      : 1;

  const isTimeDilationActive = Boolean(options.isTimeDilationActive);
  const timeDilationRatio = clamp(options.timeDilationRemainingRatio ?? 1, 0, 1);
  const speedRatio = clamp(Math.abs(vx) / 280, 0, 1.35);
  const isRunning = Math.abs(vx) > 22;
  const touchingDown = Boolean(hero.body?.touching?.down || hero.body?.blocked?.down);
  const touchingUp = Boolean(hero.body?.touching?.up || hero.body?.blocked?.up);
  const isGrounded = upsideDown === 1 ? touchingDown : touchingUp;
  const isAirborne = !isGrounded && Math.abs(vy) > 18;

  const coherence = clamp(options.coherence ?? 0, 0, 1);
  const coherenceTier: CoherenceTier =
    options.coherenceTier ?? (coherence >= 0.85 ? 'HYPER' : 'x1');
  const isHyperCoherent = coherenceTier === 'HYPER' || coherence >= 0.85;

  // Canonical H4 Nucleus colors (Section 3.5.4 + 7.3 + H4.2 precedence)
  let nucleusBodyColor = 0x38465c;
  let nucleusBodyLitColor: number | undefined = 0x526582;
  let nucleusBodyShadeColor: number | undefined = 0x202938;
  let nucleusGrooveColor = 0x52c4d6;
  let nucleusElectronColor = 0xd9a13b;
  const nucleusEyeColor = 0xf6f3ec;

  if (hero.isEntangled && hero.isBeta) {
    nucleusBodyColor = 0x7e4e88;
    nucleusBodyLitColor = 0x9b65a6;
    nucleusBodyShadeColor = 0x5d3566;
    nucleusGrooveColor = 0xd896b8;
    nucleusElectronColor = 0xd9a13b;
  } else if (!hero.isFocused && !hero.isEntangled) {
    nucleusBodyColor = 0x7e8a99;
    nucleusBodyLitColor = undefined;
    nucleusBodyShadeColor = undefined;
    nucleusGrooveColor = 0x9ba7b4;
    nucleusElectronColor = 0x9ba7b4;
  } else if (isPhaseB) {
    // H4.2 canonical Phase-B saturated matte cyan (NEVER pale white)
    nucleusBodyColor = 0x43b3c6;
    nucleusBodyLitColor = 0x6ccee0;
    nucleusBodyShadeColor = 0x2e8b9e;
    nucleusGrooveColor = 0x2f3a4d;
    nucleusElectronColor = 0x2f3a4d;
  }

  // Maquette spectral palette (shared across skins)
  let coreColor = 0xe8eff2;
  let envelopeColor = 0x52c4d6;
  let accentColor = 0x2b9eb3;
  let alpha = options.skin === 'nucleus' ? 1 : 0.98;

  if (options.skin === 'nucleus') {
    coreColor = nucleusBodyColor;
    envelopeColor = nucleusGrooveColor;
    accentColor = isSuperQuanta ? 0xd9a13b : nucleusElectronColor;
    if (!hero.isFocused && !hero.isEntangled) {
      alpha = 0.8;
    }
  } else {
    if (hero.isEntangled) {
      if (hero.isBeta) {
        envelopeColor = 0x7e4e88;
        accentColor = 0xd896b8;
        coreColor = 0xf3e8f0;
      } else {
        envelopeColor = 0x52c4d6;
        accentColor = 0x89d6e3;
        coreColor = 0xe8eff2;
      }
    } else if (options.hasPhasePlatforms && options.activePhase) {
      if (options.activePhase === 'magenta') {
        envelopeColor = 0x7e4e88;
        accentColor = 0xc292c9;
        coreColor = 0xf3e8f0;
      } else {
        envelopeColor = 0x52c4d6;
        accentColor = 0x89d6e3;
        coreColor = 0xe8eff2;
      }
    }

    if (!hero.isFocused && !hero.isEntangled) {
      envelopeColor = 0x7e8a99;
      accentColor = 0x9ba7b4;
      coreColor = 0xd9d4c8;
      alpha = 0.56;
    }

    if (isSuperQuanta) {
      accentColor = 0xd9a13b;
      coreColor = 0xf6eedb;
    }
  }

  if (hasTunnelCharge) {
    alpha *=
      options.skin === 'nucleus'
        ? 0.72 + 0.18 * Math.sin(timeMs * 0.01)
        : 0.68 + 0.22 * Math.sin(timeMs * 0.01);
  }

  const heroBaseScaleX = Math.abs(hero.scaleX || 1);
  const heroBaseScaleY = Math.abs(hero.scaleY || 1);
  const superScale =
    isSuperQuanta && heroBaseScaleX < 1.1 ? 1.25 : isSuperQuanta ? heroBaseScaleX : 1;

  const squashNormal = clamp(hero.squashNormal ?? 1, 1 / 1.45, 1.45);
  const squashTangent = hero.squashTangent ?? 1 / squashNormal;

  const hasExplicitVisualScale =
    hero.visualScaleX !== undefined &&
    hero.visualScaleY !== undefined &&
    (hero.visualScaleX !== 1 || hero.visualScaleY !== 1);
  const rawScaleX = heroBaseScaleX * Math.abs(hero.visualScaleX ?? 1);
  const rawScaleY = heroBaseScaleY * Math.abs(hero.visualScaleY ?? 1);
  // Constant-volume dive elongation (1.24 / (1 / 1.24) === 1.0)
  const diveStretchY = hero.isDiving && !hasExplicitVisualScale ? 1.24 : 1;
  const diveStretchX = hero.isDiving && !hasExplicitVisualScale ? 1 / 1.24 : 1;

  const isSquinting =
    (hero.impactSquintRemainingMs ?? 0) > 0 || (hero.impactSquintUntilMs ?? 0) > timeMs;

  // Directional lean proportional to horizontal velocity (inverted when gravity is flipped)
  const wallSlideDir = hero.wallSlideDir ?? 0;
  const wallSlideTilt = wallSlideDir !== 0 ? -wallSlideDir * 0.1 * upsideDown : 0;
  const ledgeDir = hero.ledgeBalanceDir ?? 0;
  const ledgeTiltRad =
    !options.reducedEffects && ledgeDir !== 0 ? Math.sin(timeMs * 0.009) * 0.07 * ledgeDir : 0;
  const leanRad = clamp(vx / 900, -0.3, 0.3) * upsideDown + wallSlideTilt + ledgeTiltRad;

  let gazeOffsetX = 0;
  let gazeOffsetY = 0;
  if (wallSlideDir !== 0) {
    gazeOffsetX = wallSlideDir * 1.4;
  } else if (
    options.gazeTargetX !== undefined &&
    options.gazeTargetY !== undefined &&
    hero.x !== undefined &&
    hero.y !== undefined
  ) {
    const gdx = options.gazeTargetX - hero.x;
    const gdy = options.gazeTargetY - hero.y;
    const gdist = Math.hypot(gdx, gdy) || 1;
    gazeOffsetX = clamp((gdx / gdist) * 2.0, -2.0, 2.0);
    gazeOffsetY = clamp((gdy / gdist) * 1.5 * upsideDown, -1.5, 1.5);
  } else if (
    (hero.idleMs ?? 0) > 900 &&
    options.portalX !== undefined &&
    options.portalY !== undefined &&
    hero.x !== undefined &&
    hero.y !== undefined
  ) {
    const pdx = options.portalX - hero.x;
    const pdy = options.portalY - hero.y;
    const pdist = Math.hypot(pdx, pdy) || 1;
    gazeOffsetX = clamp((pdx / pdist) * 1.8, -1.8, 1.8);
    gazeOffsetY = clamp((pdy / pdist) * 1.4 * upsideDown, -1.4, 1.4);
  }

  const nearMissActive = (hero.nearMissUntilMs ?? 0) > timeMs;
  const wetRatio =
    (hero.wetUntilMs ?? 0) > timeMs ? clamp(((hero.wetUntilMs ?? 0) - timeMs) / 2400, 0, 1) : 0;

  return {
    coreColor,
    envelopeColor,
    accentColor,
    alpha,
    scaleX: rawScaleX * diveStretchX,
    scaleY: rawScaleY * diveStretchY,
    leanRad,
    facingDir,
    upsideDown,
    gazeOffsetX,
    gazeOffsetY,
    ledgeTiltRad,
    isDiving: Boolean(hero.isDiving),
    isRunning,
    isAirborne,
    speedRatio,
    isSuperQuanta,
    hasTunnelCharge,
    hasPauliAura,
    hasPhaseRing,
    phaseRingColor,
    phasePulseProgress,
    isTimeDilationActive,
    timeDilationRatio,
    glowLayers: options.reducedEffects ? 1 : 2,
    waveSegments: options.reducedEffects ? 10 : 16,
    isGrounded,
    isPhaseB,
    isHyperCoherent,
    coherence,
    coherenceTier,
    phaseFlipProgress,
    phasePulseScale,
    squashNormal: hero.isDiving && squashNormal === 1 ? 1.24 : squashNormal,
    squashTangent: hero.isDiving && squashNormal === 1 ? 1 / 1.24 : squashTangent,
    contactNormalX: hero.contactNormalX ?? 0,
    contactNormalY: hero.contactNormalY ?? (isGrounded ? -upsideDown : 0),
    stretchDirX: hero.isDiving && !hero.isLaunchStretch ? 0 : (hero.stretchDirX ?? 0),
    stretchDirY: hero.isDiving && !hero.isLaunchStretch ? upsideDown : (hero.stretchDirY ?? 0),
    isLaunchStretch: Boolean(hero.isLaunchStretch || hero.isDiving),
    isSquinting,
    wallSlideDir,
    vx,
    vy,
    superScale,
    nucleusBodyColor,
    nucleusBodyLitColor,
    nucleusBodyShadeColor,
    nucleusGrooveColor,
    nucleusElectronColor,
    nucleusEyeColor,
    dioramaPx: options.dioramaPx ?? 0,
    dioramaPy: options.dioramaPy ?? 0,
    lightAzimuthDeg: options.lightAzimuthDeg,
    beatEnvelope: options.beatEnvelope ?? 0,
    ambientBreath: options.ambientBreath ?? 0.5,
    isMuted: options.isMuted ?? false,
    tierUpPulse: options.tierUpPulse ?? 0,
    contactShadow: options.contactShadow,
    materialBounce: options.materialBounce ?? null,
    nearMissActive,
    isDilationFocus: Boolean(options.isDilationFocus || isTimeDilationActive),
    onCryo: Boolean(hero.onCryo),
    wetRatio,
    isDocked: Boolean(hero.enteredPortal)
  };
}

/**
 * Shared diegetic status rings (Phase Orbital, Tunnel, Time Dilation, Super-Quanta, Pauli).
 */
function drawPowerupAuras(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  t: number,
  state: HeroVisualState,
  reducedEffects: boolean
): void {
  const maxS = Math.max(state.scaleX, state.scaleY);

  // Spec-02 §3.3: Diegetic Phase orbital ring around active hero (pulses on shift)
  if (state.hasPhaseRing) {
    const pulse = state.phasePulseProgress ?? 0;
    const phaseColor = state.phaseRingColor ?? 0x52c4d6;
    const ringR = (24 + pulse * 8) * maxS;
    const strokeW = reducedEffects ? 1.8 : 2.2 + pulse * 1.8;
    const ringAlpha = reducedEffects ? 0.72 : 0.82 + pulse * 0.18;
    g.lineStyle(strokeW, phaseColor, ringAlpha);
    g.strokeCircle(x, y, ringR);
    if (!reducedEffects) {
      const orbAngle = t * 3.6;
      g.fillStyle(phaseColor, 0.96);
      g.fillCircle(x + Math.cos(orbAngle) * ringR, y + Math.sin(orbAngle) * ringR, 2.8);
    }
  }

  // Spec-02 §3.3: Diegetic Time Dilation glowing circular arc around hero
  if (state.isTimeDilationActive) {
    const dilR = 32 * maxS;
    const startAngle = -Math.PI / 2;
    const sweep = Math.max(0.2, state.timeDilationRatio ?? 1) * Math.PI * 2;
    g.lineStyle(reducedEffects ? 2 : 2.8, 0x5d5499, reducedEffects ? 0.75 : 0.94);
    if (typeof g.arc === 'function') {
      g.beginPath();
      g.arc(x, y, dilR, startAngle, startAngle + sweep, false);
      g.strokePath();
    } else {
      g.strokeCircle(x, y, dilR);
    }
  }

  // Super-Quanta golden orbital ring (fusionStack >= 2)
  if (state.isSuperQuanta) {
    const ringR = 26 * maxS;
    g.lineStyle(2.8, 0xd9a13b, 0.96);
    g.strokeCircle(x, y, ringR);
    if (!reducedEffects) {
      const orbAngle = t * 4.5;
      g.fillStyle(0xe8c980, 0.98);
      g.fillCircle(x + Math.cos(orbAngle) * ringR, y + Math.sin(orbAngle) * ringR, 3.2);
      g.fillCircle(x - Math.cos(orbAngle) * ringR, y - Math.sin(orbAngle) * ringR, 3.2);
    }
  }

  // Tunneling charge halo (tunnelCharges > 0)
  if (state.hasTunnelCharge) {
    const haloR = 29 * maxS;
    const rot = t * 3.2;
    g.lineStyle(2.2, 0xd9a13b, 0.88);
    if (typeof g.arc === 'function') {
      g.beginPath();
      g.arc(x, y, haloR, rot, rot + Math.PI * 0.65, false);
      g.strokePath();
      g.beginPath();
      g.arc(x, y, haloR, rot + Math.PI, rot + Math.PI * 1.65, false);
      g.strokePath();
    } else {
      g.strokeCircle(x, y, haloR);
    }
  }

  // Pauli repulsion aura
  if (state.hasPauliAura) {
    const pauliR = (reducedEffects ? 27 : 31) * maxS;
    g.lineStyle(2.4, 0xc94b32, 0.88);
    g.strokeCircle(x, y, pauliR);
  }
}

/**
 * Draws a closed neo-brutalist polygon with thick crisp dark outline.
 */
function drawBrutalistPoly(
  g: Phaser.GameObjects.Graphics,
  points: Array<{ wx: number; wy: number }>,
  fillColor: number,
  fillAlpha: number,
  strokeColor: number,
  strokeAlpha: number,
  strokeWidth: number
): void {
  if (points.length < 3) return;
  g.fillStyle(fillColor, fillAlpha);
  g.lineStyle(strokeWidth, strokeColor, strokeAlpha);
  g.beginPath();
  g.moveTo(points[0].wx, points[0].wy);
  for (let i = 1; i < points.length; i++) {
    g.lineTo(points[i].wx, points[i].wy);
  }
  g.closePath?.();
  g.fillPath?.();
  g.strokePath();
}

// 14x16 crisp GameBoy DMG pixel-art sprite frames:
// '.' = transparent, 'O' = dark pixel outline, 'D' = shadow shade, 'M' = mid body, 'L' = bright highlight, 'A' = phase/neon accent, 'E' = eye
const GB_SPRITE_IDLE = [
  '.....OOOO.....',
  '....OAAAOO....',
  '...OLLLLLLO...',
  '..OLLLOOLLLO..',
  '..OLLOOELLLO..',
  '..OLMOOMELMO..',
  '..OMMMMMMMMO..',
  '...OOOOOOOO...',
  '..OOMMAAMMOO..',
  '.OMOMMMMMMOMO.',
  '.ODOMDDDDMODO.',
  '..OOMMMMMMOO..',
  '...OODDDDOO...',
  '...OOM..MOO...',
  '...OOD..DOO...',
  '...OOO..OOO...'
];

const GB_SPRITE_RUN_A = [
  '.....OOOO.....',
  '....OAAAOO....',
  '...OLLLLLLO...',
  '..OLLLOOLLLO..',
  '..OLLOOELLLO..',
  '..OLMOOMELMO..',
  '..OMMMMMMMMO..',
  '...OOOOOOOO...',
  '..OOMMAAMMOO..',
  '.OMOMMMMMMOMO.',
  '..OOMDDDDMODO.',
  '...OMMMMMMOO..',
  '..OODDDDOO....',
  '.OOM....MOO...',
  '.OOO....OOO...',
  '..............'
];

const GB_SPRITE_RUN_B = [
  '..............',
  '.....OOOO.....',
  '....OAAAOO....',
  '...OLLLLLLO...',
  '..OLLLOOLLLO..',
  '..OLLOOELLLO..',
  '..OLMOOMELMO..',
  '..OMMMMMMMMO..',
  '...OOOOOOOO...',
  '..OOMMAAMMOO..',
  '.ODOMMMMMMOMO.',
  '..OOMDDDDMOO..',
  '...OODDDDOO...',
  '....OOMMOO....',
  '...OOD..DOO...',
  '...OOO..OOO...'
];

const GB_SPRITE_JUMP = [
  '.....OOOO.....',
  '....OAAAOO....',
  '...OLLLLLLO...',
  '..OLLLOOLLLO..',
  '..OLLOOELLLO..',
  '.OOLMOOMELMOO.',
  '.OMOMMMMMMOMO.',
  '..OOOOOOOOOO..',
  '...OMMAAMMO...',
  '...OMMMMMMO...',
  '...OMDDDDMO...',
  '..OODDDDOO....',
  '..OOM..OOM....',
  '..OOO..OOO....',
  '..............',
  '..............'
];

/**
 * Skin 1: GameBoy DMG / Pocket pixel-art hero (`gameboy`).
 * Crisp integer pixel blocks with classic 4-shade GameBoy LCD charm + active quantum state accents.
 */
export function drawGameboyHeroShape(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  timeMs: number,
  state: HeroVisualState,
  reducedEffects: boolean,
  isGhost = false
): void {
  const t = timeMs * 0.001;
  const a = state.alpha;
  const dir = state.facingDir;
  const pxW = 2.6 * state.scaleX;
  const pxH = 2.6 * state.scaleY;

  const sprite =
    state.isAirborne || state.isDiving
      ? GB_SPRITE_JUMP
      : state.isRunning
        ? Math.floor(timeMs / 110) % 2 === 0
          ? GB_SPRITE_RUN_A
          : GB_SPRITE_RUN_B
        : GB_SPRITE_IDLE;

  const rows = sprite.length;
  const cols = sprite[0].length;
  const originX = x - (cols * pxW) / 2;
  const originY = y - (rows * pxH) / 2;

  // Classic GameBoy DMG 4-shade LCD palette (tinted for ghosts)
  const palette: Record<string, number> = isGhost
    ? {
        O: state.envelopeColor,
        D: state.envelopeColor,
        M: state.accentColor,
        L: 0xf8fafc,
        A: state.coreColor,
        E: 0x1f2733
      }
    : {
        O: 0x0f380f, // DMG darkest green-black outline
        D: 0x306230, // DMG dark shade
        M: 0x8bac0f, // DMG mid green
        L: 0x9bbc0f, // DMG bright LCD green
        A: state.envelopeColor, // Dynamic phase / quantum accent band & antenna
        E: 0x0f380f // Crisp pixel eye
      };

  // Subtle LCD glow halo behind character in FX:HI
  if (!isGhost && !reducedEffects) {
    g.fillStyle(state.envelopeColor, 0.14 * a);
    g.fillCircle(x, y, 24 * Math.max(state.scaleX, state.scaleY));
  }

  for (let r = 0; r < rows; r++) {
    const rowStr = sprite[r];
    const drawRow = state.upsideDown === -1 ? rows - 1 - r : r;
    for (let c = 0; c < cols; c++) {
      const ch = rowStr[c];
      if (ch === '.') continue;
      const drawCol = dir === -1 ? cols - 1 - c : c;
      const color = palette[ch];
      if (color === undefined) continue;
      const cellAlpha = isGhost ? (ch === 'O' ? 0.72 * a : 0.48 * a) : a;
      g.fillStyle(color, cellAlpha);
      if (typeof g.fillRect === 'function') {
        g.fillRect(originX + drawCol * pxW, originY + drawRow * pxH, pxW + 0.35, pxH + 0.35);
      } else {
        g.fillCircle(originX + (drawCol + 0.5) * pxW, originY + (drawRow + 0.5) * pxH, pxW * 0.6);
      }
    }
  }

  // Dive pixel chevron beneath feet
  if (state.isDiving && !isGhost) {
    const tipY = y + 26 * state.scaleY * state.upsideDown;
    const baseY = y + 18 * state.scaleY * state.upsideDown;
    g.fillStyle(state.accentColor, 0.9 * a);
    g.fillTriangle?.(x - 8 * state.scaleX, baseY, x, tipY, x + 8 * state.scaleX, baseY);
  }

  if (!isGhost) {
    drawPowerupAuras(g, x, y, t, state, reducedEffects);
  }
}

/**
 * Skin 2: Anthropomorphic Neo-Brutalist humanoid (`neo`).
 */
export function drawNeoHeroShape(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  timeMs: number,
  state: HeroVisualState,
  reducedEffects: boolean,
  isGhost = false
): void {
  const t = timeMs * 0.001;
  const sx = state.scaleX;
  const sy = state.scaleY;
  const dir = state.facingDir;
  const cosL = Math.cos(state.leanRad);
  const sinL = Math.sin(state.leanRad);
  const a = state.alpha;

  const stridePhase = t * (state.isRunning ? 15 : 4.2);
  const bobY = state.isAirborne
    ? 0
    : state.isRunning
      ? -Math.abs(Math.sin(stridePhase)) * 2.2
      : Math.sin(t * 4.2) * 1.1;

  const toWorld = (lx: number, ly: number): { wx: number; wy: number } => {
    const px = lx * sx;
    const py = (ly + bobY) * sy * state.upsideDown;
    return {
      wx: x + px * cosL - py * sinL,
      wy: y + px * sinL + py * cosL
    };
  };

  const rectPts = (cx: number, cy: number, w: number, h: number) => {
    const hw = w / 2;
    const hh = h / 2;
    return [
      toWorld(cx - hw, cy - hh),
      toWorld(cx + hw, cy - hh),
      toWorld(cx + hw, cy + hh),
      toWorld(cx - hw, cy + hh)
    ];
  };

  const outlineColor = isGhost ? state.envelopeColor : 0x1f2733;
  const outlineWidth = isGhost ? 1.8 : 2.6;
  const bodyDark = isGhost ? state.envelopeColor : 0x0f172a;
  const bodyFillAlpha = isGhost ? 0.38 * a : 0.96 * a;

  if (!isGhost) {
    for (let layer = state.glowLayers; layer >= 1; layer--) {
      const radius = (layer === 1 ? 22 : 28) * Math.max(sx, sy);
      const glowAlpha = (layer === 1 ? 0.16 : 0.08) * a;
      g.fillStyle(state.envelopeColor, glowAlpha);
      g.fillCircle(x, y, radius);
    }
  }

  // Trailing energy scarf
  const scarfWave = Math.sin(t * 11) * (state.isRunning || state.isAirborne ? 3.2 : 1.2);
  const scarfLen = 10 + state.speedRatio * 7;
  const scarfPts = [
    toWorld(-dir * 5, -2),
    toWorld(-dir * (5 + scarfLen), -3 + scarfWave),
    toWorld(-dir * (3 + scarfLen * 0.85), 5 + scarfWave * 0.8),
    toWorld(-dir * 4, 5)
  ];
  drawBrutalistPoly(g, scarfPts, state.accentColor, (isGhost ? 0.45 : 0.9) * a, outlineColor, a, 2);

  // Articulated legs & chunky boots
  const legSwing = state.isDiving
    ? 0
    : state.isAirborne
      ? 4.2
      : state.isRunning
        ? Math.sin(stridePhase) * 6.5
        : 0;
  const backLegLift = state.isAirborne
    ? -3
    : state.isRunning
      ? Math.max(0, -Math.cos(stridePhase)) * 3.2
      : 0;
  const frontLegLift = state.isAirborne
    ? -1.5
    : state.isRunning
      ? Math.max(0, Math.cos(stridePhase)) * 3.2
      : 0;

  drawBrutalistPoly(
    g,
    rectPts(-dir * 4 - legSwing, 17 - backLegLift, 7, 10),
    isGhost ? state.envelopeColor : 0x1e293b,
    bodyFillAlpha,
    outlineColor,
    a,
    outlineWidth
  );
  drawBrutalistPoly(
    g,
    rectPts(dir * 4 + legSwing, 17 - frontLegLift, 7.5, 10),
    state.envelopeColor,
    (isGhost ? 0.52 : 0.96) * a,
    outlineColor,
    a,
    outlineWidth
  );

  // Torso + hard shadow + chest reactor
  if (!isGhost) {
    const shadowPts = rectPts(2.5, 5.5, 17, 15);
    g.fillStyle(0x020617, 0.55 * a);
    g.beginPath();
    g.moveTo(shadowPts[0].wx, shadowPts[0].wy);
    for (let i = 1; i < shadowPts.length; i++) g.lineTo(shadowPts[i].wx, shadowPts[i].wy);
    g.closePath?.();
    g.fillPath?.();
  }
  drawBrutalistPoly(
    g,
    rectPts(0, 4, 17, 15),
    bodyDark,
    bodyFillAlpha,
    outlineColor,
    a,
    outlineWidth
  );
  const corePulse = 1 + 0.08 * Math.sin(t * 6.5);
  drawBrutalistPoly(
    g,
    rectPts(dir * 2, 4, 7 * corePulse, 6 * corePulse),
    state.coreColor,
    (isGhost ? 0.7 : 0.98) * a,
    state.envelopeColor,
    a,
    1.6
  );

  // Front arm
  const armSwing = -legSwing * 0.65;
  drawBrutalistPoly(
    g,
    rectPts(dir * 7 + armSwing * 0.5, 5 + (state.isAirborne ? -3 : 0), 5.5, 9),
    state.envelopeColor,
    (isGhost ? 0.45 : 0.94) * a,
    outlineColor,
    a,
    2.2
  );

  // Helmet + visor + glowing eyes + antenna
  const headPts = [
    toWorld(-10, -17),
    toWorld(10, -17),
    toWorld(12, -13),
    toWorld(12, -3),
    toWorld(9, -1),
    toWorld(-9, -1),
    toWorld(-12, -3),
    toWorld(-12, -13)
  ];
  drawBrutalistPoly(
    g,
    headPts,
    state.envelopeColor,
    (isGhost ? 0.5 : 0.98) * a,
    outlineColor,
    a,
    outlineWidth
  );
  drawBrutalistPoly(
    g,
    rectPts(dir * 2.5, -9.5, 14, state.isDiving ? 5 : 7),
    0x1f2733,
    (isGhost ? 0.65 : 0.95) * a,
    state.accentColor,
    0.75 * a,
    1.4
  );
  const eyeLeft = toWorld(dir * 0.5, -9.5);
  const eyeRight = toWorld(dir * 6.2, -9.5);
  g.fillStyle(state.coreColor, 0.98 * a);
  g.fillCircle(eyeLeft.wx, eyeLeft.wy, 1.9);
  g.fillCircle(eyeRight.wx, eyeRight.wy, 1.9);

  const crestBase = toWorld(-dir * 1, -17);
  const crestTip = toWorld(-dir * 3, -23);
  g.lineStyle(2.4, state.accentColor, 0.95 * a);
  g.beginPath();
  g.moveTo(crestBase.wx, crestBase.wy);
  g.lineTo(crestTip.wx, crestTip.wy);
  g.strokePath();
  g.fillStyle(state.coreColor, 0.98 * a);
  g.fillCircle(crestTip.wx, crestTip.wy, 2.4);

  if (state.isDiving) {
    const tip = toWorld(0, 29);
    const leftWing = toWorld(-9, 17);
    const rightWing = toWorld(9, 17);
    g.fillStyle(state.accentColor, 0.9 * a);
    g.fillTriangle?.(leftWing.wx, leftWing.wy, tip.wx, tip.wy, rightWing.wx, rightWing.wy);
  }

  if (!isGhost) {
    drawPowerupAuras(g, x, y, t, state, reducedEffects);
  }
}

/**
 * Skin 3: Luminous Quantum Orb / Wave Envelope (`quantum`).
 */
export function drawQuantumHeroShape(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  timeMs: number,
  state: HeroVisualState,
  reducedEffects: boolean,
  isGhost = false
): void {
  const t = timeMs * 0.001;
  const baseRx = 16 * state.scaleX;
  const baseRy = 18 * state.scaleY;
  const cosL = Math.cos(state.leanRad);
  const sinL = Math.sin(state.leanRad);

  const toWorld = (lx: number, ly: number): { wx: number; wy: number } => {
    const fy = ly * state.upsideDown;
    return {
      wx: x + lx * cosL - fy * sinL,
      wy: y + lx * sinL + fy * cosL
    };
  };

  if (!isGhost) {
    for (let layer = state.glowLayers; layer >= 1; layer--) {
      const radius = Math.max(baseRx, baseRy) + layer * 6;
      const glowAlpha = (layer === 1 ? 0.2 : 0.1) * state.alpha;
      g.fillStyle(state.envelopeColor, glowAlpha);
      g.fillCircle(x, y, radius);
    }
  }

  g.fillStyle(state.envelopeColor, 0.34 * state.alpha);
  g.lineStyle(2.4, state.envelopeColor, 0.96 * state.alpha);
  g.beginPath();
  for (let i = 0; i <= state.waveSegments; i++) {
    const theta = (i / state.waveSegments) * Math.PI * 2;
    const harmonic = 1 + 0.09 * Math.sin(theta * 3 + t * 7.5);
    const lx = Math.cos(theta) * baseRx * harmonic;
    const ly = Math.sin(theta) * baseRy * harmonic;
    const { wx, wy } = toWorld(lx, ly);
    if (i === 0) g.moveTo(wx, wy);
    else g.lineTo(wx, wy);
  }
  g.closePath?.();
  g.fillPath?.();
  g.strokePath();

  if (state.isDiving) {
    const tip = toWorld(0, baseRy + 10);
    const leftWing = toWorld(-7 * state.scaleX, baseRy - 3);
    const rightWing = toWorld(7 * state.scaleX, baseRy - 3);
    g.fillStyle(state.accentColor, 0.9 * state.alpha);
    g.fillTriangle?.(leftWing.wx, leftWing.wy, tip.wx, tip.wy, rightWing.wx, rightWing.wy);
  }

  const corePulse = 1 + 0.08 * Math.sin(t * 6);
  const coreRadius = 8.5 * Math.min(state.scaleX, state.scaleY) * corePulse;
  g.fillStyle(state.coreColor, 0.95 * state.alpha);
  g.fillCircle(x, y, coreRadius);

  const eyePos = toWorld(state.facingDir * 5.5 * state.scaleX, -4 * state.scaleY);
  g.fillStyle(0x1f2733, 0.9 * state.alpha);
  g.fillCircle(eyePos.wx, eyePos.wy, 3.2);
  g.fillStyle(0xffffff, 0.98 * state.alpha);
  g.fillCircle(eyePos.wx + state.facingDir * 0.8, eyePos.wy - 0.6 * state.upsideDown, 1.4);

  const crestL = toWorld(-5 * state.scaleX, -baseRy + 2);
  const crestTip = toWorld(0, -baseRy - 4);
  const crestR = toWorld(5 * state.scaleX, -baseRy + 2);
  g.lineStyle(1.8, state.accentColor, 0.9 * state.alpha);
  g.beginPath();
  g.moveTo(crestL.wx, crestL.wy);
  g.lineTo(crestTip.wx, crestTip.wy);
  g.lineTo(crestR.wx, crestR.wy);
  g.strokePath();

  if (!isGhost) {
    drawPowerupAuras(g, x, y, t, state, reducedEffects);
  }
}

const LIGHT_315_X = -0.65;
const LIGHT_315_Y = -0.76;

interface NucleusOrbitTracker {
  angle: number;
  tilt: number;
  lastTimeMs: number;
}

const nucleusOrbitCache = new WeakMap<object, NucleusOrbitTracker>();

interface NucleusFacetDef {
  pts: ReadonlyArray<readonly [number, number]>;
  nx: number;
  ny: number;
}

function mixHexColors(c1: number, c2: number, t: number): number {
  const k = clamp(t, 0, 1);
  const r1 = (c1 >> 16) & 0xff;
  const g1 = (c1 >> 8) & 0xff;
  const b1 = c1 & 0xff;
  const r2 = (c2 >> 16) & 0xff;
  const g2 = (c2 >> 8) & 0xff;
  const b2 = c2 & 0xff;
  const r = Math.round(r1 + (r2 - r1) * k);
  const g = Math.round(g1 + (g2 - g1) * k);
  const b = Math.round(b1 + (b2 - b1) * k);
  return (r << 16) | (g << 8) | b;
}

function shadeNucleusFacetColor(
  baseHex: number,
  dot: number,
  litHex?: number,
  shadeHex?: number
): number {
  if (dot >= 0 && litHex !== undefined) {
    return mixHexColors(baseHex, litHex, clamp(dot, 0, 1));
  }
  if (dot < 0 && shadeHex !== undefined) {
    return mixHexColors(baseHex, shadeHex, clamp(-dot, 0, 1));
  }
  const hsl = hexToHsl(baseHex);
  const deltaL = dot >= 0 ? dot * 12 : dot * 10;
  return hslToNumber(
    hsl.h,
    clamp(hsl.s + (dot < 0 ? 4 : -3), 0, 100),
    clamp(hsl.l + deltaL, 16, 94)
  );
}

function drawValenceElectron(
  g: Phaser.GameObjects.Graphics,
  px: number,
  py: number,
  radius: number,
  mainColor: number,
  isPhaseB: boolean,
  alpha: number
): void {
  // Micro cast shadow onto nucleus / air
  g.fillStyle(0x262a36, 0.24 * alpha);
  g.fillCircle(px + 1.2, py + 1.6, radius * 0.92);
  // Shaded bottom-right limb (#9E6E18 ochre shade or #1F2733 ink in Phase-B)
  g.fillStyle(isPhaseB ? 0x1f2733 : 0x9e6e18, alpha);
  g.fillCircle(px, py, radius);
  // Core body shifted toward 315° light
  g.fillStyle(mainColor, alpha);
  g.fillCircle(px - 0.35, py - 0.35, radius * 0.88);
  // Specular top-left highlight (#F2CF82)
  g.fillStyle(isPhaseB ? 0x8fa4b2 : 0xf2cf82, 0.92 * alpha);
  g.fillCircle(px - 1.15, py - 1.15, Math.max(1.2, radius * 0.36));
}

function drawClosedPolygon(
  g: Phaser.GameObjects.Graphics,
  pts: ReadonlyArray<{ x: number; y: number }>,
  fillColor: number,
  fillAlpha: number,
  strokeColor?: number,
  strokeAlpha = 0,
  strokeWidth = 1
): void {
  if (pts.length < 3) return;
  g.fillStyle(fillColor, fillAlpha);
  if (strokeColor !== undefined && strokeAlpha > 0) {
    g.lineStyle(strokeWidth, strokeColor, strokeAlpha);
  } else {
    g.lineStyle(0, 0x000000, 0);
  }
  g.beginPath();
  g.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    g.lineTo(pts[i].x, pts[i].y);
  }
  g.closePath();
  g.fillPath();
  if (strokeColor !== undefined && strokeAlpha > 0) {
    g.strokePath();
  }
}

function drawPolygonEllipse(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tiltRad: number,
  fillColor: number,
  fillAlpha: number,
  segments = 12
): void {
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const lx = Math.cos(a) * rx;
    const ly = Math.sin(a) * ry;
    pts.push({
      x: cx + lx * cosT - ly * sinT,
      y: cy + lx * sinT + ly * cosT
    });
  }
  drawClosedPolygon(g, pts, fillColor, fillAlpha);
}

function drawEllipticalOrbitArc(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tiltRad: number,
  startAngle: number,
  endAngle: number,
  lineWidth: number,
  color: number,
  alpha: number,
  steps = 12
): void {
  const cosT = Math.cos(tiltRad);
  const sinT = Math.sin(tiltRad);
  g.lineStyle(lineWidth, color, alpha);
  g.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = startAngle + ((endAngle - startAngle) * i) / steps;
    const lx = Math.cos(a) * rx;
    const ly = Math.sin(a) * ry;
    const wx = cx + lx * cosT - ly * sinT;
    const wy = cy + lx * sinT + ly * cosT;
    if (i === 0) {
      g.moveTo(wx, wy);
    } else {
      g.lineTo(wx, wy);
    }
  }
  g.strokePath();
}

const NUCLEUS_FACETS_SCRATCH: NucleusFacetDef[] = [
  {
    pts: [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0]
    ],
    nx: -0.85,
    ny: -0.52
  },
  {
    pts: [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0]
    ],
    nx: -0.32,
    ny: -0.95
  },
  {
    pts: [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0]
    ],
    nx: 0.35,
    ny: -0.94
  },
  {
    pts: [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0]
    ],
    nx: 0.86,
    ny: -0.51
  },
  {
    pts: [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0]
    ],
    nx: -0.86,
    ny: 0.51
  },
  {
    pts: [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0]
    ],
    nx: -0.35,
    ny: 0.94
  },
  {
    pts: [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0]
    ],
    nx: 0.32,
    ny: 0.95
  },
  {
    pts: [
      [0, 0],
      [0, 0],
      [0, 0],
      [0, 0]
    ],
    nx: 0.85,
    ny: 0.52
  }
];

function setFacetQuad(
  facet: NucleusFacetDef,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number
): void {
  const pts = facet.pts as [[number, number], [number, number], [number, number], [number, number]];
  pts[0][0] = x0;
  pts[0][1] = y0;
  pts[1][0] = x1;
  pts[1][1] = y1;
  pts[2][0] = x2;
  pts[2][1] = y2;
  pts[3][0] = x3;
  pts[3][1] = y3;
}

function buildNucleusFacets(yawOffset: number, grooveTilt: number): NucleusFacetDef[] {
  const grooveTopL = -0.11 - grooveTilt;
  const grooveTopM = -0.11;
  const grooveTopR = -0.11 + grooveTilt;
  const grooveBotL = 0.11 - grooveTilt;
  const grooveBotM = 0.11;
  const grooveBotR = 0.11 + grooveTilt;
  const yShift = clamp(yawOffset, -0.18, 0.18);
  const yShift08 = yShift * 0.8;
  const yShift05 = yShift * 0.5;
  const yShift045 = yShift * 0.45;
  const tilt035 = grooveTilt * 0.35;

  // 4 Upper dome facets
  setFacetQuad(
    NUCLEUS_FACETS_SCRATCH[0],
    -0.99,
    grooveTopL,
    -0.84,
    -0.58,
    -0.4 + yShift08,
    -0.84,
    -0.48 + yShift,
    grooveTopL + tilt035
  );
  setFacetQuad(
    NUCLEUS_FACETS_SCRATCH[1],
    -0.48 + yShift,
    grooveTopL + tilt035,
    -0.4 + yShift08,
    -0.84,
    yShift05,
    -1.0,
    yShift045,
    grooveTopM
  );
  setFacetQuad(
    NUCLEUS_FACETS_SCRATCH[2],
    yShift045,
    grooveTopM,
    yShift05,
    -1.0,
    0.4 + yShift08,
    -0.84,
    0.48 + yShift,
    grooveTopR - tilt035
  );
  setFacetQuad(
    NUCLEUS_FACETS_SCRATCH[3],
    0.48 + yShift,
    grooveTopR - tilt035,
    0.4 + yShift08,
    -0.84,
    0.84,
    -0.58,
    0.99,
    grooveTopR
  );
  // 4 Lower hemisphere facets
  setFacetQuad(
    NUCLEUS_FACETS_SCRATCH[4],
    -0.99,
    grooveBotL,
    -0.48 + yShift,
    grooveBotL + tilt035,
    -0.38 + yShift08,
    0.84,
    -0.83,
    0.58
  );
  setFacetQuad(
    NUCLEUS_FACETS_SCRATCH[5],
    -0.48 + yShift,
    grooveBotL + tilt035,
    yShift045,
    grooveBotM,
    yShift05,
    1.0,
    -0.38 + yShift08,
    0.84
  );
  setFacetQuad(
    NUCLEUS_FACETS_SCRATCH[6],
    yShift045,
    grooveBotM,
    0.48 + yShift,
    grooveBotR - tilt035,
    0.38 + yShift08,
    0.84,
    yShift05,
    1.0
  );
  setFacetQuad(
    NUCLEUS_FACETS_SCRATCH[7],
    0.48 + yShift,
    grooveBotR - tilt035,
    0.99,
    grooveBotR,
    0.83,
    0.58,
    0.38 + yShift08,
    0.84
  );
  return NUCLEUS_FACETS_SCRATCH;
}

function drawNucleusDiegeticAuras(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  cy: number,
  radius: number,
  timeSec: number,
  state: HeroVisualState,
  reducedEffects: boolean
): void {
  if (state.hasPhaseRing && (state.phasePulseProgress ?? 0) > 0) {
    const pulse = state.phasePulseProgress ?? 0;
    const phaseColor = state.isPhaseB ? 0x43b3c6 : 0x52c4d6;
    const ringR = radius * 1.46 + (1 - pulse) * 8;
    g.lineStyle(reducedEffects ? 1.5 : 1.8 + pulse * 1.2, phaseColor, pulse * 0.65 * state.alpha);
    g.strokeCircle(cx, cy, ringR);
  }

  if (state.isTimeDilationActive) {
    const dilR = radius * 1.75;
    const startAngle = -Math.PI / 2;
    const sweep = Math.max(0.2, state.timeDilationRatio ?? 1) * Math.PI * 2;
    g.lineStyle(reducedEffects ? 1.8 : 2.4, 0x52c4d6, 0.88 * state.alpha);
    if (typeof g.arc === 'function') {
      g.beginPath();
      g.arc(cx, cy, dilR, startAngle, startAngle + sweep, false);
      g.strokePath();
    } else {
      g.strokeCircle(cx, cy, dilR);
    }
  }

  if (state.hasTunnelCharge) {
    const haloR = radius * 1.62;
    const rot = timeSec * 2.8;
    g.lineStyle(2, 0xc28b22, 0.85 * state.alpha);
    if (typeof g.arc === 'function') {
      g.beginPath();
      g.arc(cx, cy, haloR, rot, rot + Math.PI * 0.6, false);
      g.strokePath();
      g.beginPath();
      g.arc(cx, cy, haloR, rot + Math.PI, rot + Math.PI * 1.6, false);
      g.strokePath();
    } else {
      g.strokeCircle(cx, cy, haloR);
    }
  }

  if (state.hasPauliAura) {
    const pauliR = radius * 1.68;
    g.lineStyle(2, 0xb86b28, 0.82 * state.alpha);
    g.strokeCircle(cx, cy, pauliR);
  }

  const tierUpPulse = state.tierUpPulse ?? 0;
  if (!reducedEffects && tierUpPulse > 0.01) {
    const ringColor = state.coherenceTier === 'HYPER' ? 0xd9a13b : 0x52c4d6;
    const ringR = radius * (1.2 + (1 - tierUpPulse) * 0.55);
    g.lineStyle(2, ringColor, Math.min(1, tierUpPulse * 0.65) * state.alpha);
    g.strokeCircle(cx, cy, ringR);
  }
}

/**
 * Draws the matte frosted H4 silhouette used by `GhostHero` and `EchoHero` (`V1.7` Time Loop).
 */
export function drawNucleusGhostShell(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  timeMs: number,
  variant: NucleusGhostVariant,
  alpha: number,
  options: {
    upsideDown?: 1 | -1;
    facingDir?: 1 | -1;
    leanRad?: number;
    superScale?: number;
    reducedEffects?: boolean;
  } = {}
): void {
  const ghostState: HeroVisualState = {
    coreColor: 0x2f3a4d,
    envelopeColor: variant === 'optimal' || variant === 'rival' ? 0xd9a13b : 0x52c4d6,
    accentColor: 0x8fa4b2,
    alpha,
    scaleX: 1,
    scaleY: 1,
    leanRad: options.leanRad ?? 0,
    facingDir: options.facingDir ?? 1,
    upsideDown: options.upsideDown ?? 1,
    isDiving: false,
    isRunning: false,
    isAirborne: false,
    speedRatio: 0,
    isSuperQuanta: (options.superScale ?? 1) > 1.1,
    hasTunnelCharge: false,
    hasPauliAura: false,
    glowLayers: 0,
    waveSegments: 10,
    superScale: options.superScale ?? 1,
    ghostVariant: variant
  };
  drawNucleusHeroShape(g, x, y, timeMs, ghostState, Boolean(options.reducedEffects), true);
}

/**
 * Procedural H4 « Noyau Incarné » renderer (Maquette Épurée v2.1, Section 7 & H4.2).
 * Uses only canonical `fillStyle`, `lineStyle`, `moveTo`, `lineTo`, `fillPath`, `strokePath`, `fillCircle`, `strokeCircle`.
 */
export function drawNucleusHeroShape(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  timeMs: number,
  state: HeroVisualState,
  reducedEffects: boolean,
  isGhost = false,
  heroRef?: object
): void {
  const superScale = state.superScale ?? (state.isSuperQuanta ? 1.25 : 1);
  const phasePulseScale = state.phasePulseScale ?? 1;
  const R = NUCLEUS_RADIUS * superScale * phasePulseScale;
  const hitboxHalfW = 16 * superScale;
  const hitboxHalfH = 20 * superScale;
  const upsideDown: 1 | -1 = state.upsideDown === -1 ? -1 : 1;

  // Constant-volume deformation state (strictly scaleAxis * scalePerp === 1.0)
  let rawSquashN = clamp(state.squashNormal ?? 1, 1 / 1.45, 1.45);
  let rawSquashT = 1 / rawSquashN;
  const nx = state.contactNormalX ?? 0;
  let ny = state.contactNormalY ?? 0;
  const sxDir = state.stretchDirX ?? 0;
  const syDir = state.stretchDirY ?? 0;

  // Grounded idle beat/autonomous breathing (scaleY 1.0 -> 1.035 on beat, 2.4s muted cycle)
  if (
    !isGhost &&
    !reducedEffects &&
    state.isGrounded &&
    !state.isRunning &&
    !state.isAirborne &&
    Math.abs(rawSquashN - 1) < 0.02
  ) {
    const breathAmp = state.isMuted
      ? (0.5 + 0.5 * Math.sin((Math.PI * 2 * timeMs) / 2400)) * 0.025
      : (state.beatEnvelope ?? 0) * 0.035;
    if (breathAmp > 0.001) {
      rawSquashN = 1 + breathAmp;
      rawSquashT = 1 / rawSquashN;
      if (nx === 0 && ny === 0) {
        ny = -upsideDown;
      }
    }
  }

  let axisX = 0;
  let axisY = 1;
  let axisScale = 1;
  let perpScale = 1;

  if (nx !== 0 || ny !== 0) {
    const len = Math.hypot(nx, ny) || 1;
    axisX = nx / len;
    axisY = ny / len;
    axisScale = rawSquashN;
    perpScale = rawSquashT;
  } else if (state.isLaunchStretch && (sxDir !== 0 || syDir !== 0)) {
    const len = Math.hypot(sxDir, syDir) || 1;
    axisX = sxDir / len;
    axisY = syDir / len;
    axisScale = rawSquashN;
    perpScale = rawSquashT;
  }

  // Contact anchoring flush to floor/ceiling (y +/- 20) or wall (x +/- 16)
  let cx = x;
  let cy = y;
  if (!isGhost && (nx !== 0 || ny !== 0)) {
    const radialExtentX = R * Math.hypot(axisScale * axisX, perpScale * -axisY);
    const radialExtentY = R * Math.hypot(axisScale * axisY, perpScale * axisX);
    if (nx !== 0) {
      cx = x + Math.sign(nx) * (radialExtentX - hitboxHalfW);
    }
    if (ny !== 0) {
      cy = y + Math.sign(ny) * (radialExtentY - hitboxHalfH);
    }
  }

  // Double dynamic shadow (Section 8.6):
  // (1) Far shadow projected onto Z0/Z1 plate (+11 - px*4.5, +16 - py*4.5, scale 1.15, alpha 0.10)
  // (2) Tight proximity contact shadow (< 28 px -> alpha 0..0.24)
  const wallDir = state.wallSlideDir ?? 0;
  if (!isGhost) {
    if (!state.skipFarShadow) {
      const px = reducedEffects ? 0 : (state.dioramaPx ?? 0);
      const py = reducedEffects ? 0 : (state.dioramaPy ?? 0);
      g.fillStyle(0x262a36, 0.1 * state.alpha);
      g.fillCircle(cx + 11 - px * 4.5, cy + 16 - py * 4.5, R * 1.15);
    }

    if (state.contactShadow !== undefined) {
      if (state.contactShadow && state.contactShadow.alpha > 0.004) {
        drawPolygonEllipse(
          g,
          state.contactShadow.x,
          state.contactShadow.y,
          state.contactShadow.rx * 1.42,
          state.contactShadow.ry * 1.42,
          state.contactShadow.angle,
          0x262a36,
          state.contactShadow.alpha * state.alpha * 0.25,
          12
        );
        drawPolygonEllipse(
          g,
          state.contactShadow.x,
          state.contactShadow.y,
          state.contactShadow.rx,
          state.contactShadow.ry,
          state.contactShadow.angle,
          0x262a36,
          state.contactShadow.alpha * state.alpha,
          12
        );
      }
    } else {
      const shadowAlpha = 0.16 * state.alpha;
      if (state.isGrounded) {
        const contactY = y + upsideDown * hitboxHalfH;
        drawPolygonEllipse(
          g,
          cx,
          contactY,
          R * perpScale * 0.92,
          3.5 * superScale,
          0,
          0x262a36,
          shadowAlpha,
          12
        );
      } else if (wallDir !== 0) {
        const contactX = x + wallDir * hitboxHalfW;
        drawPolygonEllipse(
          g,
          contactX,
          cy,
          2.8 * superScale,
          R * perpScale * 0.85,
          0,
          0x262a36,
          shadowAlpha,
          12
        );
      } else {
        drawPolygonEllipse(
          g,
          cx + 4,
          cy + 6,
          R * 0.88,
          R * 0.78,
          state.leanRad,
          0x262a36,
          shadowAlpha,
          14
        );
      }
    }
  }

  // Snappy 80 ms perspective flip on Phase-A <-> Phase-B switch
  const flipProgress = clamp(state.phaseFlipProgress ?? 1, 0, 1);
  const flipWidthFactor =
    flipProgress < 1 ? Math.max(0.18, Math.abs(Math.cos(flipProgress * Math.PI))) : 1;

  const leanCos = Math.cos(state.leanRad);
  const leanSin = Math.sin(state.leanRad);
  const perpX = -axisY;
  const perpY = axisX;

  const toWorld = (
    lx: number,
    ly: number,
    originX = cx,
    originY = cy
  ): { x: number; y: number } => {
    const scaledX = lx * R * flipWidthFactor;
    const scaledY = ly * R * upsideDown;
    // Apply body lean
    const rx = scaledX * leanCos - scaledY * leanSin;
    const ry = scaledX * leanSin + scaledY * leanCos;
    // Project onto deformation axis & perpendicular for constant-volume squash/stretch
    const alongAxis = rx * axisX + ry * axisY;
    const alongPerp = rx * perpX + ry * perpY;
    const dx = axisX * (alongAxis * axisScale) + perpX * (alongPerp * perpScale);
    const dy = axisY * (alongAxis * axisScale) + perpY * (alongPerp * perpScale);
    return { x: originX + dx, y: originY + dy };
  };

  // Ghost / Frosted Shell Rendering (V1.7 Time Loop & GhostHero)
  if (isGhost) {
    const variant = state.ghostVariant ?? 'best';
    let shellFill = 0x52c4d6;
    let shellEdge = 0x8fa4b2;
    let shellFillAlpha = 0.42 * state.alpha;
    if (variant === 'optimal' || variant === 'rival') {
      shellFill = 0xd9a13b;
    } else if (variant === 'echo') {
      shellFill = 0xffffff;
      shellFillAlpha = 0.55 * state.alpha;
    } else if (variant === 'death_echo') {
      shellFill = 0x8c877b;
      shellEdge = 0x5d626e;
      shellFillAlpha = state.alpha;
    } else if (variant === 'swarm') {
      shellFill = state.envelopeColor;
    }

    const facets = buildNucleusFacets(state.facingDir * 0.08, 0);
    for (const facet of facets) {
      const worldPts = facet.pts.map(([px, py]) => toWorld(px, py));
      drawClosedPolygon(g, worldPts, shellFill, shellFillAlpha, shellEdge, 0.78 * state.alpha, 1.3);
    }
    // Frosted equatorial groove band
    const groovePts = [
      toWorld(-0.98, -0.1),
      toWorld(0.98, -0.1),
      toWorld(0.98, 0.1),
      toWorld(-0.98, 0.1)
    ];
    drawClosedPolygon(g, groovePts, shellEdge, 0.45 * state.alpha);
    // Frosted valence ring outline
    drawEllipticalOrbitArc(
      g,
      cx,
      cy,
      R * 1.38,
      R * 1.38 * 0.36,
      ((-22 * Math.PI) / 180) * upsideDown,
      0,
      Math.PI * 2,
      1.3,
      shellEdge,
      0.62 * state.alpha,
      16
    );
    return;
  }

  // Hyper-Coherence behind-motion matte echo (single subtle translucent echo, zero bloom)
  const vx = state.vx ?? 0;
  const vy = state.vy ?? 0;
  const facets = buildNucleusFacets(
    clamp(vx / 1400, -0.16, 0.16) || state.facingDir * 0.04,
    clamp(-vy / 2800, -0.07, 0.07)
  );
  const baseBodyColor = state.nucleusBodyColor ?? 0x38465c;
  const litBodyColor = state.nucleusBodyLitColor;
  const shadeBodyColor = state.nucleusBodyShadeColor;
  const grooveColor = state.nucleusGrooveColor ?? 0x52c4d6;
  const electronColor = state.nucleusElectronColor ?? 0xd9a13b;
  const eyeColor = state.nucleusEyeColor ?? 0xf6f3ec;

  if (state.isHyperCoherent && !reducedEffects) {
    const echoDx = Math.abs(vx) > 20 || Math.abs(vy) > 20 ? clamp(-vx * 0.025, -8, 8) : -5;
    const echoDy = Math.abs(vx) > 20 || Math.abs(vy) > 20 ? clamp(-vy * 0.025, -8, 8) : 2;
    const echoColor = state.isPhaseB ? 0x43b3c6 : 0x52c4d6;
    for (const facet of facets) {
      const echoPts = facet.pts.map(([px, py]) => toWorld(px, py, cx + echoDx, cy + echoDy));
      drawClosedPolygon(g, echoPts, echoColor, 0.2 * state.alpha);
    }
  }

  // Spring-damped 3D tilted valence electron orbit (-22 deg base tilt, aspect 0.36, 1.38 * R)
  const baseTiltRad = (-22 * Math.PI) / 180;
  let orbAngle = timeMs * 0.004;
  let orbTilt = baseTiltRad * upsideDown;
  if (heroRef && !reducedEffects) {
    const cached = nucleusOrbitCache.get(heroRef);
    const targetTilt =
      (baseTiltRad + clamp(vy / 1500, -0.22, 0.22)) * upsideDown + (state.isPhaseB ? 0.14 : 0);
    if (cached && timeMs >= cached.lastTimeMs) {
      const dt = Math.min(0.05, (timeMs - cached.lastTimeMs) * 0.001);
      const speedBoost = 1 + clamp(Math.hypot(vx, vy) / 500, 0, 1.1);
      const beatBoost = state.beatEnvelope && !state.isMuted ? 1 + state.beatEnvelope * 0.18 : 1;
      cached.angle = (cached.angle + dt * 4.0 * speedBoost * beatBoost) % (Math.PI * 2);
      cached.tilt += (targetTilt - cached.tilt) * Math.min(1, dt * 11);
      cached.lastTimeMs = timeMs;
      orbAngle = cached.angle;
      orbTilt = cached.tilt;
    } else {
      nucleusOrbitCache.set(heroRef, {
        angle: orbAngle % (Math.PI * 2),
        tilt: targetTilt,
        lastTimeMs: timeMs
      });
      orbTilt = targetTilt;
    }
  } else {
    orbTilt = (baseTiltRad + clamp(vy / 1600, -0.18, 0.18)) * upsideDown;
  }

  const orbitRx = R * 1.38;
  const orbitRy = orbitRx * 0.36;
  const cosOT = Math.cos(orbTilt);
  const sinOT = Math.sin(orbTilt);
  const getOrbitPoint = (angle: number, rx = orbitRx, ry = orbitRy, cT = cosOT, sT = sinOT) => {
    const lx = Math.cos(angle) * rx;
    const ly = Math.sin(angle) * ry;
    return { x: cx + lx * cT - ly * sT, y: cy + lx * sT + ly * cT };
  };
  const electronR = 3.75 * superScale;

  // Pass 1: Back half of primary 3D orbital ring (shadow counter-stroke + #F6F3EC ivory stroke)
  const orbitStrokeColor = 0xf6f3ec;
  drawEllipticalOrbitArc(
    g,
    cx + 0.8,
    cy + 1.2,
    orbitRx,
    orbitRy,
    orbTilt,
    Math.PI,
    Math.PI * 2,
    1.25,
    0x262a36,
    0.3 * state.alpha,
    16
  );
  drawEllipticalOrbitArc(
    g,
    cx,
    cy,
    orbitRx,
    orbitRy,
    orbTilt,
    Math.PI,
    Math.PI * 2,
    1.75,
    orbitStrokeColor,
    0.88 * state.alpha,
    16
  );

  const primaryOrbPt = getOrbitPoint(orbAngle);
  const primaryInBack = Math.sin(orbAngle) < 0;

  // Second counter-rotating orbital ring in Hyper-Coherence
  const secOrbitTilt = (0.36 - orbTilt * 0.35) * upsideDown;
  const secAngle = -orbAngle * 1.25 + 1.8;
  const secCos = Math.cos(secOrbitTilt);
  const secSin = Math.sin(secOrbitTilt);
  const secOrbPt = getOrbitPoint(secAngle, orbitRx * 1.08, orbitRy * 1.05, secCos, secSin);
  const secInBack = Math.sin(secAngle) < 0;

  if (state.isHyperCoherent && !reducedEffects) {
    drawEllipticalOrbitArc(
      g,
      cx,
      cy,
      orbitRx * 1.08,
      orbitRy * 1.05,
      secOrbitTilt,
      Math.PI,
      Math.PI * 2,
      1.3,
      0x52c4d6,
      0.65 * state.alpha,
      14
    );
    if (secInBack) {
      g.fillStyle(state.isPhaseB ? 0xd9a13b : 0x52c4d6, state.alpha);
      g.fillCircle(secOrbPt.x, secOrbPt.y, 0.14 * R);
    }
  }

  if (primaryInBack) {
    if (!reducedEffects) {
      drawEllipticalOrbitArc(
        g,
        cx,
        cy,
        orbitRx,
        orbitRy,
        orbTilt,
        orbAngle - 0.7,
        orbAngle,
        2.2 * superScale,
        electronColor,
        0.38 * state.alpha,
        8
      );
    }
    drawValenceElectron(
      g,
      primaryOrbPt.x,
      primaryOrbPt.y,
      electronR,
      electronColor,
      Boolean(state.isPhaseB),
      state.alpha
    );
  }

  // Subtle living outer breathing halo ring (0.22-0.34 alpha tinted cyan/orchid/gold, BlendModes.NORMAL)
  if (!isGhost && !reducedEffects) {
    const breathPhase = 0.5 + 0.5 * Math.sin(timeMs * 0.0045);
    const outerHaloColor = state.isHyperCoherent ? 0xd9a13b : state.isPhaseB ? 0xd67ce0 : 0x52c4d6;
    const outerHaloAlpha = (0.22 + breathPhase * 0.12) * state.alpha;
    g.lineStyle(1.4, outerHaloColor, outerHaloAlpha);
    g.strokeCircle(cx, cy, R * (1.22 + breathPhase * 0.06));
  }

  // Hyper-Coherence inner matte cyan/ochre core revealed between separated facets (1-2 px gap)
  const facetSep = state.isHyperCoherent ? 1.6 / Math.max(1, R) : 0;
  if (state.isHyperCoherent) {
    g.fillStyle(0x52c4d6, 0.92 * state.alpha);
    g.fillCircle(cx, cy, R * 0.84);
    g.lineStyle(1.8, 0xd9a13b, 0.88 * state.alpha);
    g.strokeCircle(cx, cy, R * 0.62);
  }

  // Crisp 2 px luminous #F6F3EC ivory silhouette outline tracing H4 octagon perimeter
  if (!isGhost) {
    const silhouetteVerts = [
      [-0.42, -1],
      [0.42, -1],
      [1, -0.42],
      [1, 0.42],
      [0.42, 1],
      [-0.42, 1],
      [-1, 0.42],
      [-1, -0.42]
    ].map(([px, py]) => toWorld(px * (1 + facetSep * 0.5), py * (1 + facetSep * 0.5)));
    if (silhouetteVerts.length > 0) {
      g.lineStyle(2.2, 0xf6f3ec, 0.92 * state.alpha);
      g.beginPath();
      g.moveTo(silhouetteVerts[0].x, silhouetteVerts[0].y);
      for (let i = 1; i < silhouetteVerts.length; i++) {
        g.lineTo(silhouetteVerts[i].x, silhouetteVerts[i].y);
      }
      g.closePath?.();
      g.strokePath();
    }
  }

  // 8-Facet 2.5D Polyhedron with living 315° (+/-10 deg) shading, local matte bounce, and crisp seams
  const azimuthDeltaDeg = reducedEffects
    ? 0
    : state.lightAzimuthDeg !== undefined
      ? clamp(state.lightAzimuthDeg - 315, -10, 10)
      : clamp(
          (state.dioramaPx ?? 0) * 7 - (state.dioramaPy ?? 0) * 4 + clamp(vx / 450, -1, 1) * 3,
          -10,
          10
        );
  const azimuthRad = (azimuthDeltaDeg * Math.PI) / 180;
  const cosAz = Math.cos(azimuthRad);
  const sinAz = Math.sin(azimuthRad);
  const lightX = LIGHT_315_X * cosAz - LIGHT_315_Y * sinAz;
  const lightY = LIGHT_315_X * sinAz + LIGHT_315_Y * cosAz;
  const bounce = state.materialBounce;

  const seamColor = shadeNucleusFacetColor(baseBodyColor, -0.85, litBodyColor, shadeBodyColor);
  for (const facet of facets) {
    const worldNormalY = facet.ny * upsideDown;
    const dot = clamp(facet.nx * lightX + worldNormalY * lightY, -1, 1);
    let facetColor = shadeNucleusFacetColor(baseBodyColor, dot, litBodyColor, shadeBodyColor);
    if (bounce && bounce.strength > 0) {
      const bounceFacing = clamp(facet.nx * bounce.dirX + worldNormalY * bounce.dirY, 0, 1);
      if (bounceFacing > 0.05) {
        facetColor = mixHexColors(facetColor, bounce.color, bounceFacing * bounce.strength);
      }
    }
    const worldPts = facet.pts.map(([px, py]) =>
      toWorld(px + facet.nx * facetSep, py + facet.ny * facetSep)
    );
    drawClosedPolygon(g, worldPts, facetColor, state.alpha, seamColor, 0.36 * state.alpha, 1);
    if (dot > 0.1 && worldPts.length >= 2) {
      g.lineStyle(0.75, 0xffffff, 0.16 * state.alpha);
      g.beginPath();
      g.moveTo(worldPts[0].x, worldPts[0].y);
      g.lineTo(worldPts[1].x, worldPts[1].y);
      if (worldPts.length >= 3) {
        g.lineTo(worldPts[2].x, worldPts[2].y);
      }
      g.strokePath();
    }
  }

  // Flush recessed equatorial groove (~0.22 * R tall): bright cyan Phase-A / orchid #D67CE0 Phase-B
  const gTilt = clamp(-vy / 2800, -0.07, 0.07);
  const groovePts = [
    toWorld(-0.985, -0.11 - gTilt),
    toWorld(0, -0.11),
    toWorld(0.985, -0.11 + gTilt),
    toWorld(0.985, 0.11 + gTilt),
    toWorld(0, 0.11),
    toWorld(-0.985, 0.11 - gTilt)
  ];
  const grooveDrawColor = state.isPhaseB ? 0xd67ce0 : grooveColor;
  drawClosedPolygon(g, groovePts, grooveDrawColor, state.alpha);
  // Subtle recessed inner shadow along upper lip of groove
  const grooveShadowLeft = toWorld(-0.94, -0.09 - gTilt);
  const grooveShadowRight = toWorld(0.94, -0.09 + gTilt);
  g.lineStyle(1, 0x262a36, 0.28 * state.alpha);
  g.beginPath();
  g.moveTo(grooveShadowLeft.x, grooveShadowLeft.y);
  g.lineTo(grooveShadowRight.x, grooveShadowRight.y);
  g.strokePath();

  // Super-Quanta Ochre Equatorial Crown (#D9A13B)
  if (state.isSuperQuanta) {
    const crownBandL = toWorld(-1.02, -0.15 - gTilt);
    const crownBandR = toWorld(1.02, -0.15 + gTilt);
    const crownTipL = toWorld(-0.88, -0.34);
    const crownTipM = toWorld(0, -1.08);
    const crownTipR = toWorld(0.88, -0.34);
    const crownBaseM = toWorld(0, -0.94);
    g.lineStyle(2.1, 0xd9a13b, state.alpha);
    g.beginPath();
    g.moveTo(crownBandL.x, crownBandL.y);
    g.lineTo(crownBandR.x, crownBandR.y);
    g.strokePath();
    drawClosedPolygon(
      g,
      [crownBaseM, toWorld(-0.16, -0.92), crownTipM, toWorld(0.16, -0.92)],
      0xd9a13b,
      state.alpha
    );
    drawClosedPolygon(
      g,
      [toWorld(-0.95, -0.14), crownTipL, toWorld(-0.72, -0.3)],
      0xd9a13b,
      state.alpha
    );
    drawClosedPolygon(
      g,
      [toWorld(0.95, -0.14), crownTipR, toWorld(0.72, -0.3)],
      0xd9a13b,
      state.alpha
    );
  }

  // 2 Expressive Ivory Oval Eyes (#F6F3EC) anticipating velocity, wall-slide, or idle portal gaze
  const gazeNormX = (state.gazeOffsetX ?? 0) / Math.max(1, R);
  const gazeNormY = (state.gazeOffsetY ?? 0) / Math.max(1, R);
  const eyeShiftX = clamp((vx / 380) * 0.25 + gazeNormX, -0.28, 0.28);
  const eyeShiftY = clamp((vy / 520) * 0.25 * upsideDown + gazeNormY, -0.28, 0.28);
  const eyeCenterL = toWorld(-0.27 + eyeShiftX, -0.34 + eyeShiftY);
  const eyeCenterR = toWorld(0.27 + eyeShiftX, -0.34 + eyeShiftY);
  // Natural varied eye blink every 3.5-5.5 s (110 ms closed slit)
  const blinkWindow = Math.floor(Math.max(0, timeMs) / 4500);
  const blinkPhaseMs = (3500 + ((blinkWindow * 733) % 2001)) % 4500;
  const localBlinkMs = Math.max(0, timeMs) % 4500;
  const isBlinking =
    !reducedEffects &&
    timeMs > 200 &&
    localBlinkMs >= blinkPhaseMs &&
    localBlinkMs < blinkPhaseMs + 110;

  if (state.isSquinting) {
    // Crisp > < impact squint chevrons for 90-120 ms post-impact
    const chev = 3.4 * superScale;
    g.lineStyle(2.1, eyeColor, state.alpha);
    // Left >
    g.beginPath();
    g.moveTo(eyeCenterL.x - chev, eyeCenterL.y - chev * 0.8);
    g.lineTo(eyeCenterL.x + chev * 0.4, eyeCenterL.y);
    g.lineTo(eyeCenterL.x - chev, eyeCenterL.y + chev * 0.8);
    g.strokePath();
    // Right <
    g.beginPath();
    g.moveTo(eyeCenterR.x + chev, eyeCenterR.y - chev * 0.8);
    g.lineTo(eyeCenterR.x - chev * 0.4, eyeCenterR.y);
    g.lineTo(eyeCenterR.x + chev, eyeCenterR.y + chev * 0.8);
    g.strokePath();
  } else if (isBlinking) {
    const slitW = 3.2 * superScale;
    g.lineStyle(1.8, eyeColor, state.alpha);
    g.beginPath();
    g.moveTo(eyeCenterL.x - slitW, eyeCenterL.y);
    g.lineTo(eyeCenterL.x + slitW, eyeCenterL.y);
    g.moveTo(eyeCenterR.x - slitW, eyeCenterR.y);
    g.lineTo(eyeCenterR.x + slitW, eyeCenterR.y);
    g.strokePath();
  } else {
    const eyeRx =
      2.45 *
      superScale *
      flipWidthFactor *
      (state.nearMissActive ? 1.24 : state.isDilationFocus ? 1.12 : 1);
    const eyeRy =
      3.9 *
      superScale *
      (state.nearMissActive ? 1.28 : state.isDilationFocus ? 0.62 : state.isDocked ? 0.45 : 1);
    drawPolygonEllipse(
      g,
      eyeCenterL.x,
      eyeCenterL.y,
      eyeRx,
      eyeRy,
      state.leanRad,
      eyeColor,
      state.alpha,
      10
    );
    drawPolygonEllipse(
      g,
      eyeCenterR.x,
      eyeCenterR.y,
      eyeRx,
      eyeRy,
      state.leanRad,
      eyeColor,
      state.alpha,
      10
    );
  }

  // Subtle physical micro-states (cryo rime highlight, wet cyan glint, dilation focus ticks)
  if (!reducedEffects) {
    if (state.onCryo) {
      g.lineStyle(1.4, 0xedf9ff, 0.72 * state.alpha);
      g.strokeCircle(cx, cy - R * 0.12 * upsideDown, R * 0.96);
    }
    if ((state.wetRatio ?? 0) > 0.05) {
      g.fillStyle(0x76cdd9, 0.65 * (state.wetRatio ?? 0) * state.alpha);
      g.fillCircle(cx + R * 0.42, cy - R * 0.48 * upsideDown, 2.2 * superScale);
    }
    if (state.isDilationFocus) {
      g.lineStyle(1.3, 0x5d5499, 0.78 * state.alpha);
      for (let t = 0; t < 4; t++) {
        const a = (t * Math.PI) / 2 + Math.PI / 4;
        g.lineBetween(
          cx + Math.cos(a) * (R * 1.18),
          cy + Math.sin(a) * (R * 1.18),
          cx + Math.cos(a) * (R * 1.38),
          cy + Math.sin(a) * (R * 1.38)
        );
      }
    }
  }

  // Pass 2: Front half of primary 3D orbital ring (shadow counter-stroke + #F6F3EC ivory stroke)
  drawEllipticalOrbitArc(
    g,
    cx + 0.8,
    cy + 1.2,
    orbitRx,
    orbitRy,
    orbTilt,
    0,
    Math.PI,
    1.25,
    0x262a36,
    0.3 * state.alpha,
    16
  );
  drawEllipticalOrbitArc(
    g,
    cx,
    cy,
    orbitRx,
    orbitRy,
    orbTilt,
    0,
    Math.PI,
    1.75,
    orbitStrokeColor,
    0.96 * state.alpha,
    16
  );

  if (!primaryInBack) {
    if (!reducedEffects) {
      drawEllipticalOrbitArc(
        g,
        cx,
        cy,
        orbitRx,
        orbitRy,
        orbTilt,
        orbAngle - 0.7,
        orbAngle,
        2.2 * superScale,
        electronColor,
        0.42 * state.alpha,
        8
      );
    }
    drawValenceElectron(
      g,
      primaryOrbPt.x,
      primaryOrbPt.y,
      electronR,
      electronColor,
      Boolean(state.isPhaseB),
      state.alpha
    );
  }

  if (state.isHyperCoherent && !reducedEffects) {
    drawEllipticalOrbitArc(
      g,
      cx,
      cy,
      orbitRx * 1.08,
      orbitRy * 1.05,
      secOrbitTilt,
      0,
      Math.PI,
      1.3,
      0x52c4d6,
      0.85 * state.alpha,
      14
    );
    if (!secInBack) {
      g.fillStyle(state.isPhaseB ? 0xd9a13b : 0x52c4d6, state.alpha);
      g.fillCircle(secOrbPt.x, secOrbPt.y, 0.14 * R);
    }
  }

  // Matte diegetic powerup indicators
  drawNucleusDiegeticAuras(g, cx, cy, R, timeMs * 0.001, state, reducedEffects);
}

/**
 * Polyhedral matte shard generated on H4 Decoherence (death) over 220 ms (zero light burst).
 */
export interface NucleusDecoherenceShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  omega: number;
  size: number;
  outerColor: number;
  innerColor: number;
  lifeMs: number;
  maxLifeMs: number;
}

export function createNucleusDecoherenceShards(
  x: number,
  y: number,
  options: {
    activePhase?: PlatformPhase;
    hasPhasePlatforms?: boolean;
    isBeta?: boolean;
    count?: number;
  } = {}
): NucleusDecoherenceShard[] {
  const count = clamp(Math.round(options.count ?? 7), 6, 8);
  const isPhaseB = Boolean(options.hasPhasePlatforms && options.activePhase === 'magenta');
  const outerColor = options.isBeta ? 0x7e4e88 : isPhaseB ? 0x43b3c6 : 0x2f3a4d;
  const innerColor = isPhaseB ? 0x2f3a4d : 0x52c4d6;
  const shards: NucleusDecoherenceShard[] = [];

  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2 + 0.35;
    const speed = 95 + (i % 3) * 32;
    shards.push({
      x: x + Math.cos(theta) * 6,
      y: y + Math.sin(theta) * 6,
      vx: Math.cos(theta) * speed,
      vy: Math.sin(theta) * speed - 65,
      angle: theta,
      omega: (i % 2 === 0 ? 1 : -1) * (6.5 + (i % 3) * 2.2),
      size: 4.5 + (i % 3) * 1.4,
      outerColor,
      innerColor,
      lifeMs: 0,
      maxLifeMs: NUCLEUS_DECOHERENCE_DURATION_MS
    });
  }
  return shards;
}

export function stepDecoherenceShards(
  shards: NucleusDecoherenceShard[],
  deltaMs: number
): NucleusDecoherenceShard[] {
  const dt = Math.max(0, deltaMs) * 0.001;
  const reducedGravity = 260;
  const remaining: NucleusDecoherenceShard[] = [];
  for (const shard of shards) {
    shard.lifeMs += deltaMs;
    if (shard.lifeMs >= shard.maxLifeMs) continue;
    shard.vy += reducedGravity * dt;
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.angle += shard.omega * dt;
    remaining.push(shard);
  }
  return remaining;
}

export function drawDecoherenceShards(
  g: Phaser.GameObjects.Graphics,
  shards: ReadonlyArray<NucleusDecoherenceShard>
): void {
  for (const shard of shards) {
    const alpha = clamp(1 - shard.lifeMs / shard.maxLifeMs, 0, 1);
    if (alpha <= 0) continue;
    const cosA = Math.cos(shard.angle);
    const sinA = Math.sin(shard.angle);
    const s = shard.size;
    const p0 = { x: shard.x + cosA * s * 1.2, y: shard.y + sinA * s * 1.2 };
    const p1 = {
      x: shard.x - sinA * s * 0.9 - cosA * s * 0.4,
      y: shard.y + cosA * s * 0.9 - sinA * s * 0.4
    };
    const p2 = {
      x: shard.x + sinA * s * 0.7 - cosA * s * 0.6,
      y: shard.y - cosA * s * 0.7 - sinA * s * 0.6
    };
    drawClosedPolygon(g, [p0, p1, p2], shard.outerColor, alpha);
    const mid = { x: (p0.x + p1.x + p2.x) / 3, y: (p0.y + p1.y + p2.y) / 3 };
    drawClosedPolygon(g, [p0, p1, mid], shard.innerColor, alpha * 0.92);
  }
}

/**
 * Dispatches procedural rendering for any non-classic skin (`nucleus`, `gameboy`, `neo`, `quantum`, etc.).
 */
export function drawProceduralHeroForSkin(
  g: Phaser.GameObjects.Graphics,
  skin: Exclude<HeroSkin, 'classic'>,
  x: number,
  y: number,
  timeMs: number,
  state: HeroVisualState,
  reducedEffects: boolean,
  isGhost = false,
  heroRef?: object
): void {
  if (skin === 'nucleus') {
    drawNucleusHeroShape(g, x, y, timeMs, state, reducedEffects, isGhost, heroRef);
  } else if (isPixelHeroSkin(skin)) {
    drawPixelArtHero(g, skin, x, y, timeMs, state, isGhost);
    if (!isGhost) {
      drawPowerupAuras(g, x, y, timeMs * 0.001, state, reducedEffects);
    }
  } else if (skin === 'neo') {
    drawNeoHeroShape(g, x, y, timeMs, state, reducedEffects, isGhost);
  } else {
    drawQuantumHeroShape(g, x, y, timeMs, state, reducedEffects, isGhost);
  }
}

/**
 * Multi-skin procedural Hero renderer (`nucleus` / `gameboy` / `neo` / `quantum`) with instant live switching
 * to/from the Classic retro spritesheet (`hero.png` / `disabled.png`).
 * Never modifies Hero Arcade Physics bodies, hitboxes, or `stepHeroPhysics.ts`.
 */
export class HeroRenderer {
  private readonly sceneRef: Phaser.Scene;
  private graphics: Phaser.GameObjects.Graphics | null;
  private farShadowGraphics: Phaser.GameObjects.Graphics | null;
  private farShadowSprites: Phaser.GameObjects.Image[] = [];
  private lastSkin: HeroSkin | null = null;
  private lastRenderTimeMs: number | null = null;
  private decoherenceShards: NucleusDecoherenceShard[] = [];
  private readonly computeOptionsScratch = {} as HeroRenderOptions;

  constructor(scene: Phaser.Scene) {
    this.sceneRef = scene;
    this.graphics = typeof scene.add?.graphics === 'function' ? scene.add.graphics() : null;
    this.graphics?.setDepth?.(18);
    this.farShadowGraphics =
      typeof scene.add?.graphics === 'function' ? scene.add.graphics() : null;
    this.farShadowGraphics?.setDepth?.(8.5);
  }

  public triggerDecoherence(
    x: number,
    y: number,
    options: {
      activePhase?: PlatformPhase;
      hasPhasePlatforms?: boolean;
      isBeta?: boolean;
      reducedEffects?: boolean;
      count?: number;
    } = {}
  ): void {
    const count = options.reducedEffects ? 6 : (options.count ?? 7);
    const shards = createNucleusDecoherenceShards(x, y, {
      activePhase: options.activePhase,
      hasPhasePlatforms: options.hasPhasePlatforms,
      isBeta: options.isBeta,
      count
    });
    this.decoherenceShards.push(...shards);
  }

  public getActiveDecoherenceShardCount(): number {
    return this.decoherenceShards.length;
  }

  public render(timeMs: number, heroes: Hero[], options: HeroRenderOptions): void {
    const g = this.graphics;
    if (!g) return;

    const deltaMs =
      this.lastRenderTimeMs !== null ? Math.max(0, timeMs - this.lastRenderTimeMs) : 16;
    this.lastRenderTimeMs = timeMs;

    g.clear();
    if (this.farShadowGraphics && this.farShadowGraphics !== this.graphics) {
      this.farShadowGraphics.clear?.();
    }
    for (const sp of this.farShadowSprites) {
      sp.setVisible?.(false);
    }

    if (options.skin === 'classic') {
      // Restore classic spritesheet visibility/alpha immediately when switching from a procedural skin
      for (const hero of heroes) {
        if (!hero?.active) continue;
        if (this.lastSkin !== 'classic' || hero.alpha === 0) {
          const restoredAlpha = hero.tunnelCharges > 0 ? 0.5 + 0.25 * Math.sin(timeMs * 0.008) : 1;
          hero.setAlpha?.(restoredAlpha);
        }
        if (options.hasPhasePlatforms || options.isTimeDilationActive) {
          const state = computeHeroVisualState(hero, timeMs, options);
          if (state.hasPhaseRing) {
            const maxS = Math.max(state.scaleX, state.scaleY);
            const pulse = state.phasePulseProgress ?? 0;
            const ringR = (24 + pulse * 8) * maxS;
            g.lineStyle(
              options.reducedEffects ? 1.8 : 2.2 + pulse * 1.8,
              state.phaseRingColor ?? 0x52c4d6,
              options.reducedEffects ? 0.72 : 0.82 + pulse * 0.18
            );
            g.strokeCircle(hero.x, hero.y, ringR);
          }
          if (state.isTimeDilationActive) {
            const maxS = Math.max(state.scaleX, state.scaleY);
            const dilR = 32 * maxS;
            const startAngle = -Math.PI / 2;
            const sweep = Math.max(0.2, state.timeDilationRatio ?? 1) * Math.PI * 2;
            g.lineStyle(
              options.reducedEffects ? 2 : 2.8,
              0x5d5499,
              options.reducedEffects ? 0.75 : 0.94
            );
            if (typeof g.arc === 'function') {
              g.beginPath();
              g.arc(hero.x, hero.y, dilR, startAngle, startAngle + sweep, false);
              g.strokePath();
            } else {
              g.strokeCircle(hero.x, hero.y, dilR);
            }
          }
        }
      }
      this.decoherenceShards = [];
      this.lastSkin = 'classic';
      return;
    }

    this.lastSkin = options.skin;
    let farShadowSpriteIdx = 0;

    for (const hero of heroes) {
      if (!hero?.active) continue;
      // Keep hero.visible = true so pointer clicks & Arcade Physics stay 100% intact,
      // while hiding the underlying retro spritesheet via alpha = 0.
      if (hero.alpha !== 0) {
        hero.setAlpha?.(0);
      }

      const proximity = options.resolveProximity ? options.resolveProximity(hero) : null;
      const computeOpts = this.computeOptionsScratch;
      Object.assign(computeOpts, options);
      computeOpts.contactShadow =
        options.contactShadow !== undefined ? options.contactShadow : proximity?.contactShadow;
      computeOpts.materialBounce =
        options.materialBounce !== undefined ? options.materialBounce : proximity?.materialBounce;
      const state = computeHeroVisualState(hero, timeMs, computeOpts);

      if (options.skin === 'nucleus') {
        const farPx = options.reducedEffects ? 0 : (options.dioramaPx ?? 0);
        const farPy = options.reducedEffects ? 0 : (options.dioramaPy ?? 0);
        const farDx = 11 - farPx * 4.5;
        const farDy = 16 - farPy * 4.5;
        const maxS = Math.max(state.scaleX, state.scaleY) * (state.superScale ?? 1);
        const discTex =
          typeof this.sceneRef?.add?.image === 'function'
            ? createSoftShadowDiscTexture(this.sceneRef, 18, 11)
            : null;
        if (discTex && typeof this.sceneRef?.add?.image === 'function') {
          let sp = this.farShadowSprites[farShadowSpriteIdx];
          if (!sp) {
            sp = this.sceneRef.add.image(hero.x + farDx, hero.y + farDy, discTex.key);
            sp.setOrigin?.(0.5, 0.5);
            sp.setDepth?.(8.5);
            sp.setScrollFactor?.(1);
            this.farShadowSprites.push(sp);
          } else {
            sp.setTexture?.(discTex.key);
            sp.setPosition?.(hero.x + farDx, hero.y + farDy);
          }
          sp.setDisplaySize?.(discTex.logicalWidth * maxS, discTex.logicalHeight * maxS);
          sp.setAlpha?.(state.alpha);
          sp.setVisible?.(true);
          farShadowSpriteIdx++;
        } else {
          this.farShadowGraphics?.fillStyle?.(0x262a36, 0.1 * state.alpha);
          this.farShadowGraphics?.fillCircle?.(
            hero.x + farDx,
            hero.y + farDy,
            NUCLEUS_RADIUS * 1.15 * maxS
          );
        }
      }

      state.skipFarShadow = options.skin === 'nucleus';
      drawProceduralHeroForSkin(
        g,
        options.skin,
        hero.x,
        hero.y,
        timeMs,
        state,
        options.reducedEffects,
        false,
        hero
      );
    }

    if (this.decoherenceShards.length > 0) {
      this.decoherenceShards = stepDecoherenceShards(this.decoherenceShards, deltaMs);
      drawDecoherenceShards(g, this.decoherenceShards);
    }
  }

  public destroy(): void {
    this.decoherenceShards = [];
    for (const sp of this.farShadowSprites) {
      try {
        sp.destroy?.();
      } catch {
        // safe
      }
    }
    this.farShadowSprites = [];
    if (this.farShadowGraphics && this.farShadowGraphics !== this.graphics) {
      try {
        this.farShadowGraphics.destroy();
      } catch {
        // safe
      }
      this.farShadowGraphics = null;
    } else {
      this.farShadowGraphics = null;
    }
    if (this.graphics) {
      try {
        this.graphics.destroy();
      } catch {
        // safe
      }
      this.graphics = null;
    }
  }
}

export default HeroRenderer;
