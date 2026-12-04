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
 * 20 handcrafted horizontal/diagonal momentum signature levels covering Periods 1 to 4 (Z = 1..36).
 */
export const PERIODS_1_TO_4_SIGNATURE_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // PERIOD 1 — Éveil Cinétique (Z = 1..2)
  // ---------------------------------------------------------------------------
  1: buildSignatureLevel(1, {
    width: 1950,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'kinetic_awakening',
    discoveryBox: {
      enabled: true,
      mechanic: 'Kinetic Momentum',
      hintSteps: ['Sprint and leap across the neon ledges', 'Skim Cryo ice to carry full speed']
    },
    explanations: [
      'Act 1: Sprint forward and leap across the kinetic runway at full speed.',
      'Act 2: Skim the Cryo terrace, clear the neon chasm, and surge into the portal.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1800, y: 440 },
    platforms: [
      { x: 40, y: 620, width: 220, height: 26 },
      { x: 410, y: 565, width: 165, height: 22 },
      { x: 730, y: 520, width: 220, height: 24, matterState: 'cryo' },
      { x: 1120, y: 500, width: 160, height: 22 },
      { x: 1450, y: 470, width: 410, height: 26 },
      // Neon rebound backstop wall behind the portal
      { x: 1898, y: 240, width: 24, height: 260, kind: 'wall' }
    ],
    spikes: [{ x: 0, y: 804, width: 1950, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Reach the portal in 5 jumps or fewer',
      labelFr: 'Atteins le portail en 5 sauts ou moins'
    },
    parTimeMs: 6200,
    parJumps: 4
  }),

  2: buildSignatureLevel(2, {
    width: 2250,
    height: 860,
    roomCameraMode: 'follow',
    noblePlayground: true,
    archetype: 'noble_gas_ascent',
    explanations: [
      'Helium Noble Playground: zero spikes, pure horizontal skyway momentum.',
      'Ride gas updrafts and 45° bumpers across wide aerial gaps!'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2090, y: 470 },
    platforms: [
      { x: 40, y: 680, width: 240, height: 28 },
      { x: 480, y: 615, width: 175, height: 22 },
      { x: 840, y: 555, width: 180, height: 22 },
      { x: 1230, y: 520, width: 180, height: 22 },
      { x: 1620, y: 500, width: 170, height: 22 },
      { x: 1920, y: 500, width: 260, height: 28 },
      // Gas updraft plumes floating over chasms for extra airtime
      { x: 690, y: 410, width: 120, height: 230, matterState: 'gas' },
      { x: 1450, y: 360, width: 125, height: 230, matterState: 'gas' },
      // Decorative neon side kicker behind portal
      { x: 2202, y: 280, width: 24, height: 240, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 365, y: 620, radius: 24, angleDeg: -38, speed: 560 },
      { x: 1125, y: 505, radius: 24, angleDeg: -36, speed: 580 },
      { x: 1855, y: 465, radius: 24, angleDeg: -34, speed: 560 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Cross the Helium highway in HYPER coherence',
      labelFr: 'Franchis l’autoroute Hélium en cohérence HYPER'
    },
    parTimeMs: 7000,
    parJumps: 5
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 2 — Superposition, Phases & Bumpers (Z = 3..10)
  // ---------------------------------------------------------------------------
  3: buildSignatureLevel(3, {
    width: 2250,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'neon_chimney',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wall-Kick & Flow',
      hintSteps: [
        'Chain crisp leaps across neon ledges',
        'Kick off glowing walls to keep your flow'
      ]
    },
    explanations: [
      'Chain high-speed leaps across tight neon ledges without breaking stride.',
      'Lock the mid-course checkpoint and vault over the final chasm!'
    ],
    player: { position: { x: 100, y: 608 } },
    door: { x: 2090, y: 430 },
    checkpoints: [{ x: 1150, y: 508 }],
    platforms: [
      { x: 40, y: 640, width: 210, height: 26 },
      { x: 400, y: 585, width: 155, height: 22 },
      { x: 710, y: 540, width: 155, height: 22 },
      // Mid checkpoint runway
      { x: 1030, y: 540, width: 230, height: 24 },
      { x: 1430, y: 495, width: 155, height: 22 },
      { x: 1750, y: 460, width: 410, height: 26 },
      // Neon bounce framing walls
      { x: 16, y: 360, width: 24, height: 280, kind: 'wall' },
      { x: 2190, y: 220, width: 24, height: 260, kind: 'wall' }
    ],
    spikes: [
      { x: 1790, y: 442, width: 64, height: 18 },
      { x: 0, y: 824, width: 2250, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Chain the neon leaps in one clean flow',
      labelFr: 'Enchaîne les sauts néon d’une seule traite'
    },
    parTimeMs: 7200,
    parJumps: 6
  }),

  4: buildSignatureLevel(4, {
    width: 2350,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'surgical_drop',
    explanations: [
      'Plunge down the Cryo diagonal runway, grab the Speed orb, and launch across the mega-chasm!',
      'Use Dive (↓) and Wave-Dash — gravity accelerates every drop.'
    ],
    player: { position: { x: 100, y: 208 } },
    door: { x: 2190, y: 640 },
    platforms: [
      { x: 40, y: 240, width: 230, height: 24, matterState: 'cryo' },
      { x: 410, y: 345, width: 210, height: 22, matterState: 'cryo' },
      { x: 760, y: 460, width: 230, height: 22, matterState: 'cryo' },
      // 470px slight-rise speed chasm (impossible without the Speed orb!)
      { x: 1460, y: 450, width: 200, height: 22, matterState: 'cryo' },
      { x: 1790, y: 565, width: 175, height: 22, matterState: 'cryo' },
      { x: 2060, y: 670, width: 240, height: 26 }
    ],
    spikes: [{ x: 0, y: 864, width: 2350, height: 16 }],
    particles: [{ x: 880, y: 426, type: 'speed' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Complete the Cryo descent in 4 jumps or fewer',
      labelFr: 'Termine la descente Cryo en 4 sauts ou moins'
    },
    parTimeMs: 6500,
    parJumps: 3
  }),

  6: buildSignatureLevel(6, {
    width: 2150,
    height: 820,
    roomCameraMode: 'follow',
    allowCloneFusion: true,
    archetype: 'super_quanta_rocket',
    discoveryBox: {
      enabled: true,
      mechanic: 'Clone & Super-Quanta',
      hintSteps: [
        'Grab the Clone orb to lock the gate plate',
        'Switch [⚡] or fuse clones for a super-jump'
      ]
    },
    explanations: [
      'Grab the Duplicate orb to leave a clone on the carbon pressure plate!',
      'Fuse clones into Super-Quanta or surge straight through the unlocked gate.'
    ],
    player: { position: { x: 100, y: 608 } },
    door: { x: 1990, y: 470 },
    platforms: [
      { x: 40, y: 640, width: 260, height: 26 },
      { x: 440, y: 595, width: 175, height: 22 },
      { x: 760, y: 555, width: 200, height: 22 },
      { x: 1100, y: 525, width: 220, height: 22 },
      { x: 1460, y: 500, width: 620, height: 26 }
    ],
    gates: [{ id: 'gate-c-1', x: 1760, y: 0, width: 24, height: 500 }],
    pressurePlates: [
      {
        id: 'plate-c-1',
        x: 1170,
        y: 509,
        width: 84,
        height: 16,
        targetGateId: 'gate-c-1',
        requireLock: true
      }
    ],
    spikes: [{ x: 0, y: 804, width: 2150, height: 16 }],
    particles: [{ x: 210, y: 606, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 2,
      labelEn: 'Reach the portal with 2 clone switches or fewer',
      labelFr: 'Atteins le portail en 2 bascules de clone ou moins'
    },
    parTimeMs: 7400,
    parJumps: 4
  }),

  8: buildSignatureLevel(8, {
    width: 2200,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'phase_beat',
    discoveryBox: {
      enabled: true,
      mechanic: 'Quantum Phase Shift',
      hintSteps: ['Every jump flips Cyan ↔ Magenta', 'Leap in rhythm to materialize the next ledge']
    },
    explanations: [
      'Every jump flips global phase between Cyan and Magenta.',
      'Keep running forward — each leap materializes the next crisp ledge!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2040, y: 470 },
    platforms: [
      { x: 40, y: 620, width: 210, height: 26 },
      { x: 390, y: 575, width: 160, height: 22, phase: 'magenta' },
      { x: 700, y: 530, width: 160, height: 22, phase: 'cyan' },
      { x: 1020, y: 575, width: 160, height: 22, phase: 'magenta' },
      { x: 1340, y: 535, width: 160, height: 22, phase: 'cyan' },
      { x: 1660, y: 500, width: 155, height: 22, phase: 'magenta' },
      { x: 1930, y: 500, width: 210, height: 26 }
    ],
    spikes: [{ x: 0, y: 804, width: 2200, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the phase sprint in HYPER coherence',
      labelFr: 'Termine le sprint de phase en cohérence HYPER'
    },
    parTimeMs: 7300,
    parJumps: 6
  }),

  9: buildSignatureLevel(9, {
    width: 1950,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'no_jumping_allowed',
    explanations: [
      'Every Cryo floor is Cyan — jumping flips phase and erases the entire course!',
      'Slide off each edge at full speed to reach the portal with ZERO jumps.'
    ],
    player: { position: { x: 100, y: 168 } },
    door: { x: 1790, y: 710 },
    platforms: [
      { x: 40, y: 200, width: 240, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 350, y: 315, width: 230, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 660, y: 425, width: 230, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 970, y: 535, width: 230, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1290, y: 645, width: 220, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1610, y: 740, width: 260, height: 26, phase: 'cyan', matterState: 'cryo' }
    ],
    spikes: [{ x: 0, y: 864, width: 1950, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Clear the Cryo slide with ZERO jumps',
      labelFr: 'Termine la glissade Cryo avec ZÉRO saut'
    },
    parTimeMs: 5800,
    parJumps: 0
  }),

  10: buildSignatureLevel(10, {
    width: 2300,
    height: 840,
    roomCameraMode: 'follow',
    noblePlayground: true,
    phaseTrigger: 'wall',
    archetype: 'synthwave_pinball',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wall-Phase Pinball',
      hintSteps: [
        'Wall-kicks flip Cyan ↔ Magenta here',
        'Ride 45° bumpers across the synthwave skyway'
      ]
    },
    explanations: [
      'Neon Noble Playground: zero spikes, wall-bounces toggle Cyan ↔ Magenta.',
      'Launch off 45° pinball bumpers and race the synthwave highway!'
    ],
    player: { position: { x: 100, y: 608 } },
    door: { x: 2140, y: 490 },
    platforms: [
      { x: 40, y: 640, width: 240, height: 28 },
      { x: 470, y: 585, width: 185, height: 22, phase: 'cyan' },
      { x: 820, y: 545, width: 190, height: 22, phase: 'cyan' },
      { x: 1220, y: 525, width: 185, height: 22, phase: 'cyan' },
      { x: 1580, y: 505, width: 190, height: 22, phase: 'cyan' },
      // Optional magenta upper bonus rails
      { x: 980, y: 300, width: 170, height: 20, phase: 'magenta' },
      { x: 1960, y: 520, width: 260, height: 28 },
      // Pinball framing neon walls
      { x: 16, y: 360, width: 22, height: 280, kind: 'wall' },
      { x: 2254, y: 260, width: 22, height: 280, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 375, y: 585, radius: 24, angleDeg: -38, speed: 580 },
      { x: 1120, y: 495, radius: 24, angleDeg: -36, speed: 590 },
      { x: 1875, y: 465, radius: 24, angleDeg: -34, speed: 570 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the synthwave highway in HYPER coherence',
      labelFr: 'Termine le flipper synthwave en cohérence HYPER'
    },
    parTimeMs: 7400,
    parJumps: 5
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 3 — Tunnel, Tore, Lasers BPM & Gravité Locale (Z = 11..18)
  // ---------------------------------------------------------------------------
  11: buildSignatureLevel(11, {
    width: 2150,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'phantom_spikes',
    discoveryBox: {
      enabled: true,
      mechanic: 'Phantom Spikes',
      hintSteps: ['Out-of-phase spikes are intangible', 'Sprint through ghosts, jump at the edge']
    },
    explanations: [
      'Phase-shifted spikes are intangible when out of phase!',
      'Sprint straight through Magenta spikes while Cyan, then jump at the edge!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1990, y: 500 },
    platforms: [
      { x: 40, y: 620, width: 320, height: 26 },
      { x: 510, y: 585, width: 310, height: 22 },
      { x: 970, y: 555, width: 310, height: 22 },
      { x: 1430, y: 530, width: 640, height: 26 }
    ],
    spikes: [
      // Start in cyan -> sprint through magenta spikes on platform 0
      { x: 180, y: 602, width: 110, height: 18, phase: 'magenta' },
      // Jump 1 flips to magenta -> sprint through cyan spikes on platform 1
      { x: 610, y: 567, width: 110, height: 18, phase: 'cyan' },
      // Jump 2 flips to cyan -> sprint through magenta spikes on platform 2
      { x: 1070, y: 537, width: 110, height: 18, phase: 'magenta' },
      // Jump 3 flips to magenta -> sprint through cyan spikes on platform 3
      { x: 1560, y: 512, width: 120, height: 18, phase: 'cyan' },
      { x: 0, y: 804, width: 2150, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Sprint through the phantom spikes in 4 jumps or fewer',
      labelFr: 'Traverse les piques fantômes en 4 sauts ou moins'
    },
    parTimeMs: 6900,
    parJumps: 3
  }),

  12: buildSignatureLevel(12, {
    width: 2150,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'momentum_conservation',
    explanations: [
      'Build top speed on the Cryo ramp with the Speed orb and breach the full-height barrier!',
      'Carry your boosted momentum across the final 420px Cryo chasm into the portal.'
    ],
    player: { position: { x: 100, y: 488 } },
    door: { x: 2010, y: 530 },
    platforms: [
      { x: 40, y: 520, width: 280, height: 24, matterState: 'cryo' },
      { x: 470, y: 560, width: 640, height: 24, matterState: 'cryo' },
      // Full-height thin barrier wall on the Cryo runway to tunnel right through
      { x: 960, y: 0, width: 20, height: 560 },
      // 420px speed-boosted chasm after the tunnel breach
      { x: 1530, y: 560, width: 210, height: 24, matterState: 'cryo' },
      { x: 1860, y: 560, width: 230, height: 26 }
    ],
    spikes: [{ x: 0, y: 804, width: 2150, height: 16 }],
    particles: [
      { x: 220, y: 486, type: 'speed' },
      { x: 870, y: 526, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Breach the barrier and finish in 3 jumps or fewer',
      labelFr: 'Traverse la paroi et finis en 3 sauts ou moins'
    },
    parTimeMs: 6200,
    parJumps: 3
  }),

  14: buildSignatureLevel(14, {
    width: 2400,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'double_wall_vertical_tunnel',
    discoveryBox: {
      enabled: true,
      mechanic: 'Quantum Tunneling',
      hintSteps: [
        'Grab Tunnel orbs before solid walls',
        'Sprint straight through barriers at full speed'
      ]
    },
    explanations: [
      'Chain three Quantum Tunnel breaches through full-height barriers at top speed!',
      'Grab each Tunnel orb right before the thin wall and never slow down.'
    ],
    player: { position: { x: 100, y: 568 } },
    door: { x: 2240, y: 530 },
    checkpoints: [{ x: 1240, y: 528 }],
    platforms: [
      // Section 1: Double tunnel sprint with full-height walls
      { x: 40, y: 600, width: 880, height: 24 },
      { x: 420, y: 0, width: 20, height: 600 },
      { x: 740, y: 0, width: 20, height: 600 },
      // Mid checkpoint runway
      { x: 1080, y: 560, width: 320, height: 24 },
      // Section 2: Third full-height tunnel breach + finish
      { x: 1560, y: 560, width: 780, height: 26 },
      { x: 1940, y: 0, width: 20, height: 560 }
    ],
    spikes: [{ x: 0, y: 824, width: 2400, height: 16 }],
    particles: [
      { x: 330, y: 566, type: 'tunnel' },
      { x: 640, y: 566, type: 'tunnel' },
      { x: 1840, y: 526, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain all tunnel breaches in HYPER coherence',
      labelFr: 'Enchaîne les tunnels en cohérence HYPER'
    },
    parTimeMs: 7800,
    parJumps: 3
  }),

  15: buildSignatureLevel(15, {
    width: 2300,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'rhythm_laser_tower',
    discoveryBox: {
      enabled: true,
      mechanic: 'BPM Rhythm Lasers',
      hintSteps: [
        'Lasers pulse in exact sync with the beat',
        'Dash through each gate on the off-beat'
      ]
    },
    explanations: [
      'Rhythm Lasers pulse in exact sync with the soundtrack BPM.',
      'Sprint past each vertical laser gate on the off-beat across tight ledges!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2140, y: 490 },
    checkpoints: [{ x: 1180, y: 528 }],
    platforms: [
      { x: 40, y: 620, width: 240, height: 26 },
      { x: 440, y: 585, width: 220, height: 22 },
      { x: 820, y: 560, width: 440, height: 24 },
      { x: 1420, y: 530, width: 220, height: 22 },
      { x: 1800, y: 520, width: 420, height: 26 }
    ],
    rhythmLasers: [
      { id: 'laser-p-1', x: 550, y: 355, width: 14, height: 230, periodBeats: 2, activeBeats: [0] },
      {
        id: 'laser-p-2',
        x: 1010,
        y: 330,
        width: 14,
        height: 230,
        periodBeats: 2,
        activeBeats: [1]
      },
      {
        id: 'laser-p-3',
        x: 1530,
        y: 300,
        width: 14,
        height: 230,
        periodBeats: 4,
        activeBeats: [0, 2]
      },
      { id: 'laser-p-4', x: 1940, y: 290, width: 14, height: 230, periodBeats: 2, activeBeats: [1] }
    ],
    spikes: [{ x: 0, y: 824, width: 2300, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Beat the BPM laser gates in HYPER coherence',
      labelFr: 'Surpasse les lasers BPM en cohérence HYPER'
    },
    parTimeMs: 7900,
    parJumps: 5
  }),

  17: buildSignatureLevel(17, {
    width: 1850,
    height: 780,
    roomCameraMode: 'follow',
    screenWrap: 'horizontal',
    archetype: 'door_behind_back',
    discoveryBox: {
      enabled: true,
      mechanic: 'Horizontal Torus',
      hintSteps: ['Screen edges loop left ↔ right', 'Chain crisp leaps across the torus runway']
    },
    explanations: [
      'Horizontal Torus is active: screen edges loop seamlessly!',
      'Blaze across the suspended torus ledges straight into the Chlorine portal!'
    ],
    player: { position: { x: 130, y: 548 } },
    door: { x: 1670, y: 490 },
    platforms: [
      { x: 40, y: 580, width: 230, height: 26 },
      { x: 430, y: 555, width: 170, height: 22 },
      { x: 760, y: 525, width: 170, height: 22 },
      { x: 1100, y: 540, width: 170, height: 22 },
      { x: 1440, y: 520, width: 320, height: 26 },
      // Neon guard wall behind the exit portal so left-wrap cannot cheese from behind
      { x: 1800, y: 180, width: 24, height: 540, kind: 'wall' }
    ],
    spikes: [{ x: 0, y: 764, width: 1850, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Cross the torus runway in 5 jumps or fewer',
      labelFr: 'Franchis la piste torique en 5 sauts ou moins'
    },
    parTimeMs: 6200,
    parJumps: 4
  }),

  18: buildSignatureLevel(18, {
    width: 1900,
    height: 860,
    roomCameraMode: 'follow',
    screenWrap: 'vertical',
    noblePlayground: true,
    archetype: 'infinite_drop_icebreaker',
    discoveryBox: {
      enabled: true,
      mechanic: 'Vertical Torus & Icebreaker',
      hintSteps: [
        'Falling off the bottom loops to the top',
        'Dive at high speed to shatter cracked ice'
      ]
    },
    explanations: [
      'Argon Vertical Torus Noble Playground: zero spikes, infinite vertical speed!',
      'Build velocity down the Cryo ramp and shatter the cracked icebreaker!'
    ],
    player: { position: { x: 100, y: 208 } },
    door: { x: 1740, y: 650 },
    platforms: [
      { x: 40, y: 240, width: 250, height: 24, matterState: 'cryo' },
      { x: 390, y: 350, width: 230, height: 22, matterState: 'cryo' },
      { x: 740, y: 460, width: 230, height: 22, matterState: 'cryo' },
      { x: 1100, y: 570, width: 210, height: 22, matterState: 'cryo' },
      // Cracked ice floor showcasing Argon icebreaker mechanic (optional dive-shatter route)
      {
        x: 1140,
        y: 310,
        width: 160,
        height: 22,
        cracked: true,
        crackedMinVy: 700,
        matterState: 'cryo'
      },
      { x: 1470, y: 680, width: 350, height: 26, matterState: 'cryo' }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Slide through Argon with ZERO jumps',
      labelFr: 'Glisse à travers l’Argon avec ZÉRO saut'
    },
    parTimeMs: 6000,
    parJumps: 0
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 4 — Clones, Intrication, Gravité Locale & Fluides (Z = 19..36)
  // ---------------------------------------------------------------------------
  19: buildSignatureLevel(19, {
    width: 2250,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'gravity_mirror',
    discoveryBox: {
      enabled: true,
      mechanic: 'Local Gravity Zones',
      hintSteps: [
        'Glowing fields alter gravity mid-air',
        'Soar across the low-G canyon at full speed'
      ]
    },
    explanations: [
      'Local Gravity Zones alter gravity inside their glowing fields!',
      'Soar across the low-gravity canyon and ride inverted gravity streaks to the exit.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2090, y: 510 },
    checkpoints: [{ x: 1150, y: 528 }],
    platforms: [
      { x: 40, y: 620, width: 230, height: 26 },
      { x: 430, y: 580, width: 185, height: 22 },
      // 375px low-G canyon bridged by localGravityZone
      { x: 990, y: 560, width: 290, height: 24 },
      { x: 1470, y: 540, width: 185, height: 22 },
      { x: 1850, y: 540, width: 330, height: 26 }
    ],
    localGravityZones: [
      { x: 600, y: 200, width: 410, height: 460, gravitySign: 1, gravityScale: 0.42 },
      { x: 1300, y: 120, width: 210, height: 200, gravitySign: -1, gravityScale: 1 }
    ],
    spikes: [{ x: 0, y: 844, width: 2250, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Cross the gravity zones in 5 jumps or fewer',
      labelFr: 'Franchis les zones de gravité en 5 sauts ou moins'
    },
    parTimeMs: 7500,
    parJumps: 4
  }),

  22: buildSignatureLevel(22, {
    width: 2150,
    height: 820,
    roomCameraMode: 'follow',
    phaseTrigger: 'dive',
    archetype: 'dive_phase',
    discoveryBox: {
      enabled: true,
      mechanic: 'Dive-Phase Trigger',
      hintSteps: ['Jumping does NOT flip phase here', 'Tap Dive (↓) mid-air to flip Cyan ↔ Magenta']
    },
    explanations: [
      'Jumping does NOT change phase here — only Dive (↓) flips Cyan ↔ Magenta!',
      'Leap across each gap, then tap Dive mid-air to materialize the next platform.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1990, y: 490 },
    platforms: [
      { x: 40, y: 620, width: 220, height: 26 },
      { x: 410, y: 585, width: 165, height: 22, phase: 'magenta' },
      { x: 730, y: 550, width: 165, height: 22, phase: 'cyan' },
      { x: 1060, y: 575, width: 165, height: 22, phase: 'magenta' },
      { x: 1390, y: 535, width: 165, height: 22, phase: 'cyan' },
      { x: 1740, y: 520, width: 330, height: 26 }
    ],
    spikes: [{ x: 0, y: 804, width: 2150, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Master Dive-Phase in HYPER coherence',
      labelFr: 'Maîtrise la phase au plongeon en HYPER'
    },
    parTimeMs: 7300,
    parJumps: 5
  }),

  26: buildSignatureLevel(26, {
    width: 2050,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'pauli_billiards',
    discoveryBox: {
      enabled: true,
      mechanic: 'Pauli & Pressure Lock',
      hintSteps: [
        'Grab Clone + Pauli to lock the plate',
        'Hold the plate down to open the Iron gate'
      ]
    },
    explanations: [
      'Duplicate a clone, grab the Pauli shockwave orb, and lock the pressure plate.',
      'Blast straight through the unlocked full-height gate into the Iron portal!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1890, y: 530 },
    platforms: [
      { x: 40, y: 620, width: 300, height: 26 },
      { x: 500, y: 585, width: 250, height: 22 },
      { x: 920, y: 560, width: 260, height: 22 },
      { x: 1360, y: 560, width: 620, height: 26 }
    ],
    gates: [{ id: 'gate-fe-1', x: 1680, y: 0, width: 24, height: 560 }],
    pressurePlates: [
      {
        id: 'plate-fe-1',
        x: 1010,
        y: 544,
        width: 84,
        height: 16,
        targetGateId: 'gate-fe-1',
        requireLock: true
      }
    ],
    spikes: [{ x: 0, y: 804, width: 2050, height: 16 }],
    particles: [
      { x: 220, y: 586, type: 'duplicate' },
      { x: 620, y: 551, type: 'pauli' }
    ],
    quantumChallenge: {
      kind: 'max_switches',
      target: 1,
      labelEn: 'Unlock the gate with 1 switch or fewer',
      labelFr: 'Déverrouille la porte en 1 bascule ou moins'
    },
    parTimeMs: 7000,
    parJumps: 3
  }),

  29: buildSignatureLevel(29, {
    width: 2350,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'orbital_slingshot',
    discoveryBox: {
      enabled: true,
      mechanic: 'Orbital Gravity Wells',
      hintSteps: [
        'Attract wells curve your arc upward',
        'Repel wells slingshot you across wide chasms'
      ]
    },
    explanations: [
      'Attracting Gravity Wells pull your trajectory; Repelling Wells launch you forward!',
      'Slingshot across the orbital chasms at top speed.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2190, y: 510 },
    checkpoints: [{ x: 1170, y: 528 }],
    platforms: [
      { x: 40, y: 620, width: 220, height: 26 },
      { x: 430, y: 585, width: 185, height: 22 },
      { x: 840, y: 560, width: 410, height: 24 },
      { x: 1470, y: 535, width: 185, height: 22 },
      { x: 1880, y: 540, width: 390, height: 26 }
    ],
    gravityWells: [
      { x: 350, y: 455, radius: 155, strength: 820, polarity: 'attract' },
      { x: 745, y: 605, radius: 145, strength: 880, polarity: 'repel' },
      { x: 1365, y: 440, radius: 155, strength: 820, polarity: 'attract' },
      { x: 1775, y: 595, radius: 145, strength: 880, polarity: 'repel' }
    ],
    spikes: [{ x: 0, y: 844, width: 2350, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Slingshot across the wells in clean momentum',
      labelFr: 'Enchaîne les orbites sans briser ton élan'
    },
    parTimeMs: 7900,
    parJumps: 4
  }),

  35: buildSignatureLevel(35, {
    width: 2350,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'liquid_plunge',
    discoveryBox: {
      enabled: true,
      mechanic: 'Liquid & Plasma Matter',
      hintSteps: [
        'Plunge into Liquid for buoyant launches',
        'Bounce off Plasma pads across huge voids'
      ]
    },
    explanations: [
      'Skim Liquid basins and launch off Plasma trampolines across wide chasms!',
      'Keep holding forward to ride every bounce straight to the portal.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2190, y: 480 },
    checkpoints: [{ x: 1180, y: 528 }],
    platforms: [
      { x: 40, y: 620, width: 220, height: 26 },
      { x: 410, y: 600, width: 190, height: 48, matterState: 'liquid' },
      { x: 750, y: 580, width: 160, height: 24, matterState: 'plasma' },
      { x: 1080, y: 560, width: 220, height: 24 },
      { x: 1460, y: 550, width: 190, height: 48, matterState: 'liquid' },
      { x: 1790, y: 535, width: 155, height: 24, matterState: 'plasma' },
      { x: 2070, y: 510, width: 220, height: 26 }
    ],
    spikes: [{ x: 0, y: 844, width: 2350, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain liquid and plasma launches in HYPER',
      labelFr: 'Enchaîne fluides et plasmas en cohérence HYPER'
    },
    parTimeMs: 7600,
    parJumps: 5
  }),

  36: buildSignatureLevel(36, {
    width: 2050,
    height: 920,
    roomCameraMode: 'follow',
    noblePlayground: true,
    archetype: 'entangled_ballet',
    explanations: [
      'Krypton Noble Playground: zero spikes, inverted-gravity entanglement.',
      'Guide Alpha and Beta simultaneously across mirrored runways to both portals!'
    ],
    player: { position: { x: 110, y: 728 } },
    door: { x: 1890, y: 730 },
    entanglement: {
      mode: 'inverted_gravity',
      betaSpawn: { x: 110, y: 192 },
      portalMode: 'dual',
      betaDoor: { x: 1890, y: 190 }
    },
    platforms: [
      // Lower floor for Alpha (+g)
      { x: 40, y: 760, width: 260, height: 26 },
      { x: 460, y: 740, width: 220, height: 46, matterState: 'liquid' },
      { x: 860, y: 755, width: 220, height: 26 },
      { x: 1260, y: 740, width: 210, height: 46, matterState: 'liquid' },
      { x: 1660, y: 760, width: 320, height: 26 },
      // Upper mirrored ceiling for Beta (-g): y' = 920 - y - h
      { x: 40, y: 134, width: 260, height: 26 },
      { x: 460, y: 134, width: 220, height: 46, matterState: 'liquid' },
      { x: 860, y: 139, width: 220, height: 26 },
      { x: 1260, y: 134, width: 210, height: 46, matterState: 'liquid' },
      { x: 1660, y: 134, width: 320, height: 26 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Synchronize both twins in 5 jumps or fewer',
      labelFr: 'Synchronise les jumeaux en 5 sauts ou moins'
    },
    parTimeMs: 7100,
    parJumps: 4
  })
};
