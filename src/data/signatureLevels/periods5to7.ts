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
 * 15 handcrafted horizontal/diagonal momentum signature levels covering Periods 5 to 7 (Z = 37..118).
 */
export const PERIODS_5_TO_7_SIGNATURE_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // PERIOD 5 — Smart Archetypes & Anti-Particule (Z = 37..54)
  // ---------------------------------------------------------------------------
  40: buildSignatureLevel(40, {
    width: 2050,
    height: 920,
    roomCameraMode: 'follow',
    archetype: 'living_floor',
    discoveryBox: {
      enabled: true,
      mechanic: 'Entangled Living Floor',
      hintSteps: [
        'Alpha (+g) and Beta (-g) move in unison',
        'Sync both twins into the dual portals'
      ]
    },
    explanations: [
      'Living Floor: Alpha (+g) and Beta (-g) sprint across mirrored lanes and can collide mid-air!',
      'Keep both twins synchronized into the dual portals at the end of the corridor.'
    ],
    player: { position: { x: 110, y: 728 } },
    door: { x: 1890, y: 730 },
    entanglement: {
      mode: 'inverted_gravity',
      betaSpawn: { x: 110, y: 192 },
      allowHeroCollision: true,
      portalMode: 'dual',
      betaDoor: { x: 1890, y: 190 }
    },
    platforms: [
      // Lower floor for Alpha (+g)
      { x: 40, y: 760, width: 250, height: 26 },
      { x: 460, y: 735, width: 190, height: 26 },
      { x: 830, y: 710, width: 190, height: 26 },
      { x: 1210, y: 735, width: 190, height: 26 },
      { x: 1620, y: 760, width: 350, height: 26 },
      // Upper mirrored ceiling for Beta (-g): y' = 920 - y - h
      { x: 40, y: 134, width: 250, height: 26 },
      { x: 460, y: 159, width: 190, height: 26 },
      { x: 830, y: 184, width: 190, height: 26 },
      { x: 1210, y: 159, width: 190, height: 26 },
      { x: 1620, y: 134, width: 350, height: 26 }
    ],
    spikes: [
      { x: 340, y: 904, width: 1320, height: 16 },
      { x: 340, y: 0, width: 1320, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Cross the living corridor in 5 jumps or fewer',
      labelFr: 'Traverse le couloir vivant en 5 sauts ou moins'
    },
    parTimeMs: 7000,
    parJumps: 4
  }),

  42: buildSignatureLevel(42, {
    width: 2150,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'phase_remote',
    explanations: [
      'Phase Remote: duplicate a clone, flip Cyan ↔ Magenta ledges, and lock the gate plate!',
      'Keep your speed across every phased span straight into the Molybdenum portal.'
    ],
    player: { position: { x: 100, y: 608 } },
    door: { x: 1990, y: 550 },
    platforms: [
      { x: 40, y: 640, width: 270, height: 26 },
      { x: 440, y: 615, width: 165, height: 22, phase: 'magenta' },
      { x: 740, y: 590, width: 165, height: 22, phase: 'cyan' },
      { x: 1040, y: 575, width: 165, height: 22, phase: 'magenta' },
      // Dedicated solid lock terrace for plate-mo-1
      { x: 1320, y: 580, width: 220, height: 22 },
      // Final gated runway
      { x: 1660, y: 580, width: 420, height: 26 }
    ],
    gates: [{ id: 'gate-mo-1', x: 1820, y: 0, width: 24, height: 580 }],
    pressurePlates: [
      {
        id: 'plate-mo-1',
        x: 1390,
        y: 564,
        width: 84,
        height: 16,
        targetGateId: 'gate-mo-1',
        requireLock: true
      }
    ],
    spikes: [{ x: 0, y: 824, width: 2150, height: 16 }],
    particles: [{ x: 220, y: 606, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 4,
      labelEn: 'Remote-switch through the corridor in 4 switches or fewer',
      labelFr: 'Télécommande la phase en 4 bascules ou moins'
    },
    parTimeMs: 7200,
    parJumps: 5
  }),

  47: buildSignatureLevel(47, {
    width: 2650,
    height: 840,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1500, startAfterMs: 600 },
    archetype: 'antimatter_pursuit',
    discoveryBox: {
      enabled: true,
      mechanic: 'Antimatter Cosmic Clone',
      hintSteps: [
        'Your antimatter shadow traces 1.5s behind',
        'Grab Speed orbs and vault the void — never stop!'
      ]
    },
    explanations: [
      'An Antimatter Cosmic Clone traces your exact path 1.5 seconds behind you.',
      'Grab the Speed orbs to clear the 475px speed void and outpace your shadow!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2490, y: 490 },
    checkpoints: [{ x: 1410, y: 528 }],
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      // 475px slight-rise speed chasm (impossible without Speed orb!)
      { x: 775, y: 590, width: 190, height: 22 },
      { x: 1120, y: 560, width: 410, height: 24 },
      // Second crisp chase section
      { x: 1710, y: 540, width: 175, height: 22 },
      { x: 2060, y: 520, width: 170, height: 22 },
      { x: 2350, y: 520, width: 240, height: 26 }
    ],
    spikes: [{ x: 0, y: 824, width: 2650, height: 16 }],
    particles: [
      { x: 220, y: 586, type: 'speed' },
      { x: 1410, y: 526, type: 'speed' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun the antimatter clone in HYPER coherence',
      labelFr: 'Sème ton clone d’antimatière en cohérence HYPER'
    },
    parTimeMs: 7600,
    parJumps: 5
  }),

  50: buildSignatureLevel(50, {
    width: 2600,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'broglie_wave_bridge',
    discoveryBox: {
      enabled: true,
      mechanic: 'De Broglie Wave Bridge',
      hintSteps: [
        'Grab Condense orbs before massive voids',
        'Tap [⚡] mid-air to solidify your wave trail'
      ]
    },
    explanations: [
      'Collect Condense orbs and trigger [⚡] (◈) to solidify your de Broglie wave trail.',
      'Crystallize mid-air scaffolds to clear the giant 480px Tin chasms!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2440, y: 510 },
    checkpoints: [{ x: 1290, y: 548 }],
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      // Giant 480px chasm 1 (impossible without de Broglie Condense!)
      { x: 780, y: 600, width: 200, height: 22 },
      // Checkpoint terrace
      { x: 1140, y: 580, width: 260, height: 24 },
      // Giant 480px chasm 2 (impossible without de Broglie Condense!)
      { x: 1880, y: 560, width: 190, height: 22 },
      { x: 2230, y: 540, width: 310, height: 26 }
    ],
    spikes: [{ x: 0, y: 824, width: 2600, height: 16 }],
    particles: [
      { x: 220, y: 586, type: 'condense' },
      { x: 1310, y: 546, type: 'condense' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Cross the wave chasms in 8 jumps or fewer',
      labelFr: 'Franchis les gouffres d’onde en 8 sauts ou moins'
    },
    parTimeMs: 8600,
    parJumps: 6
  }),

  54: buildSignatureLevel(54, {
    width: 2500,
    height: 880,
    roomCameraMode: 'follow',
    noblePlayground: true,
    archetype: 'plasma_bumper_symphony',
    explanations: [
      'Xenon Noble Playground: zero spikes, Plasma trampolines, 45° Bumpers & Gravity Wells!',
      'Launch across the neon skyway in one continuous symphony.'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 2340, y: 510 },
    platforms: [
      { x: 40, y: 660, width: 240, height: 28 },
      { x: 460, y: 620, width: 175, height: 24, matterState: 'plasma' },
      { x: 860, y: 575, width: 195, height: 24 },
      { x: 1260, y: 555, width: 175, height: 24, matterState: 'plasma' },
      { x: 1670, y: 540, width: 185, height: 24 },
      { x: 2050, y: 540, width: 370, height: 28 }
    ],
    directionalBumpers: [
      { x: 375, y: 610, radius: 24, angleDeg: -38, speed: 570 },
      { x: 1170, y: 525, radius: 24, angleDeg: -38, speed: 590 },
      { x: 1955, y: 495, radius: 24, angleDeg: -35, speed: 570 }
    ],
    gravityWells: [
      { x: 750, y: 465, radius: 150, strength: 860, polarity: 'attract' },
      { x: 1565, y: 595, radius: 145, strength: 900, polarity: 'repel' }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Complete the Xenon symphony in HYPER coherence',
      labelFr: 'Termine la symphonie Xénon en cohérence HYPER'
    },
    parTimeMs: 7900,
    parJumps: 5
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 6 — Trous de Ver, Métronome & Mercure (Z = 55..86)
  // ---------------------------------------------------------------------------
  55: buildSignatureLevel(55, {
    width: 2100,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'perpetual_metronome',
    explanations: [
      'Perpetual Metronome: sprint across the 650 ms decay bridge and lock the gate with a clone!',
      'Keep your momentum through the unlocked barrier straight into the Cesium portal.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1940, y: 530 },
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      { x: 460, y: 595, width: 170, height: 22, decayMs: 650 },
      { x: 790, y: 575, width: 240, height: 22 },
      { x: 1190, y: 560, width: 170, height: 22, decayMs: 650 },
      { x: 1520, y: 560, width: 500, height: 26 },
      // Metronome neon rebound wall behind finish
      { x: 2044, y: 320, width: 22, height: 260, kind: 'wall' }
    ],
    gates: [{ id: 'gate-cs-1', x: 1740, y: 0, width: 24, height: 560 }],
    pressurePlates: [
      {
        id: 'plate-cs-1',
        x: 870,
        y: 559,
        width: 84,
        height: 16,
        targetGateId: 'gate-cs-1',
        requireLock: true
      }
    ],
    spikes: [{ x: 0, y: 804, width: 2100, height: 16 }],
    particles: [{ x: 210, y: 586, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 2,
      labelEn: 'Run the metronome with 2 clone switches or fewer',
      labelFr: 'Active le métronome en 2 bascules ou moins'
    },
    parTimeMs: 7400,
    parJumps: 4
  }),

  68: buildSignatureLevel(68, {
    width: 2100,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'midair_assist',
    explanations: [
      'Assist Pass: duplicate and lock the auto-switch plate on the mid-course terrace!',
      'Dash straight through the unlocked full-height gate to the Erbium portal.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1940, y: 510 },
    platforms: [
      { x: 40, y: 620, width: 270, height: 26 },
      { x: 470, y: 585, width: 200, height: 22 },
      { x: 850, y: 560, width: 240, height: 22 },
      { x: 1270, y: 540, width: 760, height: 26 }
    ],
    gates: [{ id: 'gate-er-1', x: 1720, y: 0, width: 24, height: 540 }],
    pressurePlates: [
      {
        id: 'plate-er-1',
        x: 930,
        y: 544,
        width: 84,
        height: 16,
        targetGateId: 'gate-er-1',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    spikes: [{ x: 0, y: 804, width: 2100, height: 16 }],
    particles: [{ x: 220, y: 586, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Complete the assist pass in 4 jumps or fewer',
      labelFr: 'Réussis la passe décisive en 4 sauts ou moins'
    },
    parTimeMs: 7000,
    parJumps: 3
  }),

  74: buildSignatureLevel(74, {
    width: 2450,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'gravitational_cannon',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wormhole Cannons',
      hintSteps: ['Enter Wormholes to warp across huge voids', 'Your velocity is conserved on warp']
    },
    explanations: [
      'Gravitational Cannon: warp through paired Wormholes to conserve full horizontal speed!',
      'Launch across two massive Tungsten chasms straight into the portal.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2290, y: 510 },
    platforms: [
      { x: 40, y: 620, width: 280, height: 26 },
      // Wormhole 1 jumps across a 560px chasm
      { x: 880, y: 580, width: 340, height: 24 },
      // Wormhole 2 jumps across a 580px chasm
      { x: 1800, y: 540, width: 580, height: 26 }
    ],
    wormholes: [
      {
        id: 'wh-w-1',
        inX: 310,
        inY: 575,
        inNormalAngleDeg: 180,
        outX: 930,
        outY: 530,
        outNormalAngleDeg: 0,
        color: '#38bdf8'
      },
      {
        id: 'wh-w-2',
        inX: 1210,
        inY: 535,
        inNormalAngleDeg: 180,
        outX: 1860,
        outY: 495,
        outNormalAngleDeg: 0,
        color: '#f59e0b'
      }
    ],
    spikes: [{ x: 0, y: 844, width: 2450, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Fire the wormhole cannons in 3 jumps or fewer',
      labelFr: 'Déclenche les canons à trous de ver en 3 sauts ou moins'
    },
    parTimeMs: 6500,
    parJumps: 2
  }),

  79: buildSignatureLevel(79, {
    width: 2100,
    height: 820,
    roomCameraMode: 'follow',
    timeLoop: { cycleMs: 8000, maxEchoes: 2 },
    archetype: 'cooperative_echo',
    discoveryBox: {
      enabled: true,
      mechanic: 'Chrono-Loop Echo',
      hintSteps: [
        'Trigger the plate to open the golden gate',
        'Press [⚡] to loop an Echo that holds it open'
      ]
    },
    explanations: [
      'Chrono-Loop: hit the pressure plate and surge through the golden gate!',
      'Press [⚡] (⟲) anytime to loop an Echo that holds the route open for you.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1940, y: 510 },
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      { x: 460, y: 585, width: 210, height: 22 },
      { x: 840, y: 560, width: 260, height: 22 },
      { x: 1280, y: 540, width: 740, height: 26 }
    ],
    gates: [{ id: 'gate-au-1', x: 1700, y: 0, width: 24, height: 540 }],
    pressurePlates: [
      {
        id: 'plate-au-1',
        x: 940,
        y: 544,
        width: 84,
        height: 16,
        targetGateId: 'gate-au-1'
      }
    ],
    spikes: [{ x: 0, y: 804, width: 2100, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Solve the cooperative echo in 1 loop or fewer',
      labelFr: 'Résous l’écho coopératif en 1 boucle ou moins'
    },
    parTimeMs: 6800,
    parJumps: 3
  }),

  80: buildSignatureLevel(80, {
    width: 2650,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'mercury_portals_tower',
    explanations: [
      'Skim Liquid Mercury basins and warp through 3 linked Wormhole pairs!',
      'Grab Time Dilation orbs to thread every portal trajectory with surgical speed.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2500, y: 510 },
    checkpoints: [
      { x: 960, y: 548 },
      { x: 1780, y: 528 }
    ],
    platforms: [
      { x: 40, y: 620, width: 240, height: 26 },
      { x: 420, y: 600, width: 190, height: 48, matterState: 'liquid' },
      // Checkpoint 1
      { x: 860, y: 580, width: 220, height: 24 },
      { x: 1220, y: 570, width: 190, height: 48, matterState: 'liquid' },
      // Checkpoint 2
      { x: 1680, y: 560, width: 220, height: 24 },
      { x: 2040, y: 550, width: 175, height: 48, matterState: 'liquid' },
      { x: 2340, y: 540, width: 260, height: 26 }
    ],
    wormholes: [
      {
        id: 'wh-hg-1',
        inX: 605,
        inY: 560,
        inNormalAngleDeg: 180,
        outX: 890,
        outY: 535,
        outNormalAngleDeg: 0,
        color: '#22d3ee'
      },
      {
        id: 'wh-hg-2',
        inX: 1405,
        inY: 530,
        inNormalAngleDeg: 180,
        outX: 1710,
        outY: 515,
        outNormalAngleDeg: 0,
        color: '#a855f7'
      },
      {
        id: 'wh-hg-3',
        inX: 2210,
        inY: 510,
        inNormalAngleDeg: 180,
        outX: 2375,
        outY: 495,
        outNormalAngleDeg: 0,
        color: '#34d399'
      }
    ],
    spikes: [{ x: 0, y: 844, width: 2650, height: 16 }],
    particles: [
      { x: 515, y: 566, type: 'timeDilation' },
      { x: 1315, y: 536, type: 'timeDilation' },
      { x: 2120, y: 516, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Conquer the Mercury portals in HYPER coherence',
      labelFr: 'Dompte les portails de Mercure en cohérence HYPER'
    },
    parTimeMs: 8400,
    parJumps: 6
  }),

  86: buildSignatureLevel(86, {
    width: 2250,
    height: 820,
    roomCameraMode: 'follow',
    noblePlayground: true,
    timeLoop: { cycleMs: 9000, maxEchoes: 2 },
    archetype: 'temporal_relay',
    explanations: [
      'Radon Noble Playground: zero spikes, Chrono-Loop + Time Dilation relay.',
      'Trigger Time Dilation to sprint across the 350 ms radioactive decay bridge!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2090, y: 500 },
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      { x: 460, y: 595, width: 155, height: 20, decayMs: 350 },
      { x: 760, y: 575, width: 155, height: 20, decayMs: 350 },
      { x: 1060, y: 555, width: 155, height: 20, decayMs: 350 },
      { x: 1360, y: 545, width: 155, height: 20, decayMs: 350 },
      { x: 1660, y: 535, width: 155, height: 20, decayMs: 350 },
      { x: 1940, y: 530, width: 250, height: 26 }
    ],
    spikes: [],
    particles: [
      { x: 220, y: 586, type: 'timeDilation' },
      { x: 1130, y: 521, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Cross the temporal relay in 1 loop or fewer',
      labelFr: 'Franchis le relais temporel en 1 boucle ou moins'
    },
    parTimeMs: 7500,
    parJumps: 6
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 7 — Schrödinger, Tentation Inversée & Apothéose (Z = 87..118)
  // ---------------------------------------------------------------------------
  88: buildSignatureLevel(88, {
    width: 2200,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'conservation_cage',
    discoveryBox: {
      enabled: true,
      mechanic: 'Conservation Cage',
      hintSteps: [
        'DO NOT touch the tempting overhead orbs!',
        'Stay low to keep the golden portal cage open'
      ]
    },
    explanations: [
      'Conservation Cage: DO NOT touch the tempting overhead orbs!',
      'Collecting any bait orb restores the ephemeral golden cage around the portal.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2040, y: 510 },
    platforms: [
      { x: 40, y: 620, width: 250, height: 26 },
      { x: 450, y: 590, width: 200, height: 22 },
      { x: 820, y: 565, width: 200, height: 22 },
      { x: 1190, y: 550, width: 200, height: 22 },
      { x: 1560, y: 540, width: 560, height: 26 },
      // Ephemeral golden cage walls around portal
      { x: 1920, y: 410, width: 20, height: 130, ephemeral: true },
      { x: 1920, y: 410, width: 170, height: 20, ephemeral: true }
    ],
    spikes: [{ x: 0, y: 804, width: 2200, height: 16 }],
    // Bait orbs placed high above the safe low-arc path so players & simulator can dodge them
    particles: [
      { x: 550, y: 415, type: 'speed', restoresEphemeral: true },
      { x: 920, y: 390, type: 'lowGravity', restoresEphemeral: true },
      { x: 1290, y: 375, type: 'speed', restoresEphemeral: true }
    ],
    quantumChallenge: {
      kind: 'no_particles',
      labelEn: 'Reach the portal without touching any orb',
      labelFr: 'Atteins le portail sans toucher aucun orbe'
    },
    parTimeMs: 7300,
    parJumps: 4
  }),

  92: buildSignatureLevel(92, {
    width: 2250,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'blind_lighthouse',
    discoveryBox: {
      enabled: true,
      mechanic: 'Observer & Superposition',
      hintSteps: [
        'Superposed spikes only kill inside the beam',
        'Press [⚡] to observe and lock the exit bridge'
      ]
    },
    explanations: [
      'Superposed spikes are only lethal when swept by the rotating Observer Beam.',
      'Press [⚡] (◉) to observe and lock the superposed bridge before the portal!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2090, y: 530 },
    observerBeams: [{ x: 1120, y: 350, sweepAngleDeg: 180, speedDegPerSec: 44, range: 490 }],
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      { x: 450, y: 595, width: 270, height: 22 },
      { x: 850, y: 575, width: 270, height: 22 },
      { x: 1250, y: 560, width: 210, height: 22 },
      // Superposed bridge right before the goal
      {
        x: 1600,
        y: 560,
        width: 185,
        height: 22,
        superposition: {
          altX: 1600,
          altY: 440,
          periodMs: 2800,
          lockDurationMs: 3200
        }
      },
      { x: 1920, y: 560, width: 270, height: 26 }
    ],
    spikes: [
      {
        x: 650,
        y: 577,
        width: 44,
        height: 18,
        superposition: { altX: 650, altY: 440, periodMs: 2600, lockDurationMs: 2800 }
      },
      {
        x: 1050,
        y: 557,
        width: 44,
        height: 18,
        superposition: { altX: 1050, altY: 420, periodMs: 2400, lockDurationMs: 2800 }
      },
      { x: 0, y: 824, width: 2250, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_observations',
      target: 2,
      labelEn: 'Freeze the bridge in 2 observations or fewer',
      labelFr: 'Fige le pont en 2 observations ou moins'
    },
    parTimeMs: 7700,
    parJumps: 6
  }),

  100: buildSignatureLevel(100, {
    width: 2200,
    height: 840,
    roomCameraMode: 'follow',
    timeLoop: { cycleMs: 7500, maxEchoes: 2 },
    surfableGhost: true,
    archetype: 'temporal_surf',
    explanations: [
      'Temporal Surf: record a jump arc in Loop 1, then press [⚡] (⟲) to surf your own Echo!',
      'Or chain full-speed diagonal leaps straight across the Fermium sky ledges!'
    ],
    player: { position: { x: 100, y: 608 } },
    door: { x: 2040, y: 440 },
    platforms: [
      { x: 40, y: 640, width: 250, height: 26 },
      { x: 450, y: 590, width: 175, height: 22 },
      { x: 790, y: 540, width: 175, height: 22 },
      { x: 1140, y: 505, width: 175, height: 22 },
      { x: 1500, y: 475, width: 175, height: 22 },
      { x: 1860, y: 470, width: 270, height: 26 }
    ],
    spikes: [{ x: 0, y: 824, width: 2200, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Surf your echo to the portal in 1 loop or fewer',
      labelFr: 'Surfe ton écho jusqu’au portail en 1 boucle ou moins'
    },
    parTimeMs: 7400,
    parJumps: 5
  }),

  118: buildSignatureLevel(118, {
    width: 2800,
    height: 880,
    roomCameraMode: 'follow',
    surfableGhost: true,
    timeLoop: { cycleMs: 9000, maxEchoes: 2 },
    archetype: 'quantum_apotheosis',
    explanations: [
      'Act 1: Phase ledges & BPM Rhythm Lasers. Act 2: Gravity Wells, Wormhole & Tunnel breach.',
      'Act 3: Final high-speed sprint & Chrono-Echo surf into the Oganesson cosmic portal!'
    ],
    player: { position: { x: 100, y: 608 } },
    door: { x: 2640, y: 490 },
    checkpoints: [
      { x: 1060, y: 548 },
      { x: 1960, y: 528 }
    ],
    platforms: [
      // Act 1: Phase sprint + Rhythm Lasers
      { x: 40, y: 640, width: 230, height: 26 },
      { x: 410, y: 605, width: 185, height: 22, phase: 'magenta' },
      { x: 730, y: 580, width: 165, height: 22, phase: 'cyan' },
      // Checkpoint 1
      { x: 970, y: 580, width: 230, height: 24 },
      // Act 2: Gravity Well + Wormhole + Full-height Tunnel breach
      { x: 1360, y: 560, width: 210, height: 22 },
      // Checkpoint 2 + Tunnel runway
      { x: 1860, y: 560, width: 450, height: 24 },
      { x: 2140, y: 0, width: 20, height: 560 },
      // Act 3: Final Apotheosis leap
      { x: 2450, y: 520, width: 290, height: 28 }
    ],
    rhythmLasers: [
      {
        id: 'laser-og-1',
        x: 500,
        y: 375,
        width: 14,
        height: 230,
        periodBeats: 2,
        activeBeats: [0]
      },
      {
        id: 'laser-og-2',
        x: 810,
        y: 350,
        width: 14,
        height: 230,
        periodBeats: 2,
        activeBeats: [1]
      }
    ],
    gravityWells: [
      { x: 1280, y: 455, radius: 145, strength: 780, polarity: 'attract' },
      { x: 2380, y: 590, radius: 135, strength: 820, polarity: 'repel' }
    ],
    wormholes: [
      {
        id: 'wh-og-1',
        inX: 1560,
        inY: 515,
        inNormalAngleDeg: 180,
        outX: 1900,
        outY: 515,
        outNormalAngleDeg: 0,
        color: '#f43f5e'
      }
    ],
    spikes: [{ x: 0, y: 864, width: 2800, height: 16 }],
    particles: [
      { x: 1080, y: 546, type: 'speed' },
      { x: 2040, y: 526, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Conquer Oganesson in HYPER coherence',
      labelFr: 'Termine l’Apothéose Oganesson en HYPER'
    },
    parTimeMs: 9400,
    parJumps: 7
  })
};
