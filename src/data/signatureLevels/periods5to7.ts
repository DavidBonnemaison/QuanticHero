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
 * 15 handcrafted signature levels covering Periods 5 to 7 (Z = 37..118).
 */
export const PERIODS_5_TO_7_SIGNATURE_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // PERIOD 5 — Smart Archetypes & Anti-Particule (Z = 37..54)
  // ---------------------------------------------------------------------------
  40: buildSignatureLevel(40, {
    width: 620,
    height: 900,
    roomCameraMode: 'fit',
    archetype: 'living_floor',
    explanations: [
      'Living Floor: Alpha (+g) and Beta (-g) can stand directly on each other!',
      'Walk foot-to-foot across the central void to reach both portals together.'
    ],
    player: { position: { x: 90, y: 418 } },
    door: { x: 530, y: 420 },
    entanglement: {
      mode: 'inverted_gravity',
      betaSpawn: { x: 90, y: 482 },
      allowHeroCollision: true,
      portalMode: 'dual',
      betaDoor: { x: 530, y: 480 }
    },
    platforms: [
      // Left starting ledges (Alpha above, Beta below)
      { x: 20, y: 450, width: 150, height: 22 },
      // Right goal ledges
      { x: 450, y: 450, width: 150, height: 22 },
      // Safety outer guide rails far from center void
      { x: 20, y: 200, width: 150, height: 20 },
      { x: 450, y: 200, width: 150, height: 20 },
      { x: 20, y: 700, width: 150, height: 20 },
      { x: 450, y: 700, width: 150, height: 20 }
    ],
    spikes: [
      { x: 180, y: 884, width: 260, height: 16 },
      { x: 180, y: 0, width: 260, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 2,
      labelEn: 'Cross the void foot-to-foot in 2 jumps or fewer',
      labelFr: 'Traverse le vide pied-contre-pied en 2 sauts ou moins'
    },
    parTimeMs: 9500,
    parJumps: 2
  }),

  42: buildSignatureLevel(42, {
    width: 640,
    height: 940,
    roomCameraMode: 'fit',
    archetype: 'phase_remote',
    explanations: [
      'Phase Remote: Hero A runs a low tunnel with a spiked ceiling — jumping is fatal!',
      'Switch to Clone B in the safe upper chamber to jump and flip Cyan ↔ Magenta remotely.'
    ],
    player: { position: { x: 80, y: 728 } },
    door: { x: 560, y: 730 },
    platforms: [
      // Safe upper chamber for Clone B (accessible via early climb + duplicate)
      { x: 40, y: 360, width: 240, height: 24 },
      { x: 320, y: 360, width: 260, height: 24 },
      // Low tunnel floor & spiked ceiling roof for Hero A
      { x: 20, y: 760, width: 160, height: 26 },
      { x: 200, y: 760, width: 100, height: 22, phase: 'cyan' },
      { x: 320, y: 760, width: 100, height: 22, phase: 'magenta' },
      { x: 440, y: 760, width: 180, height: 26 },
      // Low tunnel ceiling
      { x: 180, y: 620, width: 320, height: 20 },
      // Connecting stepping stones from spawn to upper safe chamber
      { x: 40, y: 630, width: 110, height: 20 },
      { x: 40, y: 500, width: 120, height: 20 }
    ],
    spikes: [
      { x: 190, y: 640, width: 300, height: 18 },
      { x: 0, y: 924, width: 640, height: 16 }
    ],
    particles: [{ x: 135, y: 728, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 4,
      labelEn: 'Remote-switch through the tunnel in 4 switches or fewer',
      labelFr: 'Télécommande la phase en 4 bascules ou moins'
    },
    parTimeMs: 14000,
    parJumps: 6
  }),

  47: buildSignatureLevel(47, {
    width: 540,
    height: 2300,
    roomCameraMode: 'tower',
    cosmicClone: { delayMs: 1500, startAfterMs: 600 },
    archetype: 'antimatter_pursuit',
    explanations: [
      'An Antimatter Cosmic Clone traces your exact path 1.5 seconds behind you.',
      'Never hesitate or backtrack — keep climbing nonstop to the portal!'
    ],
    player: { position: { x: 90, y: 2188 } },
    door: { x: 440, y: 130 },
    checkpoints: [{ x: 270, y: 1168 }],
    platforms: [
      { x: 20, y: 2220, width: 220, height: 28 },
      { x: 270, y: 2100, width: 200, height: 22 },
      { x: 60, y: 1980, width: 200, height: 22 },
      { x: 270, y: 1860, width: 200, height: 22 },
      { x: 60, y: 1740, width: 200, height: 22 },
      { x: 270, y: 1620, width: 200, height: 22 },
      { x: 60, y: 1500, width: 200, height: 22 },
      { x: 270, y: 1380, width: 200, height: 22 },
      { x: 80, y: 1290, width: 190, height: 22 },
      // Mid checkpoint
      { x: 170, y: 1200, width: 200, height: 24 },
      // Upper pursuit sprint
      { x: 280, y: 1080, width: 200, height: 22 },
      { x: 60, y: 960, width: 200, height: 22 },
      { x: 280, y: 840, width: 200, height: 22 },
      { x: 60, y: 720, width: 200, height: 22 },
      { x: 280, y: 600, width: 200, height: 22 },
      { x: 60, y: 480, width: 200, height: 22 },
      { x: 270, y: 360, width: 200, height: 22 },
      { x: 90, y: 255, width: 190, height: 22 },
      // Summit
      { x: 330, y: 160, width: 180, height: 26 }
    ],
    spikes: [{ x: 0, y: 2284, width: 540, height: 16 }],
    particles: [
      { x: 160, y: 1945, type: 'speed' },
      { x: 370, y: 1045, type: 'speed' },
      { x: 160, y: 445, type: 'speed' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun the antimatter clone in HYPER coherence',
      labelFr: 'Sème ton clone d’antimatière en cohérence HYPER'
    },
    parTimeMs: 20000,
    parJumps: 16
  }),

  50: buildSignatureLevel(50, {
    width: 540,
    height: 2100,
    roomCameraMode: 'tower',
    archetype: 'broglie_wave_bridge',
    explanations: [
      'Collect Condense orbs and trigger [⚡] (◈) to solidify your de Broglie wave trail.',
      'Build temporary quantum scaffolds mid-air to bridge wide vertical gaps!'
    ],
    player: { position: { x: 90, y: 1988 } },
    door: { x: 440, y: 140 },
    checkpoints: [{ x: 270, y: 1068 }],
    platforms: [
      { x: 20, y: 2020, width: 210, height: 28 },
      { x: 310, y: 1810, width: 180, height: 22 },
      { x: 60, y: 1580, width: 180, height: 22 },
      { x: 310, y: 1340, width: 180, height: 22 },
      // Checkpoint terrace
      { x: 170, y: 1100, width: 200, height: 24 },
      { x: 60, y: 870, width: 180, height: 22 },
      { x: 310, y: 630, width: 180, height: 22 },
      { x: 60, y: 390, width: 180, height: 22 },
      // Summit
      { x: 330, y: 170, width: 180, height: 26 }
    ],
    spikes: [{ x: 0, y: 2084, width: 540, height: 16 }],
    particles: [
      { x: 210, y: 1930, type: 'condense' },
      { x: 270, y: 1710, type: 'condense' },
      { x: 220, y: 1470, type: 'condense' },
      { x: 270, y: 1230, type: 'condense' },
      { x: 210, y: 980, type: 'condense' },
      { x: 260, y: 750, type: 'condense' },
      { x: 220, y: 510, type: 'condense' },
      { x: 260, y: 280, type: 'condense' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Climb the wave bridge in 6 jumps or fewer',
      labelFr: 'Gravis le pont d’onde en 6 sauts ou moins'
    },
    parTimeMs: 18000,
    parJumps: 6
  }),

  54: buildSignatureLevel(54, {
    width: 540,
    height: 2200,
    roomCameraMode: 'tower',
    noblePlayground: true,
    archetype: 'plasma_bumper_symphony',
    explanations: [
      'Xenon Noble Playground: zero spikes, giant Plasma trampolines & Gravity Wells.',
      'Chain 45° bumpers and orbital slingshots into one seamless vertical symphony!'
    ],
    player: { position: { x: 90, y: 2088 } },
    door: { x: 440, y: 130 },
    platforms: [
      // Giant plasma trampoline floor
      { x: 20, y: 2120, width: 500, height: 32, matterState: 'plasma' },
      { x: 310, y: 1740, width: 170, height: 24, matterState: 'plasma' },
      { x: 60, y: 1360, width: 170, height: 24, matterState: 'plasma' },
      { x: 310, y: 980, width: 170, height: 24, matterState: 'plasma' },
      { x: 60, y: 600, width: 170, height: 24, matterState: 'plasma' },
      // Summit
      { x: 330, y: 160, width: 180, height: 26 }
    ],
    directionalBumpers: [
      { x: 240, y: 1930, radius: 24, angleDeg: -45, speed: 640 },
      { x: 410, y: 1550, radius: 24, angleDeg: -135, speed: 640 },
      { x: 130, y: 1170, radius: 24, angleDeg: -45, speed: 640 },
      { x: 410, y: 790, radius: 24, angleDeg: -135, speed: 640 },
      { x: 220, y: 370, radius: 24, angleDeg: -45, speed: 620 }
    ],
    gravityWells: [
      { x: 270, y: 1550, radius: 160, strength: 1200, polarity: 'attract' },
      { x: 270, y: 790, radius: 160, strength: 1300, polarity: 'repel' }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Complete the Xenon symphony in HYPER coherence',
      labelFr: 'Termine la symphonie Xénon en cohérence HYPER'
    },
    parTimeMs: 15000,
    parJumps: 3
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 6 — Trous de Ver, Métronome & Mercure (Z = 55..86)
  // ---------------------------------------------------------------------------
  55: buildSignatureLevel(55, {
    width: 620,
    height: 960,
    roomCameraMode: 'fit',
    archetype: 'perpetual_metronome',
    explanations: [
      'Perpetual Metronome: duplicate a clone into the twin-wall bounce pit.',
      'Your clone rebounds between the walls over a 650 ms decay plate to keep the gate open!'
    ],
    player: { position: { x: 80, y: 788 } },
    door: { x: 520, y: 290 },
    platforms: [
      // Base launch platform
      { x: 20, y: 820, width: 220, height: 26 },
      // Twin-wall metronome pit with 650ms decay plate floor
      { x: 240, y: 680, width: 22, height: 166, kind: 'wall' },
      { x: 420, y: 680, width: 22, height: 166, kind: 'wall' },
      { x: 262, y: 820, width: 158, height: 22, decayMs: 650 },
      // Climb to gated summit
      { x: 40, y: 690, width: 160, height: 22 },
      { x: 60, y: 565, width: 170, height: 22 },
      { x: 220, y: 445, width: 170, height: 22 },
      // Gated goal balcony
      { x: 260, y: 320, width: 320, height: 26 }
    ],
    gates: [{ id: 'gate-cs-1', x: 400, y: 180, width: 22, height: 140 }],
    pressurePlates: [
      {
        id: 'plate-cs-1',
        x: 305,
        y: 804,
        width: 72,
        height: 16,
        targetGateId: 'gate-cs-1'
      }
    ],
    spikes: [{ x: 0, y: 944, width: 620, height: 16 }],
    particles: [{ x: 160, y: 788, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 2,
      labelEn: 'Run the metronome with 2 clone switches or fewer',
      labelFr: 'Active le métronome en 2 bascules ou moins'
    },
    parTimeMs: 14000,
    parJumps: 5
  }),

  68: buildSignatureLevel(68, {
    width: 620,
    height: 960,
    roomCameraMode: 'fit',
    archetype: 'midair_assist',
    explanations: [
      'Assist Pass: jump to hit the suspended auto-switch plate at your apex!',
      'Control instantly transfers to your waiting clone to dash through the open gate.'
    ],
    player: { position: { x: 80, y: 788 } },
    door: { x: 530, y: 510 },
    platforms: [
      // Lower runway & clone staging ledge
      { x: 20, y: 820, width: 340, height: 26 },
      { x: 200, y: 685, width: 150, height: 20 },
      // Upper gated runway to door
      { x: 320, y: 540, width: 280, height: 26 },
      { x: 100, y: 540, width: 170, height: 22 }
    ],
    gates: [{ id: 'gate-er-1', x: 430, y: 400, width: 22, height: 140 }],
    pressurePlates: [
      {
        id: 'plate-er-1',
        x: 235,
        y: 669,
        width: 80,
        height: 16,
        targetGateId: 'gate-er-1',
        autoSwitchOnTrigger: true
      }
    ],
    spikes: [{ x: 0, y: 944, width: 620, height: 16 }],
    particles: [{ x: 160, y: 788, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Complete the assist pass in 3 jumps or fewer',
      labelFr: 'Réussis la passe décisive en 3 sauts ou moins'
    },
    parTimeMs: 11000,
    parJumps: 3
  }),

  74: buildSignatureLevel(74, {
    width: 560,
    height: 1900,
    roomCameraMode: 'tower',
    archetype: 'gravitational_cannon',
    explanations: [
      'Gravitational Cannon: fall between the vertical Wormholes to build terminal speed.',
      'Step into the side exit portal for a supersonic lateral ejection straight to the door!'
    ],
    player: { position: { x: 90, y: 148 } },
    door: { x: 480, y: 950 },
    platforms: [
      // Top drop ledge
      { x: 20, y: 180, width: 190, height: 24 },
      // Vertical shaft framing walls
      { x: 190, y: 204, width: 20, height: 1420 },
      { x: 350, y: 204, width: 20, height: 640 },
      { x: 350, y: 1060, width: 20, height: 560 },
      // Mid-shaft cannon exit platform & far goal ledge
      { x: 40, y: 980, width: 120, height: 22 },
      { x: 410, y: 980, width: 130, height: 26 },
      // Bottom safety catcher
      { x: 20, y: 1830, width: 520, height: 28 }
    ],
    wormholes: [
      {
        id: 'wh-w-loop',
        inX: 280,
        inY: 1680,
        inNormalAngleDeg: -90,
        outX: 280,
        outY: 220,
        outNormalAngleDeg: 90,
        color: '#38bdf8'
      },
      {
        id: 'wh-w-cannon',
        inX: 280,
        inY: 1790,
        inNormalAngleDeg: -90,
        outX: 110,
        outY: 945,
        outNormalAngleDeg: 0,
        color: '#f59e0b'
      }
    ],
    spikes: [
      { x: 20, y: 1812, width: 150, height: 18 },
      { x: 390, y: 1812, width: 150, height: 18 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 2,
      labelEn: 'Fire the gravity cannon in 2 jumps or fewer',
      labelFr: 'Déclenche le canon gravitationnel en 2 sauts ou moins'
    },
    parTimeMs: 11000,
    parJumps: 2
  }),

  79: buildSignatureLevel(79, {
    width: 600,
    height: 940,
    roomCameraMode: 'fit',
    timeLoop: { cycleMs: 8000, maxEchoes: 2 },
    archetype: 'cooperative_echo',
    explanations: [
      'Chrono-Loop: stand on the pressure plate during Loop 1, then press [⚡] (⟲).',
      'In Loop 2, your recorded Echo holds the gate open while you sprint to the portal!'
    ],
    player: { position: { x: 80, y: 768 } },
    door: { x: 510, y: 310 },
    platforms: [
      { x: 20, y: 800, width: 320, height: 26 },
      { x: 340, y: 685, width: 180, height: 22 },
      { x: 100, y: 570, width: 180, height: 22 },
      { x: 300, y: 455, width: 180, height: 22 },
      // Gated goal platform
      { x: 240, y: 340, width: 330, height: 26 }
    ],
    gates: [{ id: 'gate-au-1', x: 390, y: 200, width: 22, height: 140 }],
    pressurePlates: [
      {
        id: 'plate-au-1',
        x: 190,
        y: 784,
        width: 72,
        height: 16,
        targetGateId: 'gate-au-1'
      }
    ],
    spikes: [{ x: 0, y: 924, width: 600, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Solve the cooperative echo in 1 loop or fewer',
      labelFr: 'Résous l’écho coopératif en 1 boucle ou moins'
    },
    parTimeMs: 13000,
    parJumps: 5
  }),

  80: buildSignatureLevel(80, {
    width: 540,
    height: 2400,
    roomCameraMode: 'tower',
    archetype: 'mercury_portals_tower',
    explanations: [
      'Dive into Liquid Mercury basins and warp through 3 linked Wormhole pairs.',
      'Trigger Time Dilation orbs to thread narrow portal trajectories with precision.'
    ],
    player: { position: { x: 90, y: 2288 } },
    door: { x: 440, y: 130 },
    checkpoints: [
      { x: 270, y: 1528 },
      { x: 270, y: 808 }
    ],
    platforms: [
      // Section 1
      { x: 20, y: 2320, width: 200, height: 28 },
      { x: 240, y: 2230, width: 180, height: 95, matterState: 'liquid' },
      { x: 60, y: 1890, width: 190, height: 22 },
      // Checkpoint 1
      { x: 170, y: 1560, width: 200, height: 24 },
      // Section 2
      { x: 280, y: 1390, width: 180, height: 95, matterState: 'liquid' },
      { x: 60, y: 1090, width: 190, height: 22 },
      // Checkpoint 2
      { x: 170, y: 840, width: 200, height: 24 },
      // Section 3
      { x: 270, y: 650, width: 180, height: 95, matterState: 'liquid' },
      { x: 60, y: 370, width: 180, height: 22 },
      // Summit
      { x: 330, y: 160, width: 180, height: 26 }
    ],
    wormholes: [
      {
        id: 'wh-hg-1',
        inX: 430,
        inY: 2020,
        inNormalAngleDeg: -90,
        outX: 150,
        outY: 1840,
        outNormalAngleDeg: -45,
        color: '#22d3ee'
      },
      {
        id: 'wh-hg-2',
        inX: 430,
        inY: 1210,
        inNormalAngleDeg: -90,
        outX: 150,
        outY: 1040,
        outNormalAngleDeg: -45,
        color: '#a855f7'
      },
      {
        id: 'wh-hg-3',
        inX: 430,
        inY: 470,
        inNormalAngleDeg: -90,
        outX: 250,
        outY: 260,
        outNormalAngleDeg: -30,
        color: '#34d399'
      }
    ],
    spikes: [
      { x: 20, y: 1990, width: 60, height: 18 },
      { x: 20, y: 1200, width: 60, height: 18 },
      { x: 0, y: 2384, width: 540, height: 16 }
    ],
    particles: [
      { x: 330, y: 2150, type: 'timeDilation' },
      { x: 360, y: 1320, type: 'timeDilation' },
      { x: 350, y: 580, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Conquer the Mercury tower in HYPER coherence',
      labelFr: 'Dompte la tour de Mercure en cohérence HYPER'
    },
    parTimeMs: 22000,
    parJumps: 9
  }),

  86: buildSignatureLevel(86, {
    width: 580,
    height: 980,
    roomCameraMode: 'fit',
    noblePlayground: true,
    timeLoop: { cycleMs: 9000, maxEchoes: 2 },
    archetype: 'temporal_relay',
    explanations: [
      'Radon Noble Playground: zero spikes, Chrono-Loop + Time Dilation relay.',
      'Trigger Time Dilation in Loop 1 so Loop 2 crosses the 350 ms decay bridge!'
    ],
    player: { position: { x: 80, y: 788 } },
    door: { x: 490, y: 310 },
    platforms: [
      { x: 20, y: 820, width: 240, height: 26 },
      // Ultra-fast 350ms decay bridge
      { x: 290, y: 710, width: 110, height: 20, decayMs: 350 },
      { x: 130, y: 595, width: 110, height: 20, decayMs: 350 },
      { x: 290, y: 480, width: 110, height: 20, decayMs: 350 },
      { x: 140, y: 370, width: 110, height: 20, decayMs: 350 },
      // Goal platform
      { x: 340, y: 340, width: 220, height: 26 }
    ],
    spikes: [],
    particles: [
      { x: 185, y: 788, type: 'timeDilation' },
      { x: 345, y: 675, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Cross the temporal relay in 1 loop or fewer',
      labelFr: 'Franchis le relais temporel en 1 boucle ou moins'
    },
    parTimeMs: 13000,
    parJumps: 5
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 7 — Schrödinger, Tentation Inversée & Apothéose (Z = 87..118)
  // ---------------------------------------------------------------------------
  88: buildSignatureLevel(88, {
    width: 580,
    height: 1020,
    roomCameraMode: 'fit',
    archetype: 'conservation_cage',
    explanations: [
      'Conservation Cage: DO NOT touch the tempting orbs along your path!',
      'Collecting any bait orb restores the ephemeral golden cage around the portal.'
    ],
    player: { position: { x: 80, y: 868 } },
    door: { x: 480, y: 210 },
    platforms: [
      { x: 20, y: 900, width: 220, height: 26 },
      { x: 280, y: 785, width: 220, height: 22 },
      { x: 60, y: 665, width: 220, height: 22 },
      { x: 280, y: 545, width: 220, height: 22 },
      { x: 60, y: 425, width: 220, height: 22 },
      { x: 220, y: 315, width: 160, height: 22 },
      // Goal platform
      { x: 380, y: 240, width: 180, height: 26 },
      // Ephemeral golden cage walls that close if a bait orb is touched
      { x: 390, y: 110, width: 20, height: 130, ephemeral: true },
      { x: 390, y: 110, width: 160, height: 20, ephemeral: true }
    ],
    spikes: [{ x: 0, y: 1004, width: 580, height: 16 }],
    particles: [
      { x: 370, y: 745, type: 'speed', restoresEphemeral: true },
      { x: 170, y: 625, type: 'lowGravity', restoresEphemeral: true },
      { x: 370, y: 505, type: 'speed', restoresEphemeral: true },
      { x: 170, y: 385, type: 'lowGravity', restoresEphemeral: true }
    ],
    quantumChallenge: {
      kind: 'no_particles',
      labelEn: 'Reach the portal without touching any orb',
      labelFr: 'Atteins le portail sans toucher aucun orbe'
    },
    parTimeMs: 12000,
    parJumps: 6
  }),

  92: buildSignatureLevel(92, {
    width: 600,
    height: 1040,
    roomCameraMode: 'fit',
    archetype: 'blind_lighthouse',
    explanations: [
      'Superposed spikes are only lethal when swept by the rotating Observer Beam.',
      'Press [⚡] (◉) to observe and lock the superposed bridge at the top!'
    ],
    player: { position: { x: 80, y: 868 } },
    door: { x: 510, y: 210 },
    observerBeams: [{ x: 300, y: 520, sweepAngleDeg: 180, speedDegPerSec: 42, range: 360 }],
    platforms: [
      { x: 20, y: 900, width: 540, height: 26 },
      { x: 320, y: 780, width: 220, height: 22 },
      { x: 60, y: 660, width: 240, height: 22 },
      { x: 300, y: 540, width: 240, height: 22 },
      { x: 60, y: 420, width: 220, height: 22 },
      { x: 40, y: 240, width: 160, height: 26 },
      // Superposed bridge to observe & freeze across the summit gap
      {
        x: 220,
        y: 240,
        width: 170,
        height: 22,
        superposition: {
          altX: 220,
          altY: 120,
          periodMs: 2800,
          lockDurationMs: 3200
        }
      },
      // Goal platform
      { x: 410, y: 240, width: 170, height: 26 }
    ],
    spikes: [
      {
        x: 230,
        y: 882,
        width: 120,
        height: 18,
        superposition: { altX: 230, altY: 720, periodMs: 2600, lockDurationMs: 2800 }
      },
      {
        x: 140,
        y: 642,
        width: 100,
        height: 18,
        superposition: { altX: 140, altY: 500, periodMs: 2400, lockDurationMs: 2800 }
      },
      {
        x: 360,
        y: 522,
        width: 100,
        height: 18,
        superposition: { altX: 360, altY: 380, periodMs: 2400, lockDurationMs: 2800 }
      },
      { x: 0, y: 1024, width: 600, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_observations',
      target: 2,
      labelEn: 'Freeze the bridge in 2 observations or fewer',
      labelFr: 'Fige le pont en 2 observations ou moins'
    },
    parTimeMs: 14000,
    parJumps: 7
  }),

  100: buildSignatureLevel(100, {
    width: 580,
    height: 1020,
    roomCameraMode: 'fit',
    timeLoop: { cycleMs: 7500, maxEchoes: 2 },
    surfableGhost: true,
    archetype: 'temporal_surf',
    explanations: [
      'Temporal Surf: record a jump arc in Loop 1, then press [⚡] (⟲).',
      'In Loop 2, bounce right off your own Echo’s head to reach the high cornice!'
    ],
    player: { position: { x: 90, y: 848 } },
    door: { x: 480, y: 210 },
    platforms: [
      { x: 20, y: 880, width: 320, height: 28 },
      // High cornice requiring a ghost-surf boost
      { x: 260, y: 640, width: 220, height: 24 },
      { x: 70, y: 495, width: 200, height: 22 },
      // Summit cornice requiring second jump/surf
      { x: 350, y: 240, width: 200, height: 26 }
    ],
    spikes: [{ x: 0, y: 1004, width: 580, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Surf your echo to the top in 1 loop or fewer',
      labelFr: 'Surfe ton écho jusqu’au sommet en 1 boucle ou moins'
    },
    parTimeMs: 13000,
    parJumps: 5
  }),

  118: buildSignatureLevel(118, {
    width: 580,
    height: 2600,
    roomCameraMode: 'tower',
    surfableGhost: true,
    timeLoop: { cycleMs: 9000, maxEchoes: 2 },
    archetype: 'quantum_apotheosis',
    explanations: [
      'Act 1: Phase platforms & BPM Rhythm Lasers. Act 2: Gravity Wells, Wormhole & Tunnel.',
      'Act 3: Surf your own Chrono-Echo to reach the cosmic Oganesson portal!'
    ],
    player: { position: { x: 90, y: 2488 } },
    door: { x: 470, y: 130 },
    checkpoints: [
      { x: 290, y: 1728 },
      { x: 290, y: 888 }
    ],
    platforms: [
      // Act 1: Phase + Rhythm Lasers (2520 -> 1760)
      { x: 20, y: 2520, width: 220, height: 28 },
      { x: 290, y: 2405, width: 190, height: 22, phase: 'magenta' },
      { x: 70, y: 2290, width: 190, height: 22, phase: 'cyan' },
      { x: 290, y: 2175, width: 190, height: 22, phase: 'magenta' },
      { x: 70, y: 2060, width: 190, height: 22, phase: 'cyan' },
      { x: 290, y: 1945, width: 190, height: 22, phase: 'magenta' },
      { x: 90, y: 1850, width: 170, height: 22, phase: 'cyan' },
      // Checkpoint 1 (Act 1 -> Act 2)
      { x: 190, y: 1760, width: 200, height: 24 },
      // Act 2: Orbital Gravity Wells + Wormhole + Tunnel (1760 -> 920)
      { x: 350, y: 1500, width: 170, height: 22 },
      { x: 60, y: 1260, width: 220, height: 22 },
      // Thin tunnel wall on Act 2 exit ledge
      { x: 220, y: 1140, width: 20, height: 120 },
      { x: 340, y: 1040, width: 180, height: 22 },
      // Checkpoint 2 (Act 2 -> Act 3)
      { x: 190, y: 920, width: 200, height: 24 },
      // Act 3: Final Ghost Surf ascent (920 -> 160)
      { x: 70, y: 690, width: 220, height: 24 },
      { x: 300, y: 460, width: 210, height: 24 },
      { x: 110, y: 315, width: 190, height: 22 },
      // Cosmic Portal Summit
      { x: 360, y: 160, width: 190, height: 28 }
    ],
    rhythmLasers: [
      {
        id: 'laser-og-1',
        x: 20,
        y: 2230,
        width: 540,
        height: 14,
        periodBeats: 2,
        activeBeats: [0]
      },
      { id: 'laser-og-2', x: 20, y: 2000, width: 540, height: 14, periodBeats: 2, activeBeats: [1] }
    ],
    gravityWells: [
      { x: 290, y: 1610, radius: 175, strength: 1350, polarity: 'attract' },
      { x: 290, y: 1380, radius: 170, strength: 1400, polarity: 'repel' }
    ],
    wormholes: [
      {
        id: 'wh-og-1',
        inX: 460,
        inY: 1440,
        inNormalAngleDeg: -90,
        outX: 110,
        outY: 1210,
        outNormalAngleDeg: 0,
        color: '#f43f5e'
      }
    ],
    spikes: [{ x: 0, y: 2584, width: 580, height: 16 }],
    particles: [{ x: 175, y: 1228, type: 'tunnel' }],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Ascend Oganesson in HYPER coherence',
      labelFr: 'Termine l’Apothéose Oganesson en HYPER'
    },
    parTimeMs: 28000,
    parJumps: 14
  })
};
