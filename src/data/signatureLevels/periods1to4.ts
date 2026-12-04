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
 * 20 handcrafted high-speed 3-act horizontal/diagonal momentum signature levels
 * covering Periods 1 to 4 (Z = 1..36).
 */
export const PERIODS_1_TO_4_SIGNATURE_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // PERIOD 1 — Éveil Cinétique (Z = 1..2)
  // ---------------------------------------------------------------------------
  1: buildSignatureLevel(1, {
    width: 2600,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'kinetic_awakening',
    discoveryBox: {
      enabled: true,
      mechanic: 'Kinetic Momentum',
      hintSteps: ['Sprint & leap across neon ledges', 'Skim Cryo ice to carry full speed']
    },
    explanations: [
      'Act 1: Sprint forward and leap across the kinetic runway at full speed.',
      'Act 2: Skim the Cryo terrace, clear the neon chasm, and surge into the portal.'
    ],
    player: { position: { x: 100, y: 668 } },
    door: { x: 2430, y: 440 },
    platforms: [
      // Act 1: Kinetic climb
      { x: 40, y: 700, width: 210, height: 26 },
      { x: 380, y: 620, width: 150, height: 22 },
      { x: 660, y: 540, width: 145, height: 22 },
      { x: 930, y: 455, width: 210, height: 24, matterState: 'cryo' },
      // Act 2: High-speed plunge & moving glide
      { x: 1290, y: 565, width: 150, height: 22 },
      { x: 1570, y: 665, width: 185, height: 24, matterState: 'cryo' },
      {
        x: 1890,
        y: 590,
        width: 145,
        height: 22,
        movesTo: { y: 550, time: 1800 }
      },
      // Act 3: Final ascent into portal
      { x: 2160, y: 520, width: 135, height: 22 },
      { x: 2350, y: 470, width: 180, height: 26 },
      // Neon rebound framing walls
      { x: 16, y: 440, width: 24, height: 260, kind: 'wall' },
      { x: 2548, y: 220, width: 24, height: 270, kind: 'wall' }
    ],
    spikes: [
      { x: 1340, y: 547, width: 42, height: 18 },
      { x: 0, y: 844, width: 2600, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 9,
      labelEn: 'Reach the portal in 9 jumps or fewer',
      labelFr: 'Atteins le portail en 9 sauts ou moins'
    },
    parTimeMs: 8400,
    parJumps: 7
  }),

  2: buildSignatureLevel(2, {
    width: 2850,
    height: 900,
    roomCameraMode: 'follow',
    noblePlayground: true,
    archetype: 'noble_gas_ascent',
    explanations: [
      'Helium Noble Playground: zero spikes, pure rollercoaster skyway momentum.',
      'Chain gas updrafts, Plasma trampolines, and 45° bumpers across huge gaps!'
    ],
    player: { position: { x: 100, y: 688 } },
    door: { x: 2680, y: 380 },
    platforms: [
      // Act 1: Bumper launch & gas sky climb
      { x: 40, y: 720, width: 220, height: 26 },
      { x: 460, y: 620, width: 150, height: 22 },
      { x: 760, y: 520, width: 155, height: 22, matterState: 'cryo' },
      { x: 1070, y: 430, width: 150, height: 22 },
      // Act 2: Plunge into Plasma trampoline & Cryo valley
      { x: 1370, y: 580, width: 160, height: 24, matterState: 'plasma' },
      { x: 1740, y: 460, width: 165, height: 22, matterState: 'cryo' },
      { x: 2050, y: 590, width: 150, height: 24, matterState: 'plasma' },
      // Act 3: Final skyway summit
      { x: 2380, y: 455, width: 145, height: 22 },
      { x: 2570, y: 410, width: 220, height: 26 },
      // Gas updraft plumes floating over chasms
      { x: 635, y: 360, width: 110, height: 260, matterState: 'gas' },
      { x: 1245, y: 330, width: 110, height: 250, matterState: 'gas' },
      { x: 2235, y: 290, width: 115, height: 260, matterState: 'gas' },
      // Neon framing walls
      { x: 16, y: 440, width: 22, height: 280, kind: 'wall' },
      { x: 2802, y: 180, width: 24, height: 260, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 355, y: 650, radius: 24, angleDeg: -38, speed: 580 },
      { x: 970, y: 470, radius: 24, angleDeg: -36, speed: 580 },
      { x: 1640, y: 470, radius: 24, angleDeg: -32, speed: 560 },
      { x: 2500, y: 415, radius: 24, angleDeg: -36, speed: 570 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Cross the Helium rollercoaster in HYPER coherence',
      labelFr: 'Franchis les montagnes russes Hélium en HYPER'
    },
    parTimeMs: 8800,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 2 — Superposition, Phases & Bumpers (Z = 3..10)
  // ---------------------------------------------------------------------------
  3: buildSignatureLevel(3, {
    width: 2750,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'neon_chimney',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wall-Kick & Flow',
      hintSteps: ['Chain leaps across tight ledges', 'Kick neon walls to keep momentum']
    },
    explanations: [
      'Chain high-speed leaps across tight neon ledges and decaying bridges without stopping.',
      'Lock the mid-course checkpoint, plunge down, and surge up the final gauntlet!'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2580, y: 410 },
    checkpoints: [{ x: 1380, y: 478 }],
    platforms: [
      // Act 1: Tight neon climb + decay bridge
      { x: 40, y: 680, width: 200, height: 26 },
      { x: 370, y: 600, width: 140, height: 22 },
      { x: 640, y: 520, width: 140, height: 22, decayMs: 650 },
      { x: 910, y: 435, width: 145, height: 22 },
      // Act 2: Mid checkpoint terrace + plunge
      { x: 1210, y: 510, width: 260, height: 24 },
      { x: 1610, y: 615, width: 155, height: 22, decayMs: 600 },
      {
        x: 1900,
        y: 550,
        width: 145,
        height: 22,
        movesTo: { y: 515, time: 1700 }
      },
      // Act 3: Crisp climb to portal
      { x: 2180, y: 475, width: 145, height: 22 },
      { x: 2450, y: 440, width: 230, height: 26 },
      // Neon bounce framing walls
      { x: 16, y: 400, width: 24, height: 280, kind: 'wall' },
      { x: 1120, y: 60, width: 22, height: 180, kind: 'wall' },
      { x: 2694, y: 180, width: 24, height: 280, kind: 'wall' }
    ],
    spikes: [
      // Overhead hazard bars guarding lazy high jumps
      { x: 925, y: 245, width: 110, height: 18 },
      { x: 2195, y: 285, width: 110, height: 18 },
      { x: 0, y: 844, width: 2750, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Chain the neon leaps in one clean flow',
      labelFr: 'Enchaîne les sauts néon d’une seule traite'
    },
    parTimeMs: 8800,
    parJumps: 8
  }),

  4: buildSignatureLevel(4, {
    width: 2850,
    height: 900,
    roomCameraMode: 'follow',
    archetype: 'surgical_drop',
    explanations: [
      'Plunge down the Cryo diagonal cascade, grab the Speed orb, and clear the 475px mega-chasm!',
      'Carry your blistering speed across the undulating Cryo valley into the portal.'
    ],
    player: { position: { x: 100, y: 188 } },
    door: { x: 2680, y: 690 },
    platforms: [
      // Act 1: Steep Cryo descent
      { x: 40, y: 220, width: 210, height: 24, matterState: 'cryo' },
      { x: 370, y: 330, width: 175, height: 22, matterState: 'cryo' },
      { x: 670, y: 445, width: 220, height: 24, matterState: 'cryo' },
      // 475px slight-rise speed chasm (impossible without Speed orb!)
      { x: 1365, y: 435, width: 180, height: 22, matterState: 'cryo' },
      // Act 2: Cryo rollercoaster wave
      { x: 1680, y: 550, width: 160, height: 22, matterState: 'cryo' },
      { x: 1965, y: 475, width: 155, height: 22, decayMs: 650, matterState: 'cryo' },
      { x: 2255, y: 595, width: 165, height: 22, matterState: 'cryo' },
      // Act 3: Final plunge finish
      { x: 2540, y: 720, width: 250, height: 26 },
      // Framing walls
      { x: 16, y: 40, width: 22, height: 220, kind: 'wall' },
      { x: 2802, y: 460, width: 24, height: 280, kind: 'wall' }
    ],
    spikes: [
      { x: 1735, y: 532, width: 42, height: 18 },
      { x: 2310, y: 577, width: 42, height: 18 },
      { x: 0, y: 884, width: 2850, height: 16 }
    ],
    particles: [{ x: 800, y: 411, type: 'speed' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Complete the Cryo plunge in 6 jumps or fewer',
      labelFr: 'Termine la descente Cryo en 6 sauts ou moins'
    },
    parTimeMs: 7800,
    parJumps: 5
  }),

  6: buildSignatureLevel(6, {
    width: 2850,
    height: 860,
    roomCameraMode: 'follow',
    allowCloneFusion: true,
    archetype: 'super_quanta_rocket',
    discoveryBox: {
      enabled: true,
      mechanic: 'Clone & Super-Quanta',
      hintSteps: ['Grab Clone orb to lock the gate', 'Press [⚡] to switch or fuse clones']
    },
    explanations: [
      'Grab the Duplicate orb, vault the decaying climb, and lock a clone on the pressure plate!',
      'Fuse clones into Super-Quanta or blaze through the unlocked gate to the portal.'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2680, y: 490 },
    platforms: [
      // Act 1: Clone pickup & rapid decay ascent
      { x: 40, y: 680, width: 240, height: 26 },
      { x: 405, y: 600, width: 150, height: 22, decayMs: 650 },
      { x: 685, y: 520, width: 150, height: 22 },
      { x: 965, y: 440, width: 155, height: 22, decayMs: 650 },
      // Act 2: Plunge onto Carbon plate terrace
      { x: 1255, y: 545, width: 230, height: 24 },
      { x: 1615, y: 485, width: 150, height: 22, matterState: 'cryo' },
      { x: 1895, y: 550, width: 150, height: 22, decayMs: 650 },
      // Act 3: Gated sprint finish
      { x: 2175, y: 520, width: 610, height: 26 },
      { x: 16, y: 400, width: 22, height: 280, kind: 'wall' },
      { x: 2804, y: 260, width: 22, height: 260, kind: 'wall' }
    ],
    gates: [{ id: 'gate-c-1', x: 2440, y: 0, width: 24, height: 520 }],
    pressurePlates: [
      {
        id: 'plate-c-1',
        x: 1330,
        y: 529,
        width: 84,
        height: 16,
        targetGateId: 'gate-c-1',
        requireLock: true
      }
    ],
    spikes: [
      { x: 1630, y: 310, width: 120, height: 18 },
      { x: 0, y: 844, width: 2850, height: 16 }
    ],
    particles: [{ x: 205, y: 646, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 2,
      labelEn: 'Reach the portal with 2 clone switches or fewer',
      labelFr: 'Atteins le portail en 2 bascules de clone ou moins'
    },
    parTimeMs: 9000,
    parJumps: 7
  }),

  8: buildSignatureLevel(8, {
    width: 2800,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'phase_beat',
    discoveryBox: {
      enabled: true,
      mechanic: 'Quantum Phase Shift',
      hintSteps: ['Every jump flips Cyan ↔ Magenta', 'Leap in rhythm to solidify ledges']
    },
    explanations: [
      'Every jump flips global phase between Cyan and Magenta.',
      'Ride the 3-act phase rollercoaster — climb, plunge, and sprint at full speed!'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2630, y: 440 },
    platforms: [
      // Act 1: Rising phase climb
      { x: 40, y: 680, width: 200, height: 26 },
      { x: 365, y: 600, width: 150, height: 22, phase: 'magenta' },
      { x: 645, y: 515, width: 150, height: 22, phase: 'cyan' },
      { x: 925, y: 430, width: 150, height: 22, phase: 'magenta' },
      // Act 2: Phase plunge & valley bounce
      { x: 1215, y: 540, width: 155, height: 22, phase: 'cyan' },
      { x: 1505, y: 640, width: 160, height: 22, phase: 'magenta' },
      { x: 1795, y: 550, width: 155, height: 22, phase: 'cyan' },
      // Act 3: Crisp phase ascent to portal
      { x: 2080, y: 470, width: 150, height: 22, phase: 'magenta' },
      { x: 2350, y: 470, width: 140, height: 22, phase: 'cyan' },
      { x: 2560, y: 470, width: 190, height: 26 },
      { x: 2758, y: 210, width: 22, height: 260, kind: 'wall' }
    ],
    spikes: [
      { x: 1225, y: 522, width: 42, height: 18, phase: 'magenta' },
      { x: 1805, y: 532, width: 42, height: 18, phase: 'magenta' },
      { x: 0, y: 844, width: 2800, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the phase rollercoaster in HYPER coherence',
      labelFr: 'Termine le sprint de phase en cohérence HYPER'
    },
    parTimeMs: 9200,
    parJumps: 9
  }),

  9: buildSignatureLevel(9, {
    width: 2650,
    height: 920,
    roomCameraMode: 'follow',
    archetype: 'no_jumping_allowed',
    explanations: [
      'Every Cryo floor is Cyan — jumping flips phase and erases the entire course!',
      'Slide off 10 steep Cryo ledges at blistering speed with ZERO jumps.'
    ],
    player: { position: { x: 100, y: 128 } },
    door: { x: 2490, y: 770 },
    platforms: [
      { x: 40, y: 160, width: 220, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 310, y: 235, width: 200, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 560, y: 310, width: 200, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 810, y: 385, width: 200, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1060, y: 460, width: 200, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1310, y: 535, width: 200, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1560, y: 610, width: 200, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1810, y: 685, width: 200, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 2060, y: 750, width: 200, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 2310, y: 800, width: 280, height: 26, phase: 'cyan', matterState: 'cryo' }
    ],
    spikes: [
      // Overhead ceiling hazard bars to punish any accidental hop!
      { x: 350, y: 45, width: 130, height: 18 },
      { x: 850, y: 195, width: 130, height: 18 },
      { x: 1350, y: 345, width: 130, height: 18 },
      { x: 1850, y: 495, width: 130, height: 18 },
      { x: 0, y: 904, width: 2650, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Clear the 10-step Cryo cascade with ZERO jumps',
      labelFr: 'Termine la cascade Cryo en ZÉRO saut'
    },
    parTimeMs: 7400,
    parJumps: 0
  }),

  10: buildSignatureLevel(10, {
    width: 2900,
    height: 880,
    roomCameraMode: 'follow',
    noblePlayground: true,
    phaseTrigger: 'wall',
    archetype: 'synthwave_pinball',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wall-Phase Pinball',
      hintSteps: ['Wall-kicks flip Cyan ↔ Magenta', 'Ride 45° bumpers on the skyway']
    },
    explanations: [
      'Neon Noble Playground: zero spikes, wall-bounces toggle Cyan ↔ Magenta.',
      'Blast off 5 pinball bumpers and Plasma pads across the synthwave rollercoaster!'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2730, y: 420 },
    platforms: [
      { x: 40, y: 680, width: 220, height: 26 },
      { x: 460, y: 585, width: 165, height: 22, phase: 'cyan' },
      { x: 780, y: 485, width: 165, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1140, y: 575, width: 165, height: 24, phase: 'cyan', matterState: 'plasma' },
      { x: 1520, y: 455, width: 165, height: 22, phase: 'cyan' },
      { x: 1860, y: 565, width: 170, height: 24, phase: 'cyan', matterState: 'plasma' },
      { x: 2240, y: 465, width: 165, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 2580, y: 450, width: 250, height: 26 },
      // Upper magenta bonus rails
      { x: 960, y: 240, width: 160, height: 20, phase: 'magenta' },
      { x: 1700, y: 220, width: 160, height: 20, phase: 'magenta' },
      // Pinball framing neon walls
      { x: 16, y: 380, width: 22, height: 300, kind: 'wall' },
      { x: 2852, y: 200, width: 22, height: 280, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 360, y: 615, radius: 24, angleDeg: -38, speed: 590 },
      { x: 690, y: 525, radius: 24, angleDeg: -38, speed: 580 },
      { x: 1050, y: 490, radius: 24, angleDeg: -34, speed: 570 },
      { x: 1775, y: 470, radius: 24, angleDeg: -36, speed: 580 },
      { x: 2495, y: 430, radius: 24, angleDeg: -34, speed: 570 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the synthwave pinball in HYPER coherence',
      labelFr: 'Termine le flipper synthwave en cohérence HYPER'
    },
    parTimeMs: 9000,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 3 — Tunnel, Tore, Lasers BPM & Gravité Locale (Z = 11..18)
  // ---------------------------------------------------------------------------
  11: buildSignatureLevel(11, {
    width: 3150,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'phantom_spikes',
    discoveryBox: {
      enabled: true,
      mechanic: 'Phantom Spikes',
      hintSteps: ['Out-of-phase spikes cannot hurt', 'Sprint through ghosts, jump late']
    },
    explanations: [
      'Phase-shifted spikes are intangible when out of phase!',
      'Climb and plunge through 8 alternating phantom spike gauntlets without breaking stride!'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2980, y: 470 },
    platforms: [
      // Start Cyan (jump 0) -> magenta spikes safe
      { x: 40, y: 680, width: 290, height: 26 },
      // Jump 1 -> Magenta -> cyan spikes safe
      { x: 455, y: 605, width: 260, height: 22 },
      // Jump 2 -> Cyan -> magenta spikes safe
      { x: 840, y: 525, width: 260, height: 22 },
      // Jump 3 -> Magenta -> cyan spikes safe
      { x: 1225, y: 445, width: 260, height: 22 },
      // Jump 4 -> Cyan -> plunge! magenta spikes safe
      { x: 1615, y: 555, width: 260, height: 22 },
      // Jump 5 -> Magenta -> cyan spikes safe
      { x: 2005, y: 625, width: 250, height: 22 },
      // Jump 6 -> Cyan -> magenta spikes safe
      { x: 2380, y: 550, width: 240, height: 22 },
      // Jump 7 -> Magenta -> cyan spikes safe -> portal
      { x: 2740, y: 500, width: 340, height: 26 },
      { x: 16, y: 420, width: 22, height: 260, kind: 'wall' },
      { x: 3102, y: 240, width: 22, height: 260, kind: 'wall' }
    ],
    spikes: [
      { x: 155, y: 662, width: 80, height: 18, phase: 'magenta' },
      { x: 525, y: 587, width: 80, height: 18, phase: 'cyan' },
      { x: 910, y: 507, width: 80, height: 18, phase: 'magenta' },
      { x: 1295, y: 427, width: 80, height: 18, phase: 'cyan' },
      { x: 1685, y: 537, width: 80, height: 18, phase: 'magenta' },
      { x: 2070, y: 607, width: 80, height: 18, phase: 'cyan' },
      { x: 2445, y: 532, width: 80, height: 18, phase: 'magenta' },
      { x: 2805, y: 482, width: 80, height: 18, phase: 'cyan' },
      { x: 0, y: 844, width: 3150, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Sprint through the phantom spikes in 8 jumps or fewer',
      labelFr: 'Traverse les piques fantômes en 8 sauts ou moins'
    },
    parTimeMs: 9600,
    parJumps: 7
  }),

  12: buildSignatureLevel(12, {
    width: 2950,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'momentum_conservation',
    explanations: [
      'Build top speed on the Cryo ramp with Speed + Tunnel to smash through dual barriers!',
      'Carry your boosted momentum across the 440px Cryo chasm and moving glide to the portal.'
    ],
    player: { position: { x: 100, y: 428 } },
    door: { x: 2790, y: 470 },
    platforms: [
      // Act 1: Cryo speed ramp
      { x: 40, y: 460, width: 260, height: 24, matterState: 'cryo' },
      { x: 420, y: 555, width: 650, height: 24, matterState: 'cryo' },
      // Barrier 1 (full-height solid wall)
      { x: 910, y: 0, width: 20, height: 555 },
      // 440px speed-boosted Cryo chasm
      { x: 1510, y: 555, width: 420, height: 24, matterState: 'cryo' },
      // Barrier 2 (full-height solid wall)
      { x: 1790, y: 0, width: 20, height: 555 },
      // Act 3: Moving glide + Cryo climb + sprint finish
      {
        x: 2070,
        y: 525,
        width: 155,
        height: 22,
        matterState: 'cryo',
        movesTo: { y: 490, time: 1800 }
      },
      { x: 2350, y: 510, width: 150, height: 22, decayMs: 650, matterState: 'cryo' },
      { x: 2620, y: 500, width: 260, height: 26 },
      { x: 16, y: 200, width: 22, height: 260, kind: 'wall' },
      { x: 2904, y: 240, width: 22, height: 260, kind: 'wall' }
    ],
    spikes: [{ x: 0, y: 844, width: 2950, height: 16 }],
    particles: [
      { x: 210, y: 426, type: 'speed' },
      { x: 810, y: 521, type: 'tunnel' },
      { x: 1680, y: 521, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Breach both barriers and finish in 6 jumps or fewer',
      labelFr: 'Traverse les deux parois en 6 sauts ou moins'
    },
    parTimeMs: 8400,
    parJumps: 5
  }),

  14: buildSignatureLevel(14, {
    width: 3000,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'double_wall_vertical_tunnel',
    discoveryBox: {
      enabled: true,
      mechanic: 'Quantum Tunneling',
      hintSteps: ['Grab Tunnel orbs before walls', 'Sprint straight through barriers']
    },
    explanations: [
      'Chain FOUR Quantum Tunnel breaches through full-height barriers at top speed!',
      'Clear decaying bridges, climb past the checkpoint, and never break stride.'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 2900, y: 470 },
    checkpoints: [{ x: 1470, y: 498 }],
    platforms: [
      // Act 1: Double tunnel sprint
      { x: 40, y: 660, width: 840, height: 24 },
      { x: 390, y: 0, width: 20, height: 660 },
      { x: 710, y: 0, width: 20, height: 660 },
      // Climb + decay bridge to checkpoint
      { x: 1020, y: 590, width: 155, height: 22, decayMs: 650 },
      { x: 1320, y: 530, width: 280, height: 24 },
      // Act 2: Plunge into Barrier 3
      { x: 1740, y: 610, width: 410, height: 24 },
      { x: 1990, y: 0, width: 20, height: 610 },
      // Act 3: Climb to Barrier 4 + finish
      { x: 2290, y: 535, width: 150, height: 22, decayMs: 620 },
      { x: 2560, y: 500, width: 410, height: 26 },
      { x: 2800, y: 0, width: 20, height: 500 }
    ],
    spikes: [{ x: 0, y: 844, width: 3000, height: 16 }],
    particles: [
      { x: 295, y: 626, type: 'tunnel' },
      { x: 615, y: 626, type: 'tunnel' },
      { x: 1890, y: 576, type: 'tunnel' },
      { x: 2365, y: 501, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain all 4 tunnel breaches in HYPER coherence',
      labelFr: 'Enchaîne les 4 tunnels en cohérence HYPER'
    },
    parTimeMs: 9200,
    parJumps: 5
  }),

  15: buildSignatureLevel(15, {
    width: 2900,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'rhythm_laser_tower',
    discoveryBox: {
      enabled: true,
      mechanic: 'BPM Rhythm Lasers',
      hintSteps: ['Lasers pulse in sync with BPM', 'Dash through gates on off-beats']
    },
    explanations: [
      '6 staggered Rhythm Lasers pulse in exact sync with the soundtrack BPM.',
      'Climb, plunge past the checkpoint, and thread every laser gate on the off-beat!'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2730, y: 450 },
    checkpoints: [{ x: 1410, y: 468 }],
    platforms: [
      // Act 1: Laser ascent
      { x: 40, y: 680, width: 230, height: 26 },
      { x: 400, y: 605, width: 220, height: 22 },
      { x: 755, y: 530, width: 220, height: 22 },
      { x: 1110, y: 500, width: 380, height: 24 },
      // Act 2: Plunge laser valley + decay bridge
      { x: 1625, y: 610, width: 230, height: 22 },
      { x: 1990, y: 545, width: 160, height: 22, decayMs: 650 },
      // Act 3: Final laser climb
      { x: 2285, y: 485, width: 210, height: 22 },
      { x: 2610, y: 480, width: 230, height: 26 },
      { x: 16, y: 400, width: 22, height: 280, kind: 'wall' },
      { x: 2856, y: 220, width: 22, height: 260, kind: 'wall' }
    ],
    rhythmLasers: [
      { id: 'laser-p-1', x: 510, y: 375, width: 14, height: 230, periodBeats: 2, activeBeats: [0] },
      { id: 'laser-p-2', x: 865, y: 300, width: 14, height: 230, periodBeats: 2, activeBeats: [1] },
      {
        id: 'laser-p-3',
        x: 1245,
        y: 270,
        width: 14,
        height: 230,
        periodBeats: 4,
        activeBeats: [0, 2]
      },
      {
        id: 'laser-p-4',
        x: 1740,
        y: 380,
        width: 14,
        height: 230,
        periodBeats: 2,
        activeBeats: [1]
      },
      {
        id: 'laser-p-5',
        x: 2070,
        y: 315,
        width: 14,
        height: 230,
        periodBeats: 4,
        activeBeats: [1, 3]
      },
      { id: 'laser-p-6', x: 2390, y: 255, width: 14, height: 230, periodBeats: 2, activeBeats: [0] }
    ],
    spikes: [{ x: 0, y: 844, width: 2900, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Beat all 6 BPM laser gates in HYPER coherence',
      labelFr: 'Surpasse les 6 lasers BPM en cohérence HYPER'
    },
    parTimeMs: 9200,
    parJumps: 7
  }),

  17: buildSignatureLevel(17, {
    width: 2650,
    height: 840,
    roomCameraMode: 'follow',
    screenWrap: 'horizontal',
    archetype: 'door_behind_back',
    discoveryBox: {
      enabled: true,
      mechanic: 'Horizontal Torus',
      hintSteps: ['Screen edges loop left ↔ right', 'Chain crisp leaps across the torus']
    },
    explanations: [
      'Horizontal Torus is active: screen edges loop seamlessly!',
      'Race across 10 undulating torus ledges, decaying bridges, and moving pads to the portal!'
    ],
    player: { position: { x: 130, y: 608 } },
    door: { x: 2470, y: 470 },
    platforms: [
      { x: 40, y: 640, width: 210, height: 26 },
      { x: 380, y: 565, width: 155, height: 22 },
      { x: 665, y: 485, width: 150, height: 22, decayMs: 600 },
      { x: 945, y: 410, width: 155, height: 22 },
      { x: 1235, y: 520, width: 160, height: 22, matterState: 'cryo' },
      {
        x: 1525,
        y: 600,
        width: 150,
        height: 22,
        movesTo: { y: 560, time: 1700 }
      },
      { x: 1805, y: 515, width: 150, height: 22, decayMs: 600 },
      { x: 2075, y: 465, width: 140, height: 22 },
      { x: 2330, y: 500, width: 240, height: 26 },
      // Neon guard wall behind the exit portal so left-wrap cannot cheese from behind
      { x: 2596, y: 160, width: 24, height: 580, kind: 'wall' }
    ],
    spikes: [
      { x: 1290, y: 502, width: 42, height: 18 },
      { x: 0, y: 824, width: 2650, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 9,
      labelEn: 'Cross the torus gauntlet in 9 jumps or fewer',
      labelFr: 'Franchis la piste torique en 9 sauts ou moins'
    },
    parTimeMs: 8500,
    parJumps: 8
  }),

  18: buildSignatureLevel(18, {
    width: 2600,
    height: 900,
    roomCameraMode: 'follow',
    screenWrap: 'vertical',
    noblePlayground: true,
    archetype: 'infinite_drop_icebreaker',
    discoveryBox: {
      enabled: true,
      mechanic: 'Vertical Torus & Icebreaker',
      hintSteps: ['Bottom fall loops to the top', 'Dive fast to shatter cracked ice']
    },
    explanations: [
      'Argon Vertical Torus Noble Playground: zero spikes, infinite vertical velocity!',
      'Slide down the 9-step Cryo cascade or loop vertically to shatter the cracked icebreakers!'
    ],
    player: { position: { x: 100, y: 148 } },
    door: { x: 2430, y: 740 },
    platforms: [
      { x: 40, y: 180, width: 220, height: 24, matterState: 'cryo' },
      { x: 315, y: 255, width: 205, height: 22, matterState: 'cryo' },
      { x: 575, y: 330, width: 205, height: 22, matterState: 'cryo' },
      { x: 835, y: 405, width: 205, height: 22, matterState: 'cryo' },
      { x: 1095, y: 480, width: 205, height: 22, matterState: 'cryo' },
      { x: 1355, y: 555, width: 205, height: 22, matterState: 'cryo' },
      { x: 1615, y: 630, width: 205, height: 22, matterState: 'cryo' },
      { x: 1875, y: 705, width: 210, height: 22, matterState: 'cryo' },
      { x: 2145, y: 770, width: 380, height: 26, matterState: 'cryo' },
      // Cracked icebreaker bonus shelves above the cascade
      {
        x: 920,
        y: 190,
        width: 160,
        height: 22,
        cracked: true,
        crackedMinVy: 700,
        matterState: 'cryo'
      },
      {
        x: 1700,
        y: 350,
        width: 160,
        height: 22,
        cracked: true,
        crackedMinVy: 700,
        matterState: 'cryo'
      },
      // Bonus gas updraft columns
      { x: 1500, y: 200, width: 110, height: 220, matterState: 'gas' }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Slide through Argon cascade with ZERO jumps',
      labelFr: 'Glisse la cascade Argon avec ZÉRO saut'
    },
    parTimeMs: 7400,
    parJumps: 0
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 4 — Clones, Intrication, Gravité Locale & Fluides (Z = 19..36)
  // ---------------------------------------------------------------------------
  19: buildSignatureLevel(19, {
    width: 2850,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'gravity_mirror',
    discoveryBox: {
      enabled: true,
      mechanic: 'Local Gravity Zones',
      hintSteps: ['Glowing fields alter gravity', 'Soar across low-G & inverted zones']
    },
    explanations: [
      'Local Gravity Zones alter gravity inside their glowing fields!',
      'Soar across twin low-G canyons, skim the inverted ceiling field, and dive to the portal!'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 2680, y: 480 },
    checkpoints: [{ x: 1410, y: 508 }],
    platforms: [
      // Act 1: Approach + Low-G Canyon 1 (380px)
      { x: 40, y: 660, width: 210, height: 26 },
      { x: 385, y: 585, width: 170, height: 22 },
      // 385px low-G canyon
      { x: 940, y: 550, width: 170, height: 22, matterState: 'cryo' },
      // Act 2: Mid checkpoint + inverted gravity ceiling skim
      { x: 1255, y: 540, width: 290, height: 24 },
      { x: 1690, y: 490, width: 170, height: 22 },
      // Act 3: Low-G Canyon 2 (375px) + portal runway
      { x: 2235, y: 525, width: 165, height: 22, decayMs: 650 },
      { x: 2530, y: 510, width: 260, height: 26 },
      // Overhead ceiling deck inside the inverted-G zone + framing walls
      { x: 1520, y: 120, width: 220, height: 20, kind: 'wall' },
      { x: 16, y: 400, width: 22, height: 260, kind: 'wall' },
      { x: 2806, y: 240, width: 22, height: 270, kind: 'wall' }
    ],
    localGravityZones: [
      { x: 545, y: 180, width: 410, height: 480, gravitySign: 1, gravityScale: 0.42 },
      { x: 1520, y: 140, width: 220, height: 190, gravitySign: -1, gravityScale: 1 },
      { x: 1850, y: 170, width: 400, height: 470, gravitySign: 1, gravityScale: 0.44 }
    ],
    spikes: [{ x: 0, y: 864, width: 2850, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 7,
      labelEn: 'Cross the gravity canyons in 7 jumps or fewer',
      labelFr: 'Franchis les canyons de gravité en 7 sauts ou moins'
    },
    parTimeMs: 8900,
    parJumps: 6
  }),

  22: buildSignatureLevel(22, {
    width: 2750,
    height: 860,
    roomCameraMode: 'follow',
    phaseTrigger: 'dive',
    archetype: 'dive_phase',
    discoveryBox: {
      enabled: true,
      mechanic: 'Dive-Phase Trigger',
      hintSteps: ['Jumps do NOT flip phase here', 'Tap Dive (↓) mid-air to flip phase']
    },
    explanations: [
      'Jumping does NOT change phase here — only Dive (↓) flips Cyan ↔ Magenta!',
      'Climb and plunge across 8 alternating phased ledges with surgical mid-air dives.'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 2580, y: 460 },
    platforms: [
      { x: 40, y: 660, width: 205, height: 26 },
      { x: 375, y: 585, width: 155, height: 22, phase: 'magenta' },
      { x: 665, y: 505, width: 155, height: 22, phase: 'cyan' },
      { x: 960, y: 600, width: 160, height: 22, phase: 'magenta' },
      { x: 1255, y: 515, width: 155, height: 22, phase: 'cyan' },
      { x: 1550, y: 435, width: 155, height: 22, phase: 'magenta' },
      { x: 1845, y: 545, width: 160, height: 22, phase: 'cyan' },
      { x: 2140, y: 495, width: 155, height: 22, phase: 'magenta' },
      { x: 2435, y: 490, width: 250, height: 26 },
      { x: 2706, y: 230, width: 22, height: 260, kind: 'wall' }
    ],
    spikes: [
      { x: 1015, y: 582, width: 42, height: 18, phase: 'cyan' },
      { x: 1900, y: 527, width: 42, height: 18, phase: 'magenta' },
      { x: 0, y: 844, width: 2750, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Master Dive-Phase gauntlet in HYPER coherence',
      labelFr: 'Maîtrise la phase au plongeon en HYPER'
    },
    parTimeMs: 9000,
    parJumps: 8
  }),

  26: buildSignatureLevel(26, {
    width: 2950,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'pauli_billiards',
    discoveryBox: {
      enabled: true,
      mechanic: 'Pauli & Pressure Lock',
      hintSteps: ['Grab Clone + Pauli to lock plate', 'Hold plate down to open Iron gate']
    },
    explanations: [
      'Duplicate a clone, grab the Pauli orb, race across decaying bridges, and lock the plate!',
      'Blast straight through the unlocked full-height Iron gate over the final spike hurdles.'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2780, y: 500 },
    platforms: [
      // Act 1: Clone & Pauli pickup climb
      { x: 40, y: 680, width: 250, height: 26 },
      { x: 420, y: 605, width: 220, height: 22 },
      { x: 775, y: 525, width: 155, height: 22, decayMs: 650 },
      { x: 1060, y: 455, width: 155, height: 22 },
      // Act 2: Plunge onto Iron plate terrace
      { x: 1350, y: 550, width: 250, height: 24 },
      {
        x: 1735,
        y: 525,
        width: 145,
        height: 22,
        movesTo: { y: 495, time: 1800 }
      },
      { x: 2010, y: 485, width: 150, height: 22, decayMs: 650 },
      // Act 3: Gated sprint finish
      { x: 2285, y: 530, width: 600, height: 26 },
      { x: 16, y: 420, width: 22, height: 260, kind: 'wall' },
      { x: 2902, y: 270, width: 22, height: 260, kind: 'wall' }
    ],
    gates: [{ id: 'gate-fe-1', x: 2530, y: 0, width: 24, height: 530 }],
    pressurePlates: [
      {
        id: 'plate-fe-1',
        x: 1430,
        y: 534,
        width: 84,
        height: 16,
        targetGateId: 'gate-fe-1',
        requireLock: true
      }
    ],
    spikes: [{ x: 0, y: 844, width: 2950, height: 16 }],
    particles: [
      { x: 200, y: 646, type: 'duplicate' },
      { x: 530, y: 571, type: 'pauli' }
    ],
    quantumChallenge: {
      kind: 'max_switches',
      target: 1,
      labelEn: 'Unlock the Iron gate with 1 switch or fewer',
      labelFr: 'Déverrouille la porte Fer en 1 bascule ou moins'
    },
    parTimeMs: 9200,
    parJumps: 7
  }),

  29: buildSignatureLevel(29, {
    width: 3150,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'orbital_slingshot',
    discoveryBox: {
      enabled: true,
      mechanic: 'Orbital Gravity Wells',
      hintSteps: ['Attract wells curve arcs upward', 'Repel wells slingshot over voids']
    },
    explanations: [
      '7 alternating Gravity Wells curve your jumps and slingshot you across massive chasms!',
      'Ride the orbital peaks & plunges at full sprint straight into the Copper portal.'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2980, y: 470 },
    checkpoints: [{ x: 1465, y: 498 }],
    platforms: [
      // Act 1: Orbital climb
      { x: 40, y: 680, width: 210, height: 26 },
      { x: 425, y: 590, width: 165, height: 22 },
      { x: 825, y: 485, width: 165, height: 22, matterState: 'cryo' },
      // Act 2: Mid checkpoint + orbital plunge
      { x: 1215, y: 530, width: 340, height: 24 },
      { x: 1755, y: 620, width: 165, height: 22 },
      { x: 2140, y: 520, width: 165, height: 22, decayMs: 650 },
      { x: 2480, y: 460, width: 155, height: 22, matterState: 'cryo' },
      // Act 3: Final slingshot into portal
      { x: 2790, y: 500, width: 280, height: 26 },
      { x: 16, y: 420, width: 22, height: 260, kind: 'wall' },
      { x: 3096, y: 240, width: 22, height: 260, kind: 'wall' }
    ],
    gravityWells: [
      { x: 340, y: 495, radius: 155, strength: 840, polarity: 'attract' },
      { x: 710, y: 585, radius: 150, strength: 890, polarity: 'repel' },
      { x: 1110, y: 420, radius: 150, strength: 820, polarity: 'attract' },
      { x: 1660, y: 615, radius: 150, strength: 880, polarity: 'repel' },
      { x: 2045, y: 445, radius: 155, strength: 840, polarity: 'attract' },
      { x: 2395, y: 550, radius: 145, strength: 870, polarity: 'repel' },
      { x: 2710, y: 410, radius: 145, strength: 820, polarity: 'attract' }
    ],
    spikes: [{ x: 0, y: 864, width: 3150, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Slingshot across all 6 wells in clean momentum',
      labelFr: 'Enchaîne les 6 orbites sans briser ton élan'
    },
    parTimeMs: 9300,
    parJumps: 6
  }),

  35: buildSignatureLevel(35, {
    width: 2950,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'liquid_plunge',
    discoveryBox: {
      enabled: true,
      mechanic: 'Liquid & Plasma Matter',
      hintSteps: ['Plunge in Liquid for buoyant lift', 'Bounce off Plasma across big voids']
    },
    explanations: [
      'Dive into Liquid Bromine basins and catapult off Plasma trampolines over spike valleys!',
      'Keep holding forward to chain every buoyant launch straight into the portal.'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 2780, y: 450 },
    checkpoints: [{ x: 1455, y: 508 }],
    platforms: [
      // Act 1: Liquid -> Plasma -> High perch
      { x: 40, y: 660, width: 205, height: 26 },
      { x: 380, y: 620, width: 175, height: 48, matterState: 'liquid' },
      { x: 700, y: 590, width: 150, height: 24, matterState: 'plasma' },
      { x: 1030, y: 470, width: 155, height: 22, matterState: 'cryo' },
      // Act 2: Mid checkpoint + Liquid -> Plasma combo 2
      { x: 1330, y: 540, width: 250, height: 24 },
      { x: 1715, y: 610, width: 175, height: 48, matterState: 'liquid' },
      { x: 2030, y: 575, width: 150, height: 24, matterState: 'plasma' },
      // Act 3: Final Liquid skim & portal leap
      { x: 2350, y: 515, width: 165, height: 46, matterState: 'liquid' },
      { x: 2645, y: 480, width: 240, height: 26 },
      { x: 2906, y: 220, width: 22, height: 260, kind: 'wall' }
    ],
    spikes: [
      { x: 875, y: 848, width: 130, height: 16 },
      { x: 0, y: 864, width: 2950, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain liquid and plasma launches in HYPER',
      labelFr: 'Enchaîne fluides et plasmas en cohérence HYPER'
    },
    parTimeMs: 9200,
    parJumps: 7
  }),

  36: buildSignatureLevel(36, {
    width: 2750,
    height: 920,
    roomCameraMode: 'follow',
    noblePlayground: true,
    archetype: 'entangled_ballet',
    explanations: [
      'Krypton Noble Playground: zero spikes, inverted-gravity entangled rollercoaster!',
      'Synchronize Alpha and Beta across 9 mirrored Liquid & Cryo waves to both portals!'
    ],
    player: { position: { x: 110, y: 728 } },
    door: { x: 2580, y: 730 },
    entanglement: {
      mode: 'inverted_gravity',
      betaSpawn: { x: 110, y: 192 },
      portalMode: 'dual',
      betaDoor: { x: 2580, y: 190 }
    },
    platforms: [
      // Lower floor for Alpha (+g) — 9 platforms with real vertical waves
      { x: 40, y: 760, width: 230, height: 26 },
      { x: 400, y: 695, width: 175, height: 46, matterState: 'liquid' },
      { x: 715, y: 625, width: 170, height: 26, matterState: 'cryo' },
      { x: 1025, y: 695, width: 170, height: 26 },
      { x: 1335, y: 750, width: 180, height: 46, matterState: 'liquid' },
      { x: 1655, y: 675, width: 170, height: 26, matterState: 'cryo' },
      { x: 1965, y: 615, width: 165, height: 26 },
      { x: 2270, y: 700, width: 165, height: 46, matterState: 'liquid' },
      { x: 2475, y: 760, width: 220, height: 26 },
      // Upper mirrored ceiling for Beta (-g): y' = 920 - y - h
      { x: 40, y: 134, width: 230, height: 26 },
      { x: 400, y: 179, width: 175, height: 46, matterState: 'liquid' },
      { x: 715, y: 269, width: 170, height: 26, matterState: 'cryo' },
      { x: 1025, y: 199, width: 170, height: 26 },
      { x: 1335, y: 124, width: 180, height: 46, matterState: 'liquid' },
      { x: 1655, y: 219, width: 170, height: 26, matterState: 'cryo' },
      { x: 1965, y: 279, width: 165, height: 26 },
      { x: 2270, y: 174, width: 165, height: 46, matterState: 'liquid' },
      { x: 2475, y: 134, width: 220, height: 26 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 9,
      labelEn: 'Synchronize both twins in 9 jumps or fewer',
      labelFr: 'Synchronise les jumeaux en 9 sauts ou moins'
    },
    parTimeMs: 9000,
    parJumps: 8
  })
};
