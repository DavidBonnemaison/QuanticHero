import type { ChemicalFamily } from '../data/spectroscopy';
import type {
  CollapseConfig,
  CosmicCloneConfig,
  DirectionalBumper,
  Gate,
  GravityWell,
  LocalGravityZone,
  ObserverBeam,
  Particle,
  PhaseTrigger,
  Platform,
  PressurePlate,
  QuantumChallengeKind,
  RhythmLaser,
  Spike,
  Wormhole
} from '../types';

export const PORTRAIT_WIDTH = 540;
export const PATTERN_MIN_HEIGHT = 420;
export const PATTERN_MAX_HEIGHT = 560;
export const PATTERN_ENTRY_BOTTOM_OFFSET = 48;
export const PATTERN_EXIT_TOP_OFFSET = 64;

export interface PortraitPatternFlags {
  usesPhase?: boolean;
  phaseTrigger?: PhaseTrigger;
  screenWrap?: boolean | 'horizontal' | 'vertical' | 'both';
  cosmicClone?: CosmicCloneConfig;
  collapse?: CollapseConfig;
  allowCloneFusion?: boolean;
  recommendedChallenge?: QuantumChallengeKind;
}

export interface PortraitPatternOutput {
  platforms: Platform[];
  spikes: Spike[];
  particles: Particle[];
  gates?: Gate[];
  pressurePlates?: PressurePlate[];
  wormholes?: Wormhole[];
  rhythmLasers?: RhythmLaser[];
  gravityWells?: GravityWell[];
  localGravityZones?: LocalGravityZone[];
  directionalBumpers?: DirectionalBumper[];
  observerBeams?: ObserverBeam[];
  flags?: PortraitPatternFlags;
  estimatedJumps: number;
  estimatedTimeMs: number;
}

export interface PortraitPattern {
  id: string;
  minPeriod: number;
  families: ChemicalFamily[];
  width: number;
  height: number;
  entryX: number;
  exitX: number;
  build: (offsetY: number, rng: () => number, floorIndex?: number) => PortraitPatternOutput;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function platCentered(
  centerX: number,
  y: number,
  width: number,
  extra: Partial<Platform> = {}
): Platform {
  const x = Math.round(clamp(centerX - width / 2, 16, PORTRAIT_WIDTH - 16 - width));
  return {
    x,
    y: Math.round(y),
    width: Math.round(width),
    height: 20,
    ...extra
  };
}

function wall(x: number, y: number, height: number, width = 20): Platform {
  return {
    x: Math.round(clamp(x, 12, PORTRAIT_WIDTH - 12 - width)),
    y: Math.round(y),
    width,
    height: Math.round(height),
    kind: 'wall'
  };
}

function jitter(rng: () => number, range: number): number {
  return Math.round((rng() * 2 - 1) * range);
}

/**
 * 24 distinct vertical portrait patterns (width = 540, height = 420..560)
 * spanning Periods 1..7 and all 7 chemical families.
 *
 * Every pattern guarantees:
 * - A safe landing platform centered at `entryX` at `offsetY + height - 48`
 * - A clear exit platform centered at `exitX` at `offsetY + 64`
 * - Ballistically reachable stepping platforms (dy <= 120px, dx <= 220px)
 * - Zero spike overlap with entry/exit safe zones
 */
export const PORTRAIT_PATTERNS: readonly PortraitPattern[] = [
  // =========================================================================
  // PERIOD 1-2 PATTERNS (7)
  // =========================================================================
  {
    id: 'zigzag_sprint',
    minPeriod: 1,
    families: ['alkali_alkaline_earth', 'nonmetal_halogen', 'noble_gas'],
    width: PORTRAIT_WIDTH,
    height: 460,
    entryX: 110,
    exitX: 430,
    build: (offsetY, rng) => {
      const h = 460;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +412
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 14);
      const platforms: Platform[] = [
        platCentered(110, entryY, 148),
        platCentered(290 + j, entryY - 108, 136),
        platCentered(140 - j, entryY - 216, 136),
        platCentered(320 + j, entryY - 310, 130),
        platCentered(430, exitY, 148)
      ];
      const spikes: Spike[] = [
        { x: 460, y: entryY - 124, width: 44, height: 16 },
        { x: 24, y: entryY - 232, width: 40, height: 16 }
      ];
      return {
        platforms,
        spikes,
        particles: [],
        flags: { recommendedChallenge: 'max_jumps' },
        estimatedJumps: 4,
        estimatedTimeMs: 3600
      };
    }
  },
  {
    id: 'neon_chimney',
    minPeriod: 1,
    families: ['transition_metal', 'metalloid', 'post_transition'],
    width: PORTRAIT_WIDTH,
    height: 480,
    entryX: 140,
    exitX: 400,
    build: (offsetY, rng) => {
      const h = 480;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +432
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const shift = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(140, entryY, 150),
        wall(330 + shift, offsetY + 130, 260),
        wall(190 + shift, offsetY + 110, 240),
        platCentered(265 + shift, entryY - 100, 118),
        platCentered(140, entryY - 196, 116),
        platCentered(285 + shift, entryY - 288, 124),
        platCentered(400, exitY, 150)
      ];
      const spikes: Spike[] = [{ x: 448, y: entryY - 120, width: 48, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        flags: { recommendedChallenge: 'no_ground_after_first_jump' },
        estimatedJumps: 4,
        estimatedTimeMs: 3900
      };
    }
  },
  {
    id: 'dive_slalom',
    minPeriod: 1,
    families: ['nonmetal_halogen', 'noble_gas', 'alkali_alkaline_earth'],
    width: PORTRAIT_WIDTH,
    height: 460,
    entryX: 420,
    exitX: 120,
    build: (offsetY, rng) => {
      const h = 460;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +412
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 12);
      const platforms: Platform[] = [
        platCentered(420, entryY, 148),
        platCentered(260 + j, entryY - 104, 140),
        platCentered(120, entryY - 208, 132, { cracked: true, crackedMinVy: 420 }),
        platCentered(270 - j, entryY - 208, 110),
        platCentered(235 + j, entryY - 304, 136),
        platCentered(120, exitY, 148)
      ];
      const spikes: Spike[] = [{ x: 452, y: entryY - 224, width: 44, height: 16 }];
      const particles: Particle[] = [{ x: 260 + j, y: entryY - 140, type: 'speed' }];
      return {
        platforms,
        spikes,
        particles,
        flags: { recommendedChallenge: 'hyper_finish' },
        estimatedJumps: 4,
        estimatedTimeMs: 3700
      };
    }
  },
  {
    id: 'cryo_slide_drop',
    minPeriod: 2,
    families: ['noble_gas', 'alkali_alkaline_earth', 'metalloid'],
    width: PORTRAIT_WIDTH,
    height: 480,
    entryX: 120,
    exitX: 410,
    build: (offsetY, rng) => {
      const h = 480;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +432
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 12);
      const platforms: Platform[] = [
        platCentered(120, entryY, 148),
        platCentered(295 + j, entryY - 98, 160, { matterState: 'cryo' }),
        platCentered(160 - j, entryY - 196, 156, { matterState: 'cryo' }),
        platCentered(320 + j, entryY - 288, 156, { matterState: 'cryo' }),
        platCentered(410, exitY, 148)
      ];
      const spikes: Spike[] = [
        { x: 454, y: entryY - 114, width: 44, height: 16 },
        { x: 24, y: entryY - 212, width: 42, height: 16 }
      ];
      return {
        platforms,
        spikes,
        particles: [],
        flags: { recommendedChallenge: 'hyper_finish' },
        estimatedJumps: 4,
        estimatedTimeMs: 3900
      };
    }
  },
  {
    id: 'bumper_pinball',
    minPeriod: 2,
    families: ['alkali_alkaline_earth', 'noble_gas', 'post_transition'],
    width: PORTRAIT_WIDTH,
    height: 500,
    entryX: 110,
    exitX: 420,
    build: (offsetY, rng) => {
      const h = 500;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +452
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(110, entryY, 148),
        platCentered(270 + j, entryY - 102, 132),
        platCentered(145, entryY - 204, 130),
        platCentered(300 - j, entryY - 302, 132),
        platCentered(420, exitY, 148)
      ];
      const directionalBumpers: DirectionalBumper[] = [
        { x: 205, y: entryY - 64, radius: 22, angleDeg: -55, speed: 560 },
        { x: 355, y: entryY - 168, radius: 22, angleDeg: -125, speed: 560 },
        { x: 215, y: entryY - 268, radius: 22, angleDeg: -50, speed: 580 }
      ];
      const spikes: Spike[] = [{ x: 456, y: entryY - 180, width: 42, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        directionalBumpers,
        flags: { recommendedChallenge: 'hyper_finish' },
        estimatedJumps: 3,
        estimatedTimeMs: 3600
      };
    }
  },
  {
    id: 'phase_stairs',
    minPeriod: 2,
    families: ['nonmetal_halogen', 'metalloid', 'transition_metal'],
    width: PORTRAIT_WIDTH,
    height: 480,
    entryX: 110,
    exitX: 430,
    build: (offsetY, rng) => {
      const h = 480;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +432
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(110, entryY, 148),
        platCentered(235 + j, entryY - 96, 132, { phase: 'cyan' }),
        platCentered(365 - j, entryY - 190, 132, { phase: 'magenta' }),
        platCentered(250 + j, entryY - 284, 132, { phase: 'cyan' }),
        platCentered(430, exitY, 148)
      ];
      const spikes: Spike[] = [{ x: 28, y: entryY - 208, width: 44, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        flags: {
          usesPhase: true,
          phaseTrigger: 'jump',
          recommendedChallenge: 'max_jumps'
        },
        estimatedJumps: 4,
        estimatedTimeMs: 4100
      };
    }
  },
  {
    id: 'phase_wall_climb',
    minPeriod: 2,
    families: ['transition_metal', 'metalloid', 'nonmetal_halogen'],
    width: PORTRAIT_WIDTH,
    height: 500,
    entryX: 410,
    exitX: 130,
    build: (offsetY, rng) => {
      const h = 500;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +452
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 8);
      const platforms: Platform[] = [
        platCentered(410, entryY, 148),
        wall(482, offsetY + 130, 250),
        wall(40, offsetY + 130, 250),
        platCentered(295 + j, entryY - 102, 136, { phase: 'cyan' }),
        platCentered(165 - j, entryY - 204, 136, { phase: 'magenta' }),
        platCentered(275 + j, entryY - 302, 136, { phase: 'cyan' }),
        platCentered(130, exitY, 148)
      ];
      const spikes: Spike[] = [{ x: 396, y: entryY - 220, width: 44, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        flags: {
          usesPhase: true,
          phaseTrigger: 'wall',
          recommendedChallenge: 'max_jumps'
        },
        estimatedJumps: 4,
        estimatedTimeMs: 4200
      };
    }
  },

  // =========================================================================
  // PERIOD 3 PATTERNS (5)
  // =========================================================================
  {
    id: 'tunnel_wall_vault',
    minPeriod: 3,
    families: ['transition_metal', 'post_transition', 'metalloid'],
    width: PORTRAIT_WIDTH,
    height: 480,
    entryX: 115,
    exitX: 425,
    build: (offsetY, rng) => {
      const h = 480;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +432
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(115, entryY, 148),
        platCentered(190, entryY - 98, 132),
        // Central thin divider wall vaultable or tunnelable
        wall(270 + j, offsetY + 180, 150, 18),
        platCentered(365, entryY - 196, 136),
        platCentered(270, entryY - 290, 136),
        platCentered(425, exitY, 148)
      ];
      const particles: Particle[] = [{ x: 180, y: entryY - 134, type: 'tunnel' }];
      const spikes: Spike[] = [{ x: 32, y: entryY - 212, width: 44, height: 16 }];
      return {
        platforms,
        spikes,
        particles,
        flags: { recommendedChallenge: 'max_jumps' },
        estimatedJumps: 4,
        estimatedTimeMs: 4200
      };
    }
  },
  {
    id: 'vertical_tunnel_drop',
    minPeriod: 3,
    families: ['transition_metal', 'metalloid', 'nonmetal_halogen'],
    width: PORTRAIT_WIDTH,
    height: 500,
    entryX: 410,
    exitX: 140,
    build: (offsetY, rng) => {
      const h = 500;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +452
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(410, entryY, 148),
        platCentered(275 + j, entryY - 102, 148),
        platCentered(150, entryY - 204, 142),
        platCentered(300 - j, entryY - 302, 146),
        platCentered(140, exitY, 148)
      ];
      const particles: Particle[] = [{ x: 275 + j, y: entryY - 140, type: 'tunnel' }];
      const spikes: Spike[] = [
        { x: 446, y: entryY - 220, width: 46, height: 16 },
        { x: 448, y: entryY - 318, width: 44, height: 16 }
      ];
      return {
        platforms,
        spikes,
        particles,
        flags: { recommendedChallenge: 'max_jumps' },
        estimatedJumps: 4,
        estimatedTimeMs: 4300
      };
    }
  },
  {
    id: 'phase_spike_corridor',
    minPeriod: 3,
    families: ['nonmetal_halogen', 'post_transition', 'transition_metal'],
    width: PORTRAIT_WIDTH,
    height: 480,
    entryX: 120,
    exitX: 420,
    build: (offsetY, rng) => {
      const h = 480;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +432
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(120, entryY, 148),
        platCentered(280 + j, entryY - 96, 152),
        platCentered(165 - j, entryY - 192, 152),
        platCentered(310 + j, entryY - 288, 150),
        platCentered(420, exitY, 148)
      ];
      const spikes: Spike[] = [
        { x: 262 + j, y: entryY - 112, width: 36, height: 16, phase: 'cyan' },
        { x: 147 - j, y: entryY - 208, width: 36, height: 16, phase: 'magenta' },
        { x: 292 + j, y: entryY - 304, width: 36, height: 16, phase: 'cyan' }
      ];
      return {
        platforms,
        spikes,
        particles: [],
        flags: {
          usesPhase: true,
          phaseTrigger: 'jump',
          recommendedChallenge: 'max_jumps'
        },
        estimatedJumps: 4,
        estimatedTimeMs: 4300
      };
    }
  },
  {
    id: 'rhythm_laser_gate',
    minPeriod: 3,
    families: ['nonmetal_halogen', 'alkali_alkaline_earth', 'noble_gas'],
    width: PORTRAIT_WIDTH,
    height: 500,
    entryX: 270,
    exitX: 270,
    build: (offsetY, rng, floorIndex = 0) => {
      const h = 500;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +452
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 12);
      const platforms: Platform[] = [
        platCentered(270, entryY, 152),
        platCentered(145 + j, entryY - 102, 136),
        platCentered(385 - j, entryY - 204, 136),
        platCentered(175 + j, entryY - 302, 136),
        platCentered(270, exitY, 152)
      ];
      const rhythmLasers: RhythmLaser[] = [
        {
          id: `rl_f${floorIndex}_a`,
          x: 24,
          y: entryY - 152,
          width: 492,
          height: 12,
          periodBeats: 4,
          activeBeats: [0, 1],
          phaseOffsetBeats: 0
        },
        {
          id: `rl_f${floorIndex}_b`,
          x: 24,
          y: entryY - 256,
          width: 492,
          height: 12,
          periodBeats: 4,
          activeBeats: [2, 3],
          phaseOffsetBeats: 0
        }
      ];
      return {
        platforms,
        spikes: [],
        particles: [],
        rhythmLasers,
        flags: { recommendedChallenge: 'hyper_finish' },
        estimatedJumps: 4,
        estimatedTimeMs: 4500
      };
    }
  },
  {
    id: 'horizontal_wrap_shortcut',
    minPeriod: 3,
    families: ['noble_gas', 'alkali_alkaline_earth', 'metalloid'],
    width: PORTRAIT_WIDTH,
    height: 460,
    entryX: 90,
    exitX: 450,
    build: (offsetY, rng) => {
      const h = 460;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +412
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 8);
      const platforms: Platform[] = [
        platCentered(90, entryY, 148),
        // Both wrap-edge and inner stepping stones so either route is cleanly playable
        platCentered(240 + j, entryY - 104, 124),
        platCentered(460, entryY - 104, 128),
        platCentered(320 - j, entryY - 208, 124),
        platCentered(86, entryY - 208, 132),
        platCentered(250 + j, entryY - 300, 128),
        platCentered(450, exitY, 148)
      ];
      const spikes: Spike[] = [{ x: 250, y: entryY - 160, width: 40, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        flags: {
          screenWrap: 'horizontal',
          recommendedChallenge: 'max_jumps'
        },
        estimatedJumps: 4,
        estimatedTimeMs: 3800
      };
    }
  },

  // =========================================================================
  // PERIOD 4 PATTERNS (5)
  // =========================================================================
  {
    id: 'local_gravity_ceiling',
    minPeriod: 4,
    families: ['transition_metal', 'noble_gas', 'lanthanide_actinide'],
    width: PORTRAIT_WIDTH,
    height: 500,
    entryX: 120,
    exitX: 420,
    build: (offsetY, rng) => {
      const h = 500;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +452
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(120, entryY, 148),
        platCentered(265 + j, entryY - 102, 140),
        platCentered(165, entryY - 204, 140),
        platCentered(310 - j, entryY - 302, 140),
        platCentered(420, exitY, 148)
      ];
      const localGravityZones: LocalGravityZone[] = [
        {
          x: 110,
          y: entryY - 280,
          width: 320,
          height: 110,
          gravitySign: -1,
          gravityScale: 0.7
        }
      ];
      const spikes: Spike[] = [{ x: 454, y: entryY - 120, width: 42, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        localGravityZones,
        flags: { recommendedChallenge: 'max_jumps' },
        estimatedJumps: 4,
        estimatedTimeMs: 4400
      };
    }
  },
  {
    id: 'gravity_well_slingshot',
    minPeriod: 4,
    families: ['transition_metal', 'lanthanide_actinide', 'post_transition'],
    width: PORTRAIT_WIDTH,
    height: 520,
    entryX: 410,
    exitX: 130,
    build: (offsetY, rng) => {
      const h = 520;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +472
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 12);
      const platforms: Platform[] = [
        platCentered(410, entryY, 148),
        platCentered(255 + j, entryY - 104, 136),
        platCentered(135, entryY - 210, 136),
        platCentered(285 - j, entryY - 314, 136),
        platCentered(130, exitY, 148)
      ];
      const gravityWells: GravityWell[] = [
        { x: 270, y: entryY - 170, radius: 110, strength: 380, polarity: 'repel' },
        { x: 240, y: entryY - 310, radius: 100, strength: 320, polarity: 'attract' }
      ];
      const spikes: Spike[] = [{ x: 452, y: entryY - 226, width: 44, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        gravityWells,
        flags: { recommendedChallenge: 'hyper_finish' },
        estimatedJumps: 4,
        estimatedTimeMs: 4500
      };
    }
  },
  {
    id: 'liquid_plasma_bounce',
    minPeriod: 4,
    families: ['alkali_alkaline_earth', 'noble_gas', 'post_transition'],
    width: PORTRAIT_WIDTH,
    height: 520,
    entryX: 120,
    exitX: 410,
    build: (offsetY, rng) => {
      const h = 520;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +472
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(120, entryY, 148),
        platCentered(275 + j, entryY - 106, 140, { matterState: 'plasma' }),
        platCentered(145 - j, entryY - 214, 136, { matterState: 'liquid' }),
        platCentered(300 + j, entryY - 318, 140, { matterState: 'plasma' }),
        platCentered(410, exitY, 148)
      ];
      const spikes: Spike[] = [{ x: 28, y: entryY - 122, width: 42, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        flags: { recommendedChallenge: 'hyper_finish' },
        estimatedJumps: 3,
        estimatedTimeMs: 4000
      };
    }
  },
  {
    id: 'clone_plate_elevator',
    minPeriod: 4,
    families: ['metalloid', 'post_transition', 'transition_metal'],
    width: PORTRAIT_WIDTH,
    height: 520,
    entryX: 120,
    exitX: 410,
    build: (offsetY, rng, floorIndex = 0) => {
      const h = 520;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +472
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 8);
      const gateId = `gate_f${floorIndex}`;
      const platforms: Platform[] = [
        platCentered(120, entryY, 148),
        platCentered(265, entryY - 104, 152),
        platCentered(150 + j, entryY - 212, 134, {
          movesTo: { x: 230 + j, y: entryY - 212, time: 2200 }
        }),
        platCentered(300, entryY - 314, 144),
        platCentered(410, exitY, 148)
      ];
      const particles: Particle[] = [{ x: 185, y: entryY - 140, type: 'duplicate' }];
      const pressurePlates: PressurePlate[] = [
        {
          id: `plate_f${floorIndex}`,
          x: 245,
          y: entryY - 114,
          width: 44,
          height: 10,
          targetGateId: gateId,
          requireLock: false
        }
      ];
      const gates: Gate[] = [
        {
          id: gateId,
          x: 325,
          y: exitY - 64,
          width: 16,
          height: 64
        }
      ];
      return {
        platforms,
        spikes: [],
        particles,
        gates,
        pressurePlates,
        flags: {
          allowCloneFusion: true,
          recommendedChallenge: 'max_jumps'
        },
        estimatedJumps: 4,
        estimatedTimeMs: 4700
      };
    }
  },
  {
    id: 'pauli_catapult_shaft',
    minPeriod: 4,
    families: ['alkali_alkaline_earth', 'transition_metal', 'nonmetal_halogen'],
    width: PORTRAIT_WIDTH,
    height: 500,
    entryX: 405,
    exitX: 135,
    build: (offsetY, rng) => {
      const h = 500;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +452
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(405, entryY, 148),
        platCentered(260 + j, entryY - 102, 138),
        wall(48, offsetY + 150, 220),
        platCentered(155, entryY - 204, 134),
        platCentered(285 - j, entryY - 302, 138),
        platCentered(135, exitY, 148)
      ];
      const particles: Particle[] = [{ x: 260 + j, y: entryY - 138, type: 'pauli' }];
      const directionalBumpers: DirectionalBumper[] = [
        { x: 112, y: entryY - 252, radius: 20, angleDeg: -50, speed: 540 }
      ];
      const spikes: Spike[] = [{ x: 452, y: entryY - 220, width: 42, height: 16 }];
      return {
        platforms,
        spikes,
        particles,
        directionalBumpers,
        flags: { recommendedChallenge: 'hyper_finish' },
        estimatedJumps: 4,
        estimatedTimeMs: 4300
      };
    }
  },

  // =========================================================================
  // PERIOD 5-7 PATTERNS (7)
  // =========================================================================
  {
    id: 'decay_rush_tower',
    minPeriod: 5,
    families: ['lanthanide_actinide', 'alkali_alkaline_earth', 'post_transition'],
    width: PORTRAIT_WIDTH,
    height: 520,
    entryX: 120,
    exitX: 420,
    build: (offsetY, rng) => {
      const h = 520;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +472
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 12);
      const platforms: Platform[] = [
        platCentered(120, entryY, 148),
        platCentered(275 + j, entryY - 106, 134, { decayMs: 1100 }),
        platCentered(145 - j, entryY - 212, 134, { decayMs: 1000 }),
        platCentered(305 + j, entryY - 314, 134, { decayMs: 950 }),
        platCentered(420, exitY, 148)
      ];
      const spikes: Spike[] = [{ x: 454, y: entryY - 228, width: 42, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        flags: { recommendedChallenge: 'hyper_finish' },
        estimatedJumps: 4,
        estimatedTimeMs: 4100
      };
    }
  },
  {
    id: 'wormhole_vertical_loop',
    minPeriod: 5,
    families: ['lanthanide_actinide', 'noble_gas', 'nonmetal_halogen'],
    width: PORTRAIT_WIDTH,
    height: 540,
    entryX: 115,
    exitX: 425,
    build: (offsetY, rng, floorIndex = 0) => {
      const h = 540;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +492
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(115, entryY, 148),
        platCentered(265 + j, entryY - 110, 140),
        platCentered(155, entryY - 220, 138),
        platCentered(300 - j, entryY - 330, 140),
        platCentered(425, exitY, 148)
      ];
      const wormholes: Wormhole[] = [
        {
          id: `wh_f${floorIndex}`,
          inX: 390,
          inY: entryY - 140,
          inNormalAngleDeg: 180,
          outX: 280,
          outY: entryY - 360,
          outNormalAngleDeg: -60
        }
      ];
      const spikes: Spike[] = [{ x: 30, y: entryY - 126, width: 42, height: 16 }];
      return {
        platforms,
        spikes,
        particles: [],
        wormholes,
        flags: { recommendedChallenge: 'hyper_finish' },
        estimatedJumps: 4,
        estimatedTimeMs: 4400
      };
    }
  },
  {
    id: 'broglie_gap_climb',
    minPeriod: 5,
    families: ['metalloid', 'transition_metal', 'lanthanide_actinide'],
    width: PORTRAIT_WIDTH,
    height: 500,
    entryX: 410,
    exitX: 130,
    build: (offsetY, rng) => {
      const h = 500;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +452
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 12);
      const platforms: Platform[] = [
        platCentered(410, entryY, 148),
        platCentered(265 + j, entryY - 102, 136, { ephemeral: true }),
        platCentered(145, entryY - 204, 136, { ephemeral: true }),
        platCentered(285 - j, entryY - 302, 136, { ephemeral: true }),
        platCentered(130, exitY, 148)
      ];
      const particles: Particle[] = [
        { x: 265 + j, y: entryY - 140, type: 'lowGravity', restoresEphemeral: true }
      ];
      const spikes: Spike[] = [{ x: 454, y: entryY - 220, width: 42, height: 16 }];
      return {
        platforms,
        spikes,
        particles,
        flags: { recommendedChallenge: 'max_jumps' },
        estimatedJumps: 4,
        estimatedTimeMs: 4500
      };
    }
  },
  {
    id: 'dilation_collapse_shaft',
    minPeriod: 6,
    families: ['lanthanide_actinide', 'nonmetal_halogen', 'transition_metal'],
    width: PORTRAIT_WIDTH,
    height: 540,
    entryX: 270,
    exitX: 270,
    build: (offsetY, rng, floorIndex = 0) => {
      const h = 540;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +492
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 12);
      const platforms: Platform[] = [
        platCentered(270, entryY, 152),
        platCentered(145 + j, entryY - 110, 136),
        platCentered(385 - j, entryY - 220, 136),
        platCentered(175 + j, entryY - 330, 136),
        platCentered(270, exitY, 152)
      ];
      const particles: Particle[] = [{ x: 145 + j, y: entryY - 146, type: 'timeDilation' }];
      const rhythmLasers: RhythmLaser[] = [
        {
          id: `rl_dil_f${floorIndex}`,
          x: 24,
          y: entryY - 274,
          width: 492,
          height: 12,
          periodBeats: 2,
          activeBeats: [0],
          phaseOffsetBeats: 0
        }
      ];
      return {
        platforms,
        spikes: [],
        particles,
        rhythmLasers,
        flags: {
          collapse: { speedY: 16, delayMs: 4500 },
          recommendedChallenge: 'hyper_finish'
        },
        estimatedJumps: 4,
        estimatedTimeMs: 4600
      };
    }
  },
  {
    id: 'cosmic_chase_sprint',
    minPeriod: 6,
    families: ['alkali_alkaline_earth', 'lanthanide_actinide', 'nonmetal_halogen'],
    width: PORTRAIT_WIDTH,
    height: 520,
    entryX: 115,
    exitX: 425,
    build: (offsetY, rng) => {
      const h = 520;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +472
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 12);
      const platforms: Platform[] = [
        platCentered(115, entryY, 148),
        platCentered(285 + j, entryY - 106, 142),
        platCentered(150 - j, entryY - 212, 142),
        platCentered(310 + j, entryY - 314, 142),
        platCentered(425, exitY, 148)
      ];
      const particles: Particle[] = [{ x: 285 + j, y: entryY - 142, type: 'speed' }];
      const spikes: Spike[] = [{ x: 28, y: entryY - 122, width: 42, height: 16 }];
      return {
        platforms,
        spikes,
        particles,
        flags: {
          cosmicClone: { delayMs: 1400, startAfterMs: 1200 },
          recommendedChallenge: 'hyper_finish'
        },
        estimatedJumps: 4,
        estimatedTimeMs: 4100
      };
    }
  },
  {
    id: 'schrodinger_bridge_floor',
    minPeriod: 6,
    families: ['lanthanide_actinide', 'metalloid', 'noble_gas'],
    width: PORTRAIT_WIDTH,
    height: 520,
    entryX: 415,
    exitX: 125,
    build: (offsetY, rng) => {
      const h = 520;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +472
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(415, entryY, 148),
        platCentered(270 + j, entryY - 106, 142, {
          superposition: {
            altX: 170 + j,
            altY: entryY - 106,
            periodMs: 2600,
            lockDurationMs: 1200
          }
        }),
        platCentered(155, entryY - 212, 140),
        platCentered(295 - j, entryY - 314, 142, {
          superposition: {
            altX: 195 - j,
            altY: entryY - 314,
            periodMs: 2600,
            lockDurationMs: 1200
          }
        }),
        platCentered(125, exitY, 148)
      ];
      const observerBeams: ObserverBeam[] = [
        {
          x: 270,
          y: offsetY + 180,
          sweepAngleDeg: 70,
          speedDegPerSec: 36,
          range: 260
        }
      ];
      return {
        platforms,
        spikes: [],
        particles: [],
        observerBeams,
        flags: { recommendedChallenge: 'max_jumps' },
        estimatedJumps: 4,
        estimatedTimeMs: 4800
      };
    }
  },
  {
    id: 'conservation_bait_run',
    minPeriod: 6,
    families: ['post_transition', 'lanthanide_actinide', 'nonmetal_halogen'],
    width: PORTRAIT_WIDTH,
    height: 540,
    entryX: 120,
    exitX: 420,
    build: (offsetY, rng) => {
      const h = 540;
      const entryY = offsetY + h - PATTERN_ENTRY_BOTTOM_OFFSET; // +492
      const exitY = offsetY + PATTERN_EXIT_TOP_OFFSET; // +64
      const j = jitter(rng, 10);
      const platforms: Platform[] = [
        platCentered(120, entryY, 148),
        platCentered(270 + j, entryY - 110, 140),
        platCentered(145 - j, entryY - 220, 140),
        platCentered(300 + j, entryY - 330, 140),
        platCentered(420, exitY, 148)
      ];
      // Tempting off-spine bait particles for conservation ('no_particles') runs
      const particles: Particle[] = [
        { x: 430, y: entryY - 150, type: 'speed' },
        { x: 90, y: entryY - 355, type: 'lowGravity' }
      ];
      const spikes: Spike[] = [
        { x: 454, y: entryY - 122, width: 42, height: 16 },
        { x: 26, y: entryY - 340, width: 42, height: 16 }
      ];
      return {
        platforms,
        spikes,
        particles,
        flags: { recommendedChallenge: 'no_particles' },
        estimatedJumps: 4,
        estimatedTimeMs: 4600
      };
    }
  }
];

export const PORTRAIT_PATTERNS_BY_ID: Readonly<Record<string, PortraitPattern>> =
  Object.fromEntries(PORTRAIT_PATTERNS.map((pattern) => [pattern.id, pattern]));

export function getEligiblePortraitPatterns(period: number): PortraitPattern[] {
  return PORTRAIT_PATTERNS.filter((pattern) => pattern.minPeriod <= period);
}
