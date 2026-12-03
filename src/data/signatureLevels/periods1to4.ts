import type { LevelData } from '../../types';
import { getElementSpectroscopy } from '../spectroscopy';

type SignatureLevelInput = Omit<LevelData, 'id' | 'symbol' | 'atom' | 'period' | 'hue' | 'antiHue'>;

function buildSignatureLevel(z: number, spec: SignatureLevelInput): LevelData {
  const el = getElementSpectroscopy(z);
  return {
    id: String(z),
    symbol: el.symbol,
    atom: el.name,
    period: el.period,
    hue: el.hue,
    antiHue: el.antiHue,
    ...spec
  };
}

/**
 * 20 handcrafted signature levels covering Periods 1 to 4 (Z = 1..36).
 */
export const PERIODS_1_TO_4_SIGNATURE_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // PERIOD 1 — Éveil Cinétique (Z = 1..2)
  // ---------------------------------------------------------------------------
  1: buildSignatureLevel(1, {
    width: 540,
    height: 1700,
    roomCameraMode: 'tower',
    archetype: 'kinetic_awakening',
    explanations: [
      'Act 1: Jump and chain neon wall-bounces to climb the shaft.',
      'Act 2: Land into a Wave-Dash and surge straight to the summit.'
    ],
    player: { position: { x: 100, y: 1588 } },
    door: { x: 440, y: 150 },
    platforms: [
      // Act 1: Base & rhythmic stepping stones
      { x: 20, y: 1620, width: 220, height: 28 },
      { x: 280, y: 1510, width: 170, height: 22 },
      { x: 90, y: 1395, width: 170, height: 22 },
      { x: 300, y: 1280, width: 170, height: 22 },
      // Wall-bounce chimney pair
      { x: 486, y: 980, width: 24, height: 290, kind: 'wall' },
      { x: 30, y: 920, width: 24, height: 280, kind: 'wall' },
      // Mid-tower Wave-Dash terrace
      { x: 110, y: 900, width: 320, height: 24, matterState: 'cryo' },
      // Act 2: Express climb
      { x: 320, y: 785, width: 160, height: 22 },
      { x: 60, y: 670, width: 170, height: 22 },
      { x: 290, y: 555, width: 180, height: 22 },
      { x: 80, y: 440, width: 170, height: 22 },
      { x: 260, y: 325, width: 170, height: 22 },
      // Summit platform
      { x: 320, y: 180, width: 190, height: 26 }
    ],
    spikes: [{ x: 0, y: 1684, width: 540, height: 16 }],
    particles: [{ x: 260, y: 865, type: 'speed' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 7,
      labelEn: 'Reach the summit in 7 jumps or fewer',
      labelFr: 'Atteins le sommet en 7 sauts ou moins'
    },
    parTimeMs: 16000,
    parJumps: 7
  }),

  2: buildSignatureLevel(2, {
    width: 540,
    height: 1900,
    roomCameraMode: 'tower',
    noblePlayground: true,
    archetype: 'noble_gas_ascent',
    explanations: [
      'Helium Noble Playground: zero spikes, pure vertical flow.',
      'Ride gas updrafts, rebound off neon walls, and chain 45° bumpers.'
    ],
    player: { position: { x: 90, y: 1788 } },
    door: { x: 440, y: 130 },
    platforms: [
      { x: 20, y: 1820, width: 500, height: 32 },
      // Gas updraft columns
      { x: 340, y: 1460, width: 130, height: 320, matterState: 'gas' },
      { x: 60, y: 1080, width: 130, height: 340, matterState: 'gas' },
      { x: 350, y: 660, width: 130, height: 340, matterState: 'gas' },
      // Neon bounce walls
      { x: 24, y: 1380, width: 24, height: 320, kind: 'wall' },
      { x: 492, y: 960, width: 24, height: 340, kind: 'wall' },
      { x: 24, y: 520, width: 24, height: 320, kind: 'wall' },
      // Intermediate rest & guide ledges
      { x: 180, y: 1430, width: 120, height: 20 },
      { x: 230, y: 1040, width: 120, height: 20 },
      { x: 180, y: 630, width: 120, height: 20 },
      { x: 140, y: 360, width: 140, height: 20 },
      // Summit
      { x: 330, y: 160, width: 180, height: 26 }
    ],
    directionalBumpers: [
      { x: 240, y: 1680, radius: 24, angleDeg: -45, speed: 580 },
      { x: 420, y: 1340, radius: 24, angleDeg: -135, speed: 600 },
      { x: 140, y: 960, radius: 24, angleDeg: -45, speed: 600 },
      { x: 410, y: 540, radius: 24, angleDeg: -135, speed: 600 },
      { x: 220, y: 270, radius: 24, angleDeg: -45, speed: 580 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Cross the portal in HYPER coherence',
      labelFr: 'Franchis le portail en cohérence HYPER'
    },
    parTimeMs: 14000,
    parJumps: 4
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 2 — Superposition, Phases & Bumpers (Z = 3..10)
  // ---------------------------------------------------------------------------
  3: buildSignatureLevel(3, {
    width: 540,
    height: 2000,
    roomCameraMode: 'tower',
    archetype: 'neon_chimney',
    explanations: [
      'Climb the neon chimney with rhythmic wall-bounces.',
      'Avoid the spiked wall bands and lock the mid-tower checkpoint.'
    ],
    player: { position: { x: 270, y: 1888 } },
    door: { x: 270, y: 140 },
    checkpoints: [{ x: 270, y: 1008 }],
    platforms: [
      { x: 160, y: 1920, width: 220, height: 28 },
      // Lower chimney walls
      { x: 96, y: 1560, width: 24, height: 290, kind: 'wall' },
      { x: 420, y: 1460, width: 24, height: 310, kind: 'wall' },
      { x: 96, y: 1120, width: 24, height: 280, kind: 'wall' },
      { x: 420, y: 1080, width: 24, height: 260, kind: 'wall' },
      // Mid checkpoint terrace
      { x: 180, y: 1040, width: 180, height: 24 },
      // Upper chimney walls
      { x: 96, y: 660, width: 24, height: 290, kind: 'wall' },
      { x: 420, y: 560, width: 24, height: 300, kind: 'wall' },
      { x: 96, y: 240, width: 24, height: 290, kind: 'wall' },
      { x: 420, y: 220, width: 24, height: 240, kind: 'wall' },
      // Summit
      { x: 170, y: 170, width: 200, height: 26 }
    ],
    spikes: [
      { x: 0, y: 1984, width: 540, height: 16 },
      { x: 96, y: 1430, width: 24, height: 100 },
      { x: 420, y: 1360, width: 24, height: 80 },
      { x: 96, y: 540, width: 24, height: 95 },
      { x: 420, y: 470, width: 24, height: 70 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Never touch the ground after your first jump',
      labelFr: 'Ne touche plus le sol après ton premier saut'
    },
    parTimeMs: 18000,
    parJumps: 6
  }),

  4: buildSignatureLevel(4, {
    width: 540,
    height: 2100,
    roomCameraMode: 'tower',
    archetype: 'surgical_drop',
    explanations: [
      'Plunge down the shaft using Dive (↓) to thread narrow gaps.',
      'Chain Wave-Dash landings across the Cryo shelves.'
    ],
    player: { position: { x: 100, y: 108 } },
    door: { x: 440, y: 1910 },
    platforms: [
      { x: 20, y: 140, width: 220, height: 24 },
      { x: 240, y: 360, width: 260, height: 22, matterState: 'cryo' },
      { x: 40, y: 610, width: 260, height: 22, matterState: 'cryo' },
      { x: 240, y: 870, width: 260, height: 22, matterState: 'cryo' },
      { x: 40, y: 1140, width: 260, height: 22, matterState: 'cryo' },
      { x: 240, y: 1410, width: 260, height: 22, matterState: 'cryo' },
      { x: 40, y: 1670, width: 260, height: 22, matterState: 'cryo' },
      // Bottom goal floor
      { x: 260, y: 1940, width: 260, height: 28 }
    ],
    spikes: [
      { x: 440, y: 342, width: 60, height: 18 },
      { x: 40, y: 592, width: 60, height: 18 },
      { x: 440, y: 852, width: 60, height: 18 },
      { x: 40, y: 1122, width: 60, height: 18 },
      { x: 440, y: 1392, width: 60, height: 18 },
      { x: 40, y: 1652, width: 60, height: 18 },
      { x: 0, y: 2084, width: 540, height: 16 }
    ],
    particles: [
      { x: 330, y: 325, type: 'speed' },
      { x: 180, y: 1105, type: 'speed' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Complete the descent in 3 jumps or fewer',
      labelFr: 'Termine la descente en 3 sauts ou moins'
    },
    parTimeMs: 14000,
    parJumps: 3
  }),

  6: buildSignatureLevel(6, {
    width: 560,
    height: 1800,
    roomCameraMode: 'tower',
    allowCloneFusion: true,
    archetype: 'super_quanta_rocket',
    explanations: [
      'Duplicate and fuse two clones into Super-Quanta for boosted jump power.',
      'Trigger mid-air Fission ([⚡]) to launch the upper hero onto high ledges.'
    ],
    player: { position: { x: 100, y: 1688 } },
    door: { x: 460, y: 150 },
    platforms: [
      { x: 20, y: 1720, width: 320, height: 28 },
      { x: 260, y: 1550, width: 220, height: 22 },
      { x: 60, y: 1380, width: 220, height: 22 },
      { x: 280, y: 1200, width: 220, height: 22 },
      { x: 60, y: 1020, width: 220, height: 22 },
      { x: 280, y: 840, width: 220, height: 22 },
      { x: 60, y: 660, width: 220, height: 22 },
      { x: 280, y: 480, width: 220, height: 22 },
      { x: 120, y: 320, width: 190, height: 22 },
      // Summit
      { x: 350, y: 180, width: 190, height: 26 }
    ],
    spikes: [
      { x: 0, y: 1784, width: 560, height: 16 },
      { x: 430, y: 1182, width: 50, height: 18 },
      { x: 60, y: 642, width: 50, height: 18 }
    ],
    particles: [
      { x: 220, y: 1688, type: 'duplicate' },
      { x: 170, y: 988, type: 'duplicate' }
    ],
    quantumChallenge: {
      kind: 'max_switches',
      target: 2,
      labelEn: 'Reach the summit with 2 clone switches or fewer',
      labelFr: 'Atteins le sommet en 2 bascules de clone ou moins'
    },
    parTimeMs: 17000,
    parJumps: 8
  }),

  8: buildSignatureLevel(8, {
    width: 540,
    height: 1900,
    roomCameraMode: 'tower',
    archetype: 'phase_beat',
    explanations: [
      'Every jump flips global phase between Cyan and Magenta.',
      'Time each leap so the next platform materializes right under your feet.'
    ],
    player: { position: { x: 110, y: 1788 } },
    door: { x: 430, y: 150 },
    platforms: [
      { x: 30, y: 1820, width: 200, height: 28 },
      { x: 270, y: 1705, width: 180, height: 22, phase: 'magenta' },
      { x: 80, y: 1590, width: 180, height: 22, phase: 'cyan' },
      { x: 270, y: 1475, width: 180, height: 22, phase: 'magenta' },
      { x: 80, y: 1360, width: 180, height: 22, phase: 'cyan' },
      { x: 270, y: 1245, width: 180, height: 22, phase: 'magenta' },
      { x: 170, y: 1125, width: 200, height: 22 },
      { x: 70, y: 1010, width: 180, height: 22, phase: 'cyan' },
      { x: 280, y: 895, width: 180, height: 22, phase: 'magenta' },
      { x: 70, y: 780, width: 180, height: 22, phase: 'cyan' },
      { x: 280, y: 665, width: 180, height: 22, phase: 'magenta' },
      { x: 70, y: 550, width: 180, height: 22, phase: 'cyan' },
      { x: 280, y: 435, width: 180, height: 22, phase: 'magenta' },
      { x: 110, y: 315, width: 180, height: 22, phase: 'cyan' },
      { x: 330, y: 180, width: 180, height: 26 }
    ],
    spikes: [{ x: 0, y: 1884, width: 540, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the phase climb in HYPER coherence',
      labelFr: 'Termine la montée en cohérence HYPER'
    },
    parTimeMs: 17000,
    parJumps: 14
  }),

  9: buildSignatureLevel(9, {
    width: 560,
    height: 1040,
    roomCameraMode: 'fit',
    archetype: 'no_jumping_allowed',
    explanations: [
      'Every Cryo floor is Cyan — jumping flips phase and erases the entire room!',
      'Slide off edges and use Dive (↓) to reach the exit without ever jumping.'
    ],
    player: { position: { x: 90, y: 88 } },
    door: { x: 470, y: 930 },
    platforms: [
      { x: 20, y: 120, width: 250, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 220, y: 260, width: 310, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 30, y: 400, width: 290, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 240, y: 540, width: 290, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 30, y: 680, width: 290, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 220, y: 820, width: 220, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 340, y: 960, width: 200, height: 26, phase: 'cyan', matterState: 'cryo' }
    ],
    spikes: [
      { x: 470, y: 242, width: 60, height: 18 },
      { x: 30, y: 382, width: 60, height: 18 },
      { x: 470, y: 522, width: 60, height: 18 },
      { x: 30, y: 662, width: 60, height: 18 },
      { x: 0, y: 1024, width: 560, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Clear the room with ZERO jumps',
      labelFr: 'Termine la salle avec ZÉRO saut'
    },
    parTimeMs: 9000,
    parJumps: 0
  }),

  10: buildSignatureLevel(10, {
    width: 540,
    height: 2000,
    roomCameraMode: 'tower',
    noblePlayground: true,
    phaseTrigger: 'wall',
    archetype: 'synthwave_pinball',
    explanations: [
      'Neon Noble Playground: zero spikes, wall-bounces toggle Cyan ↔ Magenta.',
      'Ricochet across 45° pinball bumpers to ride the vertical table to the top!'
    ],
    player: { position: { x: 90, y: 1888 } },
    door: { x: 440, y: 130 },
    platforms: [
      { x: 20, y: 1920, width: 500, height: 30 },
      // Side pinball rails
      { x: 20, y: 1450, width: 22, height: 360, kind: 'wall' },
      { x: 498, y: 1120, width: 22, height: 360, kind: 'wall' },
      { x: 20, y: 740, width: 22, height: 360, kind: 'wall' },
      { x: 498, y: 360, width: 22, height: 360, kind: 'wall' },
      // Phase pinball shelves
      { x: 260, y: 1680, width: 190, height: 20, phase: 'cyan' },
      { x: 80, y: 1440, width: 190, height: 20, phase: 'magenta' },
      { x: 270, y: 1190, width: 190, height: 20, phase: 'cyan' },
      { x: 80, y: 940, width: 190, height: 20, phase: 'magenta' },
      { x: 270, y: 690, width: 190, height: 20, phase: 'cyan' },
      { x: 90, y: 440, width: 190, height: 20, phase: 'magenta' },
      // Summit
      { x: 330, y: 160, width: 180, height: 26 }
    ],
    directionalBumpers: [
      { x: 220, y: 1790, radius: 24, angleDeg: -45, speed: 620 },
      { x: 430, y: 1560, radius: 24, angleDeg: -135, speed: 620 },
      { x: 120, y: 1310, radius: 24, angleDeg: -45, speed: 620 },
      { x: 430, y: 1060, radius: 24, angleDeg: -135, speed: 620 },
      { x: 120, y: 810, radius: 24, angleDeg: -45, speed: 620 },
      { x: 430, y: 560, radius: 24, angleDeg: -135, speed: 620 },
      { x: 230, y: 300, radius: 24, angleDeg: -45, speed: 600 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the pinball ascent in HYPER coherence',
      labelFr: 'Termine le flipper en cohérence HYPER'
    },
    parTimeMs: 15000,
    parJumps: 4
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 3 — Tunnel, Tore, Lasers BPM & Gravité Locale (Z = 11..18)
  // ---------------------------------------------------------------------------
  11: buildSignatureLevel(11, {
    width: 540,
    height: 1800,
    roomCameraMode: 'tower',
    archetype: 'phantom_spikes',
    explanations: [
      'Phase-shifted spikes are intangible when out of phase!',
      'Sprint straight through Magenta spikes while Cyan, then jump at the edge.'
    ],
    player: { position: { x: 80, y: 1688 } },
    door: { x: 440, y: 150 },
    platforms: [
      { x: 20, y: 1720, width: 460, height: 26 },
      { x: 60, y: 1600, width: 440, height: 22 },
      { x: 20, y: 1480, width: 440, height: 22 },
      { x: 80, y: 1360, width: 420, height: 22 },
      { x: 20, y: 1240, width: 440, height: 22 },
      { x: 80, y: 1120, width: 420, height: 22 },
      { x: 20, y: 1000, width: 440, height: 22 },
      { x: 80, y: 880, width: 420, height: 22 },
      { x: 20, y: 760, width: 440, height: 22 },
      { x: 80, y: 640, width: 420, height: 22 },
      { x: 20, y: 520, width: 440, height: 22 },
      { x: 80, y: 400, width: 420, height: 22 },
      { x: 20, y: 280, width: 320, height: 22 },
      { x: 330, y: 180, width: 180, height: 26 }
    ],
    spikes: [
      { x: 180, y: 1702, width: 140, height: 18, phase: 'magenta' },
      { x: 220, y: 1582, width: 140, height: 18, phase: 'cyan' },
      { x: 180, y: 1462, width: 140, height: 18, phase: 'magenta' },
      { x: 220, y: 1342, width: 140, height: 18, phase: 'cyan' },
      { x: 180, y: 1222, width: 140, height: 18, phase: 'magenta' },
      { x: 220, y: 1102, width: 140, height: 18, phase: 'cyan' },
      { x: 180, y: 982, width: 140, height: 18, phase: 'magenta' },
      { x: 220, y: 862, width: 140, height: 18, phase: 'cyan' },
      { x: 180, y: 742, width: 140, height: 18, phase: 'magenta' },
      { x: 220, y: 622, width: 140, height: 18, phase: 'cyan' },
      { x: 180, y: 502, width: 140, height: 18, phase: 'magenta' },
      { x: 220, y: 382, width: 140, height: 18, phase: 'cyan' },
      { x: 0, y: 1784, width: 540, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Master the phantom spikes in 5 jumps or fewer',
      labelFr: 'Traverse les piques fantômes en 5 sauts ou moins'
    },
    parTimeMs: 18000,
    parJumps: 5
  }),

  12: buildSignatureLevel(12, {
    width: 580,
    height: 960,
    roomCameraMode: 'fit',
    archetype: 'momentum_conservation',
    explanations: [
      'Build top speed on the Cryo ramp with a Wave-Dash.',
      'Grab the Tunnel orb and phase straight through the barrier across the chasm!'
    ],
    player: { position: { x: 80, y: 268 } },
    door: { x: 500, y: 610 },
    platforms: [
      // Cryo launch ramp
      { x: 20, y: 300, width: 200, height: 22, matterState: 'cryo' },
      { x: 150, y: 450, width: 170, height: 22, matterState: 'cryo' },
      { x: 20, y: 600, width: 320, height: 24, matterState: 'cryo' },
      // Thin barrier wall to tunnel through
      { x: 350, y: 460, width: 20, height: 180 },
      // Far landing platform across the chasm
      { x: 410, y: 640, width: 150, height: 26 }
    ],
    spikes: [{ x: 0, y: 944, width: 580, height: 16 }],
    particles: [
      { x: 230, y: 418, type: 'speed' },
      { x: 300, y: 568, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 2,
      labelEn: 'Cross the chasm in 2 jumps or fewer',
      labelFr: 'Franchis le gouffre en 2 sauts ou moins'
    },
    parTimeMs: 9000,
    parJumps: 2
  }),

  14: buildSignatureLevel(14, {
    width: 540,
    height: 2000,
    roomCameraMode: 'tower',
    archetype: 'double_wall_vertical_tunnel',
    explanations: [
      'Act 1: Chain two horizontal Tunnel phases with the orb between both thin walls.',
      'Act 2: Dive-Tunnel vertically through two stacked quantum floors.'
    ],
    player: { position: { x: 70, y: 148 } },
    door: { x: 440, y: 1850 },
    checkpoints: [{ x: 270, y: 868 }],
    platforms: [
      // Act 1: Double thin wall runway
      { x: 20, y: 180, width: 480, height: 24 },
      { x: 200, y: 60, width: 20, height: 120 },
      { x: 320, y: 60, width: 20, height: 120 },
      // Descent steps to checkpoint
      { x: 340, y: 420, width: 170, height: 22 },
      { x: 80, y: 650, width: 220, height: 22 },
      // Mid checkpoint platform
      { x: 160, y: 900, width: 220, height: 24 },
      // Act 2: Vertical Dive-Tunnel shaft
      { x: 120, y: 1120, width: 300, height: 20 },
      { x: 120, y: 1280, width: 300, height: 20 },
      { x: 120, y: 1580, width: 220, height: 22 },
      // Bottom goal floor
      { x: 280, y: 1880, width: 230, height: 26 }
    ],
    spikes: [
      { x: 20, y: 1102, width: 90, height: 18 },
      { x: 430, y: 1102, width: 90, height: 18 },
      { x: 0, y: 1984, width: 540, height: 16 }
    ],
    particles: [
      { x: 145, y: 148, type: 'tunnel' },
      { x: 270, y: 148, type: 'tunnel' },
      { x: 270, y: 1030, type: 'tunnel' },
      { x: 270, y: 1210, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the double tunnel in HYPER coherence',
      labelFr: 'Termine le double tunnel en cohérence HYPER'
    },
    parTimeMs: 17000,
    parJumps: 4
  }),

  15: buildSignatureLevel(15, {
    width: 540,
    height: 2000,
    roomCameraMode: 'tower',
    archetype: 'rhythm_laser_tower',
    explanations: [
      'Rhythm Lasers pulse in exact sync with the soundtrack BPM.',
      'Watch the telegraph flicker and climb on the off-beats!'
    ],
    player: { position: { x: 90, y: 1888 } },
    door: { x: 440, y: 140 },
    checkpoints: [{ x: 270, y: 988 }],
    platforms: [
      { x: 20, y: 1920, width: 220, height: 28 },
      { x: 270, y: 1800, width: 200, height: 22 },
      { x: 60, y: 1680, width: 200, height: 22 },
      { x: 270, y: 1560, width: 200, height: 22 },
      { x: 60, y: 1440, width: 200, height: 22 },
      { x: 270, y: 1320, width: 200, height: 22 },
      { x: 80, y: 1180, width: 200, height: 22 },
      // Checkpoint terrace
      { x: 170, y: 1020, width: 200, height: 24 },
      // Upper half
      { x: 60, y: 890, width: 200, height: 22 },
      { x: 270, y: 765, width: 200, height: 22 },
      { x: 60, y: 640, width: 200, height: 22 },
      { x: 270, y: 515, width: 200, height: 22 },
      { x: 80, y: 390, width: 200, height: 22 },
      { x: 260, y: 275, width: 170, height: 22 },
      // Summit
      { x: 330, y: 170, width: 180, height: 26 }
    ],
    rhythmLasers: [
      { id: 'laser-p-1', x: 20, y: 1620, width: 500, height: 14, periodBeats: 2, activeBeats: [0] },
      { id: 'laser-p-2', x: 20, y: 1380, width: 500, height: 14, periodBeats: 2, activeBeats: [1] },
      {
        id: 'laser-p-3',
        x: 20,
        y: 1120,
        width: 500,
        height: 14,
        periodBeats: 4,
        activeBeats: [0, 2]
      },
      { id: 'laser-p-4', x: 20, y: 825, width: 500, height: 14, periodBeats: 2, activeBeats: [0] },
      { id: 'laser-p-5', x: 20, y: 575, width: 500, height: 14, periodBeats: 2, activeBeats: [1] },
      {
        id: 'laser-p-6',
        x: 20,
        y: 330,
        width: 500,
        height: 14,
        periodBeats: 4,
        activeBeats: [1, 3]
      }
    ],
    spikes: [{ x: 0, y: 1984, width: 540, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Beat the laser pulse in HYPER coherence',
      labelFr: 'Surpasse les lasers BPM en cohérence HYPER'
    },
    parTimeMs: 19000,
    parJumps: 13
  }),

  17: buildSignatureLevel(17, {
    width: 540,
    height: 920,
    roomCameraMode: 'fit',
    screenWrap: 'horizontal',
    archetype: 'door_behind_back',
    explanations: [
      'The portal sits just 70 px behind you — blocked by a solid wall.',
      'Horizontal Torus is active: sprint right through the screen edge to wrap around!'
    ],
    player: { position: { x: 150, y: 748 } },
    door: { x: 70, y: 750 },
    platforms: [
      // Left portal alcove + wall separating spawn from door
      { x: 0, y: 780, width: 540, height: 28 },
      { x: 108, y: 540, width: 22, height: 240 },
      // Optional upper wrap shortcut
      { x: 230, y: 660, width: 140, height: 20 },
      { x: 400, y: 560, width: 140, height: 20 },
      { x: 0, y: 560, width: 108, height: 20 }
    ],
    spikes: [
      { x: 270, y: 762, width: 70, height: 18 },
      { x: 430, y: 762, width: 60, height: 18 }
    ],
    particles: [{ x: 300, y: 628, type: 'speed' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Wrap around to the door in 3 jumps or fewer',
      labelFr: 'Boucle vers la porte en 3 sauts ou moins'
    },
    parTimeMs: 7500,
    parJumps: 3
  }),

  18: buildSignatureLevel(18, {
    width: 540,
    height: 980,
    roomCameraMode: 'fit',
    screenWrap: 'vertical',
    noblePlayground: true,
    archetype: 'infinite_drop_icebreaker',
    explanations: [
      'Argon Vertical Torus: drop into the central shaft to loop endlessly.',
      'Build speed past 700 px/s to shatter the cracked Cryo floor above the portal!'
    ],
    player: { position: { x: 100, y: 168 } },
    door: { x: 270, y: 870 },
    platforms: [
      // Starting ledge & opposite guide ledge
      { x: 20, y: 200, width: 170, height: 24 },
      { x: 350, y: 200, width: 170, height: 24 },
      // Side chute walls framing the vertical wrap shaft
      { x: 180, y: 224, width: 20, height: 460 },
      { x: 340, y: 224, width: 20, height: 460 },
      // Cracked ice floor requiring >= 700 px/s vertical impact
      {
        x: 200,
        y: 660,
        width: 140,
        height: 22,
        cracked: true,
        crackedMinVy: 700,
        matterState: 'cryo'
      },
      // Goal chamber floor
      { x: 160, y: 900, width: 220, height: 28 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Shatter the ice floor with ZERO jumps',
      labelFr: 'Brise le plancher de glace avec ZÉRO saut'
    },
    parTimeMs: 8000,
    parJumps: 0
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 4 — Clones, Intrication, Gravité Locale & Fluides (Z = 19..36)
  // ---------------------------------------------------------------------------
  19: buildSignatureLevel(19, {
    width: 540,
    height: 2100,
    roomCameraMode: 'tower',
    archetype: 'gravity_mirror',
    explanations: [
      'Local Gravity Zones flip gravity upside-down inside their glowing fields.',
      'Walk along inverted ceilings and transition back to normal gravity at each floor.'
    ],
    player: { position: { x: 90, y: 1988 } },
    door: { x: 440, y: 150 },
    checkpoints: [{ x: 270, y: 1068 }],
    platforms: [
      // Floor 1 (+g)
      { x: 20, y: 2020, width: 260, height: 28 },
      { x: 300, y: 1900, width: 200, height: 22 },
      // Floor 2 (-g ceiling corridor)
      { x: 60, y: 1560, width: 420, height: 24 },
      // Floor 3 (+g transition)
      { x: 40, y: 1440, width: 220, height: 22 },
      { x: 290, y: 1320, width: 200, height: 22 },
      { x: 80, y: 1200, width: 200, height: 22 },
      // Mid checkpoint (+g)
      { x: 170, y: 1100, width: 200, height: 24 },
      // Floor 4 (-g ceiling corridor)
      { x: 60, y: 740, width: 420, height: 24 },
      // Floor 5 (+g summit ascent)
      { x: 280, y: 620, width: 200, height: 22 },
      { x: 70, y: 500, width: 200, height: 22 },
      { x: 260, y: 380, width: 200, height: 22 },
      { x: 100, y: 270, width: 180, height: 22 },
      { x: 330, y: 180, width: 180, height: 26 }
    ],
    localGravityZones: [
      { x: 40, y: 1584, width: 460, height: 290, gravitySign: -1, gravityScale: 1 },
      { x: 40, y: 764, width: 460, height: 310, gravitySign: -1, gravityScale: 1 }
    ],
    spikes: [
      { x: 220, y: 1584, width: 80, height: 18 },
      { x: 220, y: 764, width: 80, height: 18 },
      { x: 0, y: 2084, width: 540, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Ascend the gravity mirror in 6 jumps or fewer',
      labelFr: 'Gravis le miroir de gravité en 6 sauts ou moins'
    },
    parTimeMs: 19000,
    parJumps: 6
  }),

  22: buildSignatureLevel(22, {
    width: 540,
    height: 1900,
    roomCameraMode: 'tower',
    phaseTrigger: 'dive',
    archetype: 'dive_phase',
    explanations: [
      'Jumping does NOT change phase here — only Dive (↓) flips Cyan ↔ Magenta!',
      'Jump freely, then tap Dive mid-air to materialize the next platform.'
    ],
    player: { position: { x: 100, y: 1788 } },
    door: { x: 440, y: 150 },
    platforms: [
      { x: 20, y: 1820, width: 220, height: 28 },
      { x: 270, y: 1705, width: 190, height: 22, phase: 'cyan' },
      { x: 70, y: 1590, width: 190, height: 22, phase: 'magenta' },
      { x: 270, y: 1475, width: 190, height: 22, phase: 'magenta' },
      { x: 70, y: 1360, width: 190, height: 22, phase: 'cyan' },
      { x: 270, y: 1245, width: 190, height: 22, phase: 'cyan' },
      { x: 160, y: 1125, width: 220, height: 22 },
      { x: 70, y: 1005, width: 190, height: 22, phase: 'magenta' },
      { x: 270, y: 885, width: 190, height: 22, phase: 'cyan' },
      { x: 70, y: 765, width: 190, height: 22, phase: 'magenta' },
      { x: 270, y: 645, width: 190, height: 22, phase: 'cyan' },
      { x: 70, y: 525, width: 190, height: 22, phase: 'magenta' },
      { x: 270, y: 405, width: 190, height: 22, phase: 'cyan' },
      { x: 100, y: 290, width: 180, height: 22, phase: 'magenta' },
      { x: 330, y: 180, width: 180, height: 26 }
    ],
    spikes: [{ x: 0, y: 1884, width: 540, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Master Dive-Phase in HYPER coherence',
      labelFr: 'Maîtrise la phase au plongeon en HYPER'
    },
    parTimeMs: 17000,
    parJumps: 12
  }),

  26: buildSignatureLevel(26, {
    width: 580,
    height: 980,
    roomCameraMode: 'fit',
    archetype: 'pauli_billiards',
    explanations: [
      'Duplicate a clone, then grab the Pauli shockwave orb.',
      'Blast your passive clone onto the locked pressure plate to open the upper gate!'
    ],
    player: { position: { x: 80, y: 788 } },
    door: { x: 490, y: 290 },
    platforms: [
      // Ground runway & isolated plate pocket
      { x: 20, y: 820, width: 320, height: 26 },
      { x: 420, y: 820, width: 130, height: 26 },
      // Climbing path to the gated balcony
      { x: 40, y: 695, width: 170, height: 22 },
      { x: 240, y: 575, width: 170, height: 22 },
      { x: 60, y: 455, width: 170, height: 22 },
      // Upper goal balcony
      { x: 250, y: 320, width: 300, height: 26 }
    ],
    gates: [{ id: 'gate-fe-1', x: 380, y: 180, width: 22, height: 140 }],
    pressurePlates: [
      {
        id: 'plate-fe-1',
        x: 450,
        y: 804,
        width: 72,
        height: 16,
        targetGateId: 'gate-fe-1',
        requireLock: true
      }
    ],
    spikes: [
      { x: 345, y: 944, width: 70, height: 16 },
      { x: 0, y: 964, width: 580, height: 16 }
    ],
    particles: [
      { x: 160, y: 788, type: 'duplicate' },
      { x: 250, y: 788, type: 'pauli' }
    ],
    quantumChallenge: {
      kind: 'max_switches',
      target: 1,
      labelEn: 'Pocket the clone with 1 switch or fewer',
      labelFr: 'Empoche le clone en 1 bascule ou moins'
    },
    parTimeMs: 13000,
    parJumps: 5
  }),

  29: buildSignatureLevel(29, {
    width: 540,
    height: 2200,
    roomCameraMode: 'tower',
    archetype: 'orbital_slingshot',
    explanations: [
      'Attracting Gravity Wells bend your arc; Repelling Wells kick you upward.',
      'Slingshot from orbit to orbit without touching the ground!'
    ],
    player: { position: { x: 90, y: 2088 } },
    door: { x: 440, y: 140 },
    checkpoints: [{ x: 270, y: 1108 }],
    platforms: [
      { x: 20, y: 2120, width: 200, height: 28 },
      { x: 330, y: 1820, width: 150, height: 22 },
      { x: 60, y: 1500, width: 150, height: 22 },
      // Mid checkpoint
      { x: 180, y: 1140, width: 180, height: 24 },
      { x: 340, y: 820, width: 150, height: 22 },
      { x: 60, y: 500, width: 150, height: 22 },
      // Summit
      { x: 330, y: 170, width: 180, height: 26 }
    ],
    gravityWells: [
      { x: 270, y: 1940, radius: 170, strength: 1350, polarity: 'attract' },
      { x: 260, y: 1660, radius: 165, strength: 1400, polarity: 'repel' },
      { x: 270, y: 1320, radius: 175, strength: 1350, polarity: 'attract' },
      { x: 260, y: 980, radius: 170, strength: 1400, polarity: 'repel' },
      { x: 270, y: 660, radius: 175, strength: 1350, polarity: 'attract' },
      { x: 270, y: 340, radius: 170, strength: 1400, polarity: 'repel' }
    ],
    spikes: [{ x: 0, y: 2184, width: 540, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Slingshot to the top without landing after jump 1',
      labelFr: 'Enchaîne les orbites sans toucher le sol après le 1er saut'
    },
    parTimeMs: 18000,
    parJumps: 4
  }),

  35: buildSignatureLevel(35, {
    width: 540,
    height: 2100,
    roomCameraMode: 'tower',
    archetype: 'liquid_plunge',
    explanations: [
      'Dive into Liquid basins to trigger buoyant high-velocity launches.',
      'Bounce off Plasma trampolines to link every vertical chamber.'
    ],
    player: { position: { x: 90, y: 1988 } },
    door: { x: 440, y: 150 },
    checkpoints: [{ x: 270, y: 1088 }],
    platforms: [
      { x: 20, y: 2020, width: 190, height: 26 },
      // Liquid basin 1 & Plasma launcher 1
      { x: 240, y: 1930, width: 170, height: 95, matterState: 'liquid' },
      { x: 60, y: 1640, width: 160, height: 24, matterState: 'plasma' },
      // Liquid basin 2 & Plasma launcher 2
      { x: 290, y: 1360, width: 170, height: 95, matterState: 'liquid' },
      // Checkpoint terrace
      { x: 170, y: 1120, width: 200, height: 24 },
      // Upper liquid + plasma chain
      { x: 50, y: 940, width: 160, height: 24, matterState: 'plasma' },
      { x: 290, y: 690, width: 170, height: 95, matterState: 'liquid' },
      { x: 80, y: 420, width: 160, height: 24, matterState: 'plasma' },
      // Summit
      { x: 330, y: 180, width: 180, height: 26 }
    ],
    spikes: [
      { x: 460, y: 1640, width: 60, height: 18 },
      { x: 20, y: 690, width: 60, height: 18 },
      { x: 0, y: 2084, width: 540, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain liquid and plasma launches in HYPER',
      labelFr: 'Enchaîne fluides et plasmas en cohérence HYPER'
    },
    parTimeMs: 17000,
    parJumps: 5
  }),

  36: buildSignatureLevel(36, {
    width: 620,
    height: 960,
    roomCameraMode: 'fit',
    noblePlayground: true,
    archetype: 'entangled_ballet',
    explanations: [
      'Krypton Noble Playground: zero spikes, inverted-gravity entanglement.',
      'Guide Alpha and Beta simultaneously through mirrored Liquid basins to both portals!'
    ],
    player: { position: { x: 90, y: 788 } },
    door: { x: 530, y: 790 },
    entanglement: {
      mode: 'inverted_gravity',
      betaSpawn: { x: 90, y: 172 },
      portalMode: 'dual',
      betaDoor: { x: 530, y: 170 }
    },
    platforms: [
      // Lower floor for Alpha (+g)
      { x: 20, y: 820, width: 170, height: 26 },
      { x: 220, y: 760, width: 180, height: 86, matterState: 'liquid' },
      { x: 430, y: 820, width: 170, height: 26 },
      // Upper ceiling for Beta (-g)
      { x: 20, y: 114, width: 170, height: 26 },
      { x: 220, y: 114, width: 180, height: 86, matterState: 'liquid' },
      { x: 430, y: 114, width: 170, height: 26 },
      // Central harmony divider
      { x: 250, y: 470, width: 120, height: 20 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Synchronize both twins in 4 jumps or fewer',
      labelFr: 'Synchronise les jumeaux en 4 sauts ou moins'
    },
    parTimeMs: 10000,
    parJumps: 4
  })
};
