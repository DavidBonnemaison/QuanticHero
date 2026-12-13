import type { LevelData, Platform } from '../../types';
import { PERIODS_5_TO_7_SIGNATURE_LEVELS } from '../signatureLevels/periods5to7';
import { getElementSpectroscopy } from '../spectroscopy';
import type { KishotenketsuArc } from './periods1to3';

type HandcraftedLevelInput = Omit<
  LevelData,
  'id' | 'symbol' | 'atom' | 'period' | 'hue' | 'antiHue'
>;

export const PERIOD_6_KISHOTENKETSU_ARCS: readonly KishotenketsuArc[] = [
  {
    id: 'quatuor-13',
    periodLabel: 'Période 6 · Quatuor 13 (Cs – Ce)',
    titleEn: 'The Perpetual Metronome',
    titleFr: 'Le Métronome Perpétuel',
    beats: [
      { z: 55, role: 'ki', titleEn: 'Caesium Tempo', titleFr: 'Tempo du Césium' },
      { z: 56, role: 'sho', titleEn: 'Tempo Rubato', titleFr: 'Tempo Rubato' },
      { z: 57, role: 'ten', titleEn: 'Rhythm Spire', titleFr: 'La Flèche Rythmée' },
      { z: 58, role: 'ketsu', titleEn: 'Dilated Time', titleFr: 'Le Temps Dilaté' }
    ]
  },
  {
    id: 'quatuor-14',
    periodLabel: 'Période 6 · Quatuor 14 (Pr – Sm)',
    titleEn: 'Wormhole Cannons',
    titleFr: 'Canons à Trous de Ver',
    beats: [
      { z: 59, role: 'ki', titleEn: 'Kinetic Slingshot', titleFr: 'Fronde Spatiale' },
      { z: 60, role: 'sho', titleEn: 'Warp Chimney', titleFr: 'Cheminée à Trou de Ver' },
      { z: 61, role: 'ten', titleEn: 'Skyline Portals', titleFr: 'Portails en Plein Ciel' },
      { z: 62, role: 'ketsu', titleEn: 'The Warp Chain', titleFr: 'La Chaîne de Trous de Ver' }
    ]
  },
  {
    id: 'quatuor-15',
    periodLabel: 'Période 6 · Quatuor 15 (Eu – Dy)',
    titleEn: 'Temporal Paradoxes',
    titleFr: 'Paradoxes Temporels',
    beats: [
      { z: 63, role: 'ki', titleEn: 'The Echo Alibi', titleFr: 'L’Alibi Temporel' },
      { z: 64, role: 'sho', titleEn: 'Double Ghost Surf', titleFr: 'Double Surf d’Écho' },
      { z: 65, role: 'ten', titleEn: 'Pauli Echo Catapult', titleFr: 'Catapulte de Pauli' },
      { z: 66, role: 'ketsu', titleEn: 'Twin Echo Vault', titleFr: 'Coffre aux Deux Échos' }
    ]
  },
  {
    id: 'quatuor-16',
    periodLabel: 'Période 6 · Quatuor 16 (Ho – Yb)',
    titleEn: 'The Decisive Pass',
    titleFr: 'La Passe Décisive',
    beats: [
      { z: 67, role: 'ki', titleEn: 'Laser Switch Relay', titleFr: 'Relais sous Lasers' },
      { z: 68, role: 'sho', titleEn: 'Erbium Assist', titleFr: 'Passe d’Erbium' },
      { z: 69, role: 'ten', titleEn: 'The Balcony Lock', titleFr: 'Le Verrou du Balcon' },
      { z: 70, role: 'ketsu', titleEn: 'Warp Cannon Assist', titleFr: 'Passe par Trou de Ver' }
    ]
  }
];

function build(z: number, spec: HandcraftedLevelInput): LevelData {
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

/** Re-frames a validated signature level as a Kishōtenketsu beat (geometry untouched). */
function anchor(z: number, spec: Partial<LevelData>): LevelData {
  const base = PERIODS_5_TO_7_SIGNATURE_LEVELS[z];
  if (!base) {
    throw new Error(`Missing signature level anchor for Z=${z}`);
  }
  return { ...base, ...spec };
}

/** Platform shorthand (22px thick unless overridden). */
function p(x: number, y: number, width: number, extra: Partial<Platform> = {}): Platform {
  return { x, y, width, height: 22, ...extra };
}

/** Standard death floor along the bottom of a room. */
function floor(width: number, height: number) {
  return { x: 0, y: height - 16, width, height: 16 };
}

export const PERIOD_6_HANDCRAFTED_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // QUATUOR 13 — Le Métronome Perpétuel (Z = 55..58)
  // ---------------------------------------------------------------------------
  55: anchor(55, {
    explanations: [
      'Ki — The metronome starts: 650 ms decaying bridges crumble right behind your heels.',
      'Grab the clone orb, hold the plate with it and sprint through the opened gate!'
    ]
  }),

  56: build(56, {
    width: 3150,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'tempo_rubato',
    explanations: [
      'Shō — Narrow crumbling bridges, Cryo ice and syncopated elevators keep shifting the beat.',
      'Slip through both BPM lasers in rhythm and never stall on a half-life deck.'
    ],
    player: { position: { x: 105, y: 628 } },
    door: { x: 2960, y: 470 },
    platforms: [
      p(40, 660, 230, { height: 26 }),
      p(410, 610, 140, { decayMs: 580 }),
      p(700, 560, 145, { movesTo: { y: 465, time: 1650 } }),
      p(1000, 480, 135, { decayMs: 550 }),
      p(1290, 520, 145, { matterState: 'cryo' }),
      p(1590, 520, 145, { movesTo: { y: 625, time: 1550 } }),
      p(1890, 565, 135, { decayMs: 550 }),
      p(2180, 500, 145, { movesTo: { y: 410, time: 1600 } }),
      p(2480, 470, 130, { decayMs: 540 }),
      p(2810, 500, 260, { height: 26 })
    ],
    rhythmLasers: [
      { id: 'tr_1', x: 930, y: 310, width: 14, height: 190, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'tr_2', x: 2110, y: 340, width: 14, height: 190, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(3150, 860)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 11,
      labelEn: 'Master the shifting tempo in 11 jumps or fewer',
      labelFr: 'Maîtrise le tempo changeant en 11 sauts ou moins'
    },
    parTimeMs: 11200,
    parJumps: 9
  }),

  57: build(57, {
    width: 620,
    height: 1240,
    roomCameraMode: 'tower',
    archetype: 'beats_and_crumbles',
    discoveryBox: {
      enabled: true,
      mechanic: 'Rhythm Spire',
      hintSteps: [
        'Zig-zag up narrow crumbling ledges inside the pulsing shaft',
        'Time every leap between the four BPM lasers — stalling is fatal!'
      ]
    },
    explanations: [
      'Ten — The metronome turns vertical: scale the crumbling spire between pulsing lasers.',
      'Reach the mid-tower checkpoint safely, then dash across the top Cryo sprint!'
    ],
    player: { position: { x: 105, y: 1128 } },
    door: { x: 120, y: 170 },
    checkpoints: [{ x: 110, y: 638 }],
    platforms: [
      p(40, 1160, 200, { height: 26 }),
      p(290, 1060, 150, { decayMs: 700 }),
      p(120, 960, 145, { decayMs: 650 }),
      p(340, 860, 150, { decayMs: 650 }),
      p(150, 760, 150, { decayMs: 650 }),
      p(40, 670, 210, { height: 24 }),
      p(300, 575, 150, { decayMs: 620 }),
      p(120, 480, 145, { decayMs: 620, matterState: 'cryo' }),
      p(340, 385, 150, { decayMs: 600 }),
      p(150, 290, 150, { decayMs: 600 }),
      p(40, 200, 220, { height: 26 })
    ],
    rhythmLasers: [
      { id: 'la_1', x: 265, y: 920, width: 14, height: 140, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'la_2', x: 305, y: 720, width: 14, height: 140, periodBeats: 4, activeBeats: [2, 3] },
      { id: 'la_3', x: 265, y: 440, width: 14, height: 140, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'la_4', x: 225, y: 80, width: 14, height: 120, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(620, 1240)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 12,
      labelEn: 'Climb the rhythm spire in 12 jumps or fewer',
      labelFr: 'Gravis la flèche rythmée en 12 sauts ou moins'
    },
    parTimeMs: 11800,
    parJumps: 10
  }),

  58: build(58, {
    width: 3900,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'dilated_time',
    discoveryBox: {
      enabled: true,
      mechanic: 'Time Dilation Orbs',
      hintSteps: [
        'Long 260 ms bridges collapse long before a normal run can cross them',
        'Grab each Time Dilation orb (0.25x decay) and sprint non-stop!'
      ]
    },
    explanations: [
      'Ketsu — Every long bridge crumbles in 260 ms: without Time Dilation, it collapses under you.',
      'Chain all three orbs across the Cerium gauntlet to reach the portal in slow motion.'
    ],
    player: { position: { x: 105, y: 628 } },
    door: { x: 3740, y: 500 },
    checkpoints: [{ x: 1855, y: 518 }],
    platforms: [
      p(40, 660, 260, { height: 26 }),
      p(450, 620, 250, { decayMs: 260 }),
      p(850, 580, 250, { decayMs: 260 }),
      p(1250, 540, 250, { decayMs: 260, matterState: 'cryo' }),
      // Mid checkpoint terrace + 2nd orb
      p(1680, 550, 270, { height: 24 }),
      p(2110, 510, 250, { decayMs: 260 }),
      p(2510, 470, 200, { movesTo: { y: 550, time: 1600 } }),
      p(2860, 540, 250, { decayMs: 260, matterState: 'cryo' }),
      p(3260, 520, 240, { decayMs: 260 }),
      p(3640, 530, 220, { height: 26 })
    ],
    spikes: [floor(3900, 860)],
    particles: [
      { x: 255, y: 626, type: 'timeDilation' },
      { x: 1910, y: 516, type: 'timeDilation' },
      { x: 2640, y: 470, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outlast the 260 ms bridges in HYPER coherence',
      labelFr: 'Dompte les ponts de 260 ms en cohérence HYPER'
    },
    parTimeMs: 14500,
    parJumps: 9
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 14 — Canons à Trous de Ver (Z = 59..62)
  // ---------------------------------------------------------------------------
  59: build(59, {
    width: 2650,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'first_warp',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wormhole Cannons',
      hintSteps: [
        'Drop off the cliff to build speed before entering each Wormhole',
        'Exit velocity and angle launch you over 480 px voids!'
      ]
    },
    explanations: [
      'Ki — Dive off each ledge into the sunken wormhole: fall speed powers your exit cannon!',
      'Steer smoothly onto the Cryo and crumbling decks after every diagonal warp.'
    ],
    player: { position: { x: 105, y: 508 } },
    door: { x: 2490, y: 450 },
    platforms: [
      // Drop from y=540 into wh-59a at y=625, exit upward at -38 deg over 480px void
      p(40, 540, 260, { height: 26 }),
      p(780, 560, 185, { matterState: 'cryo' }),
      p(1100, 510, 175, { decayMs: 700 }),
      // Drop from y=510 into wh-59b at y=585, exit upward at -34 deg over 450px void
      p(1710, 520, 185, { matterState: 'cryo' }),
      p(2040, 480, 520, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-59a',
        inX: 360,
        inY: 625,
        inNormalAngleDeg: 180,
        outX: 600,
        outY: 575,
        outNormalAngleDeg: -38,
        color: '#38bdf8'
      },
      {
        id: 'wh-59b',
        inX: 1320,
        inY: 585,
        inNormalAngleDeg: 180,
        outX: 1580,
        outY: 545,
        outNormalAngleDeg: -34,
        color: '#10b981'
      }
    ],
    spikes: [floor(2650, 840)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Launch through both kinetic cannons in 6 jumps or fewer',
      labelFr: 'Enchaîne les deux canons cinétiques en 6 sauts ou moins'
    },
    parTimeMs: 7600,
    parJumps: 4
  }),

  60: build(60, {
    width: 660,
    height: 720,
    roomCameraMode: 'fit',
    archetype: 'warp_chimney',
    discoveryBox: {
      enabled: true,
      mechanic: 'Portal Chimney',
      hintSteps: [
        'Drop down past the central barrier onto the bottom catch pad',
        'Jump into both elevated wormholes to climb the right shaft to the summit!'
      ]
    },
    explanations: [
      'Shō — A compact single-room puzzle: drop beneath the barrier, then leap into both cannons.',
      'Hold your jumps at the edges so each portal shoots you higher up the shaft.'
    ],
    player: { position: { x: 75, y: 178 } },
    door: { x: 565, y: 170 },
    platforms: [
      p(20, 210, 145, { height: 24 }),
      // Central solid divider wall separating spawn from upper right summit
      p(290, 0, 22, { height: 420 }),
      // Catch ledge below divider wall
      p(165, 610, 145, { height: 22 }),
      // Mid-right crumbling terrace
      p(435, 455, 165, { height: 24, decayMs: 780 }),
      // Summit portal terrace (far right, protected by divider wall)
      p(415, 200, 225, { height: 24 })
    ],
    wormholes: [
      {
        id: 'wh-60a',
        inX: 350,
        inY: 520,
        inNormalAngleDeg: 180,
        outX: 410,
        outY: 505,
        outNormalAngleDeg: -50,
        color: '#ec4899'
      },
      {
        id: 'wh-60b',
        inX: 605,
        inY: 375,
        inNormalAngleDeg: 180,
        outX: 395,
        outY: 205,
        outNormalAngleDeg: -35,
        color: '#22d3ee'
      }
    ],
    spikes: [floor(660, 720)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Solve the warp chimney in 4 jumps or fewer',
      labelFr: 'Résous la cheminée spatiale en 4 sauts ou moins'
    },
    parTimeMs: 5200,
    parJumps: 2
  }),

  61: build(61, {
    width: 3000,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'portal_in_midair',
    discoveryBox: {
      enabled: true,
      mechanic: 'Mid-Air & Plasma Portals',
      hintSteps: [
        'Jump into the floating mid-air wormhole from the crumbling bridge',
        'Bounce off Plasma straight into the high portal — it turns vertical lift into forward speed!'
      ]
    },
    explanations: [
      'Ten — Three mid-air portals: redirect jumps AND Plasma bounces into flat speed cannons.',
      'Time your entry around both BPM lasers guarding the final aerial warp!'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 2820, y: 410 },
    platforms: [
      p(40, 640, 230, { height: 26 }),
      p(410, 600, 145, { decayMs: 620 }),
      // After mid-air WH1 -> Plasma springboard
      p(1030, 590, 160, { height: 24, matterState: 'plasma' }),
      // After Plasma -> WH2 (converts -640 upward bounce into -18 deg horizontal flight) -> Cryo deck
      p(1680, 480, 190, { matterState: 'cryo' }),
      p(2020, 500, 145, { decayMs: 620 }),
      // After mid-air WH3 -> final sprint
      p(2640, 440, 280, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-61a',
        inX: 640,
        inY: 515,
        inNormalAngleDeg: 180,
        outX: 980,
        outY: 465,
        outNormalAngleDeg: -10,
        color: '#d946ef'
      },
      {
        id: 'wh-61b',
        inX: 1210,
        inY: 365,
        inNormalAngleDeg: 90,
        outX: 1470,
        outY: 440,
        outNormalAngleDeg: -18,
        color: '#38bdf8'
      },
      {
        id: 'wh-61c',
        inX: 2245,
        inY: 420,
        inNormalAngleDeg: 180,
        outX: 2540,
        outY: 420,
        outNormalAngleDeg: -22,
        color: '#f59e0b'
      }
    ],
    rhythmLasers: [
      { id: 'pm_1', x: 1945, y: 310, width: 14, height: 190, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'pm_2', x: 2580, y: 260, width: 14, height: 190, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(3000, 860)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Thread all three mid-air portals in 8 jumps or fewer',
      labelFr: 'Enfile les trois portails aériens en 8 sauts ou moins'
    },
    parTimeMs: 9200,
    parJumps: 6
  }),

  62: build(62, {
    width: 3550,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'warp_chain',
    discoveryBox: {
      enabled: true,
      mechanic: 'Hyper-Velocity Wormhole Chain',
      hintSteps: [
        'Grab the Speed orb to cross the post-warp chasm after the checkpoint',
        'Chain 4 angled wormholes, Cryo ice, Plasma bounce and 550 ms decay bridges!'
      ]
    },
    explanations: [
      'Ketsu — Four angled wormholes chained with Speed, Cryo ice and Plasma springs.',
      'Hit the Speed orb at the midpoint checkpoint — the final gap requires boosted momentum.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 3370, y: 420 },
    checkpoints: [{ x: 1710, y: 548 }],
    platforms: [
      p(40, 640, 220, { height: 26, matterState: 'cryo' }),
      p(380, 580, 160, { matterState: 'cryo' }),
      // WH1 (-35 deg) over void -> Plasma
      p(1000, 580, 155, { height: 24, matterState: 'plasma' }),
      // WH2 (0 deg from plasma bounce apex) -> Checkpoint terrace with Speed orb
      p(1640, 580, 250, { height: 24 }),
      // Wide gap requiring Speed orb (~470px jump) to Cryo launch pad
      p(2340, 550, 160, { matterState: 'cryo' }),
      // WH3 (-40 deg) -> crumbling ledge
      p(2810, 480, 145, { decayMs: 560 }),
      // WH4 (-25 deg) -> final portal deck
      p(3220, 450, 280, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-62a',
        inX: 590,
        inY: 530,
        inNormalAngleDeg: 180,
        outX: 830,
        outY: 520,
        outNormalAngleDeg: -35,
        color: '#38bdf8'
      },
      {
        id: 'wh-62b',
        inX: 1210,
        inY: 460,
        inNormalAngleDeg: 180,
        outX: 1500,
        outY: 520,
        outNormalAngleDeg: 0,
        color: '#f59e0b'
      },
      {
        id: 'wh-62c',
        inX: 2540,
        inY: 500,
        inNormalAngleDeg: 180,
        outX: 2740,
        outY: 465,
        outNormalAngleDeg: -40,
        color: '#a855f7'
      },
      {
        id: 'wh-62d',
        inX: 2990,
        inY: 430,
        inNormalAngleDeg: 180,
        outX: 3170,
        outY: 420,
        outNormalAngleDeg: -25,
        color: '#f43f5e'
      }
    ],
    spikes: [floor(3550, 880)],
    particles: [{ x: 1815, y: 546, type: 'speed' }],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain all four wormholes in HYPER coherence',
      labelFr: 'Enchaîne les quatre trous de ver en cohérence HYPER'
    },
    parTimeMs: 11200,
    parJumps: 6
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 15 — Paradoxes Temporels (Z = 63..66)
  // ---------------------------------------------------------------------------
  63: build(63, {
    width: 660,
    height: 680,
    roomCameraMode: 'fit',
    timeLoop: { cycleMs: 8000, maxEchoes: 1 },
    archetype: 'echo_alibi',
    discoveryBox: {
      enabled: true,
      mechanic: 'Chrono-Loop Alibi',
      hintSteps: [
        'Loop 1: climb onto the locking plate and tap [⚡] (⟲) to record your Echo',
        'Loop 2: let your Echo hold the plate while you dash through the gate & laser!'
      ]
    },
    explanations: [
      'Ki — The gate only stays open while weight presses the locking plate behind you.',
      'Stand on the balcony plate, rewind time, and rush through while your Echo stays on duty.'
    ],
    player: { position: { x: 85, y: 538 } },
    door: { x: 585, y: 540 },
    platforms: [
      p(20, 570, 620, { height: 26 }),
      // Upper balcony holding the requireLock pressure plate
      p(35, 390, 210, { height: 22 }),
      p(235, 480, 120, { height: 20 }),
      // Ceiling above the gate so player cannot jump over the gate
      p(390, 280, 250, { height: 110 })
    ],
    gates: [{ id: 'gate-63', x: 390, y: 390, width: 24, height: 180 }],
    pressurePlates: [
      {
        id: 'plate-63',
        x: 90,
        y: 374,
        width: 84,
        height: 16,
        targetGateId: 'gate-63',
        requireLock: true
      }
    ],
    rhythmLasers: [
      { id: 'eu_1', x: 495, y: 390, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(660, 680)],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Unlock the gate with 1 loop or fewer',
      labelFr: 'Ouvre la porte en 1 boucle ou moins'
    },
    parTimeMs: 7200,
    parJumps: 4
  }),

  64: build(64, {
    width: 660,
    height: 700,
    roomCameraMode: 'fit',
    timeLoop: { cycleMs: 9000, maxEchoes: 2 },
    archetype: 'echo_ghost_surf',
    discoveryBox: {
      enabled: true,
      mechanic: 'Echo Ghost Surfing',
      hintSteps: [
        'Each ledge sits ~185 px higher — far beyond a normal 144 px jump!',
        'Place Echo 1 below, Echo 2 on the mid ledge, then bounce off their heads!'
      ]
    },
    explanations: [
      'Shō — Land on top of your own Echoes mid-fall to trigger a 233 px Ghost Surf boost!',
      'Stack two temporal echoes to climb the impossible Gadolinium steps.'
    ],
    player: { position: { x: 85, y: 608 } },
    door: { x: 560, y: 140 },
    platforms: [
      p(20, 640, 620, { height: 26 }),
      // 110px starter step for Echo 1 -> then 190px climb to Mid (needs Ghost Surf!), then 170px to Top
      p(160, 530, 140, { height: 22 }),
      p(305, 340, 155, { height: 22 }),
      p(445, 170, 195, { height: 24 })
    ],
    spikes: [{ x: 430, y: 622, width: 200, height: 18 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 2,
      labelEn: 'Climb the tower in 2 loops or fewer',
      labelFr: 'Gravis les paliers en 2 boucles ou moins'
    },
    parTimeMs: 11000,
    parJumps: 6
  }),

  65: build(65, {
    width: 660,
    height: 700,
    roomCameraMode: 'fit',
    timeLoop: { cycleMs: 8000, maxEchoes: 1 },
    archetype: 'echo_pauli_catapult',
    discoveryBox: {
      enabled: true,
      mechanic: 'Temporal Pauli Catapult',
      hintSteps: [
        'Loop 1: grab the red Pauli orb at the right edge and rewind [⚡]',
        'Loop 2: sprint straight into your charged Echo to blast LEFT up to the high balcony!'
      ]
    },
    explanations: [
      'Ten — Colliding from the left of a Pauli-charged Echo fires you UP & LEFT (-620, -580)!',
      'The portal sits 215 px above the floor on the far left — let Pauli blast you skyward.'
    ],
    player: { position: { x: 95, y: 548 } },
    door: { x: 115, y: 335 },
    platforms: [
      p(20, 580, 210, { height: 26 }),
      p(370, 580, 270, { height: 26 }),
      // Elevated left balcony (215px above floor: unreachable by normal 144px jump, reached via 240px Pauli blast)
      p(20, 365, 225, { height: 24 })
    ],
    rhythmLasers: [
      { id: 'tb_1', x: 205, y: 205, width: 14, height: 160, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(660, 700)],
    particles: [{ x: 535, y: 546, type: 'pauli' }],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Catapult onto the balcony in 1 loop or fewer',
      labelFr: 'Catapulte-toi sur le balcon en 1 boucle ou moins'
    },
    parTimeMs: 8200,
    parJumps: 3
  }),

  66: build(66, {
    width: 1550,
    height: 760,
    roomCameraMode: 'follow',
    timeLoop: { cycleMs: 11000, maxEchoes: 2 },
    archetype: 'echo_twin_vault',
    explanations: [
      'Ketsu — Two Echoes, two jobs: Echo 1 locks the balcony gate, Echo 2 boosts you over the wall!',
      'Surf off Echo 2 inside the open vault and slip past the Dysprosium rhythm laser.'
    ],
    player: { position: { x: 95, y: 608 } },
    door: { x: 1410, y: 410 },
    platforms: [
      p(40, 640, 880, { height: 26 }),
      // Upper balcony for Echo 1 locking plate
      p(280, 520, 140, { height: 20 }),
      p(450, 410, 210, { height: 22 }),
      // Vault ceiling blocking jump over gate
      p(860, 260, 280, { height: 180 }),
      // Inner vault floor + high portal terrace (200px higher -> requires Ghost Surf on Echo 2!)
      p(920, 640, 260, { height: 26 }),
      p(1200, 440, 300, { height: 26 })
    ],
    gates: [{ id: 'gate-66', x: 860, y: 440, width: 24, height: 200 }],
    pressurePlates: [
      {
        id: 'plate-66',
        x: 520,
        y: 394,
        width: 84,
        height: 16,
        targetGateId: 'gate-66',
        requireLock: true
      }
    ],
    rhythmLasers: [
      { id: 'dy_1', x: 1295, y: 270, width: 14, height: 170, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(1550, 760)],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 2,
      labelEn: 'Coordinate both Echoes in 2 loops or fewer',
      labelFr: 'Coordonne les deux Échos en 2 boucles ou moins'
    },
    parTimeMs: 13500,
    parJumps: 9
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 16 — La Passe Décisive (Z = 67..70)
  // ---------------------------------------------------------------------------
  67: build(67, {
    width: 2550,
    height: 820,
    roomCameraMode: 'follow',
    allowCloneFusion: false,
    archetype: 'switch_training',
    discoveryBox: {
      enabled: true,
      mechanic: 'Clone Switch Assist',
      hintSteps: [
        'Grab the clone orb; stepping onto the plate auto-switches focus to your trailing clone',
        'Race across the Cryo bridges and BPM lasers before decay takes hold!'
      ]
    },
    explanations: [
      'Ki — Your trailing twin follows across Cryo slides and decaying planks, then takes the relay.',
      'Watch both lasers: the switch triggers cleanly the moment the plate locks!'
    ],
    player: { position: { x: 105, y: 648 } },
    door: { x: 2400, y: 510 },
    platforms: [
      p(40, 680, 245, { height: 26 }),
      p(410, 620, 155, { decayMs: 650 }),
      p(690, 560, 165, { matterState: 'cryo' }),
      p(990, 560, 270, { height: 24 }),
      p(1410, 560, 165, { decayMs: 600 }),
      p(1715, 560, 155, { decayMs: 600 }),
      p(2020, 540, 460, { height: 26 })
    ],
    gates: [{ id: 'gate-67', x: 2150, y: 0, width: 24, height: 540 }],
    pressurePlates: [
      {
        id: 'plate-67',
        x: 1085,
        y: 544,
        width: 84,
        height: 16,
        targetGateId: 'gate-67',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    rhythmLasers: [
      { id: 'ho_1', x: 920, y: 390, width: 14, height: 170, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'ho_2', x: 2270, y: 370, width: 14, height: 170, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(2550, 820)],
    particles: [{ x: 205, y: 646, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 1,
      labelEn: 'Pass the Holmium gate with 1 switch or fewer',
      labelFr: 'Passe la porte d’Holmium en 1 bascule ou moins'
    },
    parTimeMs: 9200,
    parJumps: 6
  }),

  68: anchor(68, {
    explanations: [
      'Shō — Crumbling and moving bridges, then a plate that switches your body on contact.',
      'Lock the auto-switch plate and surge through the gate over the Erbium spike hurdles.'
    ]
  }),

  69: build(69, {
    width: 2950,
    height: 860,
    roomCameraMode: 'follow',
    allowCloneFusion: false,
    archetype: 'balcony_plate',
    explanations: [
      'Ten — Climb the crumbling steps up to the Thulium balcony to lock the remote gate.',
      'Drop down through the Cryo corridor and thread both rhythm lasers to exit!'
    ],
    player: { position: { x: 105, y: 648 } },
    door: { x: 2790, y: 570 },
    platforms: [
      // Ascent from floor onto elevated balcony (width >= 180 so simulator includes it in main path)
      p(40, 680, 245, { height: 26 }),
      p(410, 600, 155, { decayMs: 700 }),
      p(690, 500, 155, { decayMs: 700 }),
      p(970, 410, 250, { height: 24 }),
      // Plunge back into gated Cryo corridor
      p(1360, 620, 240, { matterState: 'cryo' }),
      p(1740, 600, 165, { decayMs: 650 }),
      p(2040, 600, 840, { height: 26 })
    ],
    gates: [{ id: 'gate-69', x: 2350, y: 0, width: 24, height: 600 }],
    pressurePlates: [
      {
        id: 'plate-69',
        x: 1050,
        y: 394,
        width: 84,
        height: 16,
        targetGateId: 'gate-69',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    rhythmLasers: [
      { id: 'tm_1', x: 1965, y: 420, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'tm_2', x: 2540, y: 420, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(2950, 860)],
    particles: [{ x: 205, y: 646, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 1,
      labelEn: 'Unlock the Thulium balcony gate in 1 switch or fewer',
      labelFr: 'Déverrouille la porte du balcon en 1 bascule ou moins'
    },
    parTimeMs: 10800,
    parJumps: 7
  }),

  70: build(70, {
    width: 3150,
    height: 860,
    roomCameraMode: 'follow',
    allowCloneFusion: false,
    archetype: 'warp_assist',
    explanations: [
      'Ketsu — Lock the Ytterbium plate, then warp through an angled wormhole across the abyss.',
      'Hold speed through the opened gate, clear the laser and chain two 600 ms decay bridges.'
    ],
    player: { position: { x: 105, y: 628 } },
    door: { x: 2980, y: 450 },
    platforms: [
      p(40, 660, 245, { height: 26 }),
      p(405, 600, 155, { decayMs: 650 }),
      p(695, 560, 270, { height: 24 }),
      // Wormhole launches hero out at -32 deg across a 590px chasm -> Cryo gate terrace
      p(1560, 520, 460, { height: 24, matterState: 'cryo' }),
      p(2165, 500, 150, { decayMs: 600 }),
      p(2455, 480, 150, { decayMs: 600 }),
      p(2740, 480, 360, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-70',
        inX: 1005,
        inY: 525,
        inNormalAngleDeg: 180,
        outX: 1410,
        outY: 485,
        outNormalAngleDeg: -32,
        color: '#38bdf8'
      }
    ],
    gates: [{ id: 'gate-70', x: 1880, y: 0, width: 24, height: 520 }],
    pressurePlates: [
      {
        id: 'plate-70',
        x: 785,
        y: 544,
        width: 84,
        height: 16,
        targetGateId: 'gate-70',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    rhythmLasers: [
      { id: 'yb_1', x: 2090, y: 340, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(3150, 860)],
    particles: [{ x: 205, y: 626, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 1,
      labelEn: 'Complete the warp assist in 1 switch or fewer',
      labelFr: 'Réussis la passe spatiale en 1 bascule ou moins'
    },
    parTimeMs: 11200,
    parJumps: 7
  })
};
