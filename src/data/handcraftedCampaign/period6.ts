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
  },
  {
    id: 'quatuor-17',
    periodLabel: 'Période 6 · Quatuor 17 (Lu – W)',
    titleEn: 'The Tungsten Anvil',
    titleFr: 'L’Enclume de Tungstène',
    beats: [
      { z: 71, role: 'ki', titleEn: 'Ricochet Into Warp', titleFr: 'Ricochet Spatial' },
      { z: 72, role: 'sho', titleEn: 'Orbital Slingshot', titleFr: 'Fronde Orbitale' },
      { z: 73, role: 'ten', titleEn: 'The Torus Cannon', titleFr: 'Le Canon Torique' },
      { z: 74, role: 'ketsu', titleEn: 'Tungsten Cannon', titleFr: 'Canons du Tungstène' }
    ]
  },
  {
    id: 'quatuor-18',
    periodLabel: 'Période 6 · Quatuor 18 (Re – Pt)',
    titleEn: 'The Fractal Pursuit',
    titleFr: 'La Poursuite Fractale',
    beats: [
      { z: 75, role: 'ki', titleEn: 'Warp Pursuit', titleFr: 'Poursuite Spatiale' },
      { z: 76, role: 'sho', titleEn: 'Osmium Gravity Chase', titleFr: 'Chasse d’Osmium' },
      { z: 77, role: 'ten', titleEn: 'Iridium Phase Sprint', titleFr: 'Sprint de Phase' },
      { z: 78, role: 'ketsu', titleEn: 'Platinum Dilation Run', titleFr: 'Fuite Dilatée' }
    ]
  },
  {
    id: 'quatuor-19',
    periodLabel: 'Période 6 · Quatuor 19 (Au – Pb)',
    titleEn: 'Alchemy of Gold & Mercury',
    titleFr: 'L’Alchimie de l’Or et du Mercure',
    beats: [
      { z: 79, role: 'ki', titleEn: 'Golden Cooperative Echo', titleFr: 'L’Écho d’Or' },
      { z: 80, role: 'sho', titleEn: 'Mercury Geyser Portals', titleFr: 'Geysers de Mercure' },
      { z: 81, role: 'ten', titleEn: 'Submerged Wormhole', titleFr: 'Portail Immergé' },
      { z: 82, role: 'ketsu', titleEn: 'Lead Shield Vault', titleFr: 'Coffre de Plomb' }
    ]
  },
  {
    id: 'quatuor-20',
    periodLabel: 'Période 6 · Quatuor 20 (Bi – Rn)',
    titleEn: 'Half-Life Twilight & Radon Relay',
    titleFr: 'Crépuscule Radioactif & Relais du Radon',
    beats: [
      { z: 83, role: 'ki', titleEn: 'Bismuth Wave Stairs', titleFr: 'Cristaux de Bismuth' },
      { z: 84, role: 'sho', titleEn: 'Polonium Twin Half-Life', titleFr: 'Demi-Vie Intriquée' },
      { z: 85, role: 'ten', titleEn: 'Astatine Three-Act Boss', titleFr: 'L’Épreuve de l’Astate' },
      { z: 86, role: 'ketsu', titleEn: 'Radon Temporal Relay', titleFr: 'Relais du Radon' }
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
    door: { x: 120, y: 210 },
    checkpoints: [{ x: 110, y: 668 }],
    platforms: [
      p(40, 1160, 200, { height: 26 }),
      p(280, 1068, 175, { decayMs: 1100 }),
      p(105, 976, 170, { decayMs: 1050 }),
      p(325, 884, 175, { decayMs: 1050 }),
      p(135, 792, 175, { decayMs: 1000 }),
      p(40, 700, 215, { height: 24, matterState: 'cryo' }),
      p(285, 608, 175, { decayMs: 1000 }),
      p(105, 516, 170, { decayMs: 980 }),
      p(325, 424, 175, { decayMs: 960 }),
      p(135, 332, 175, { decayMs: 950 }),
      p(40, 240, 225, { height: 26 })
    ],
    rhythmLasers: [
      { id: 'la_1', x: 268, y: 928, width: 14, height: 140, periodBeats: 4, activeBeats: [0] },
      { id: 'la_2', x: 308, y: 744, width: 14, height: 140, periodBeats: 4, activeBeats: [2] },
      { id: 'la_3', x: 268, y: 468, width: 14, height: 140, periodBeats: 4, activeBeats: [0] },
      { id: 'la_4', x: 235, y: 120, width: 14, height: 120, periodBeats: 4, activeBeats: [2] }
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
      // Mid-right stable catch terrace (no decay punishment in single-room puzzle)
      p(435, 455, 165, { height: 24 }),
      // Summit portal terrace (far right, protected by divider wall)
      p(415, 200, 225, { height: 24 })
    ],
    wormholes: [
      {
        id: 'wh-60a',
        inX: 330,
        inY: 550,
        inNormalAngleDeg: 180,
        outX: 405,
        outY: 425,
        outNormalAngleDeg: -38,
        color: '#ec4899'
      },
      {
        id: 'wh-60b',
        inX: 570,
        inY: 390,
        inNormalAngleDeg: 180,
        outX: 390,
        outY: 165,
        outNormalAngleDeg: -22,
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
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 17 — L’Enclume de Tungstène (Z = 71..74)
  // ---------------------------------------------------------------------------
  71: build(71, {
    width: 2950,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'bumper_into_warp',
    discoveryBox: {
      enabled: true,
      mechanic: 'Bumper × Wormhole Momentum',
      hintSteps: [
        'Let each directional bumper fire you straight into an aerial wormhole',
        'The wormhole preserves the bumper’s 600 px/s boost over the Cryo and decay spans!'
      ]
    },
    explanations: [
      'Ki — Directional bumpers sling you into mid-air wormholes at 600 px/s.',
      'Hold speed out of each exit across the Cryo slide and crumbling bridge!'
    ],
    player: { position: { x: 105, y: 628 } },
    door: { x: 2770, y: 440 },
    platforms: [
      p(40, 660, 220, { height: 26 }),
      p(850, 560, 185, { matterState: 'cryo' }),
      p(1640, 500, 175, { decayMs: 650 }),
      p(2430, 470, 440, { height: 26 })
    ],
    directionalBumpers: [
      { x: 335, y: 600, radius: 24, angleDeg: -38, speed: 600 },
      { x: 1110, y: 500, radius: 24, angleDeg: -38, speed: 600 },
      { x: 1890, y: 440, radius: 24, angleDeg: -38, speed: 600 }
    ],
    wormholes: [
      {
        id: 'wh-71a',
        inX: 400,
        inY: 540,
        inNormalAngleDeg: 180,
        outX: 690,
        outY: 540,
        outNormalAngleDeg: -22,
        color: '#a78bfa'
      },
      {
        id: 'wh-71b',
        inX: 1175,
        inY: 445,
        inNormalAngleDeg: 180,
        outX: 1470,
        outY: 465,
        outNormalAngleDeg: -24,
        color: '#38bdf8'
      },
      {
        id: 'wh-71c',
        inX: 1955,
        inY: 385,
        inNormalAngleDeg: 180,
        outX: 2250,
        outY: 410,
        outNormalAngleDeg: -26,
        color: '#f59e0b'
      }
    ],
    spikes: [floor(2950, 860)],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain all three bumper warps in HYPER coherence',
      labelFr: 'Enchaîne les trois ricochets spatiaux en HYPER'
    },
    parTimeMs: 8400,
    parJumps: 5
  }),

  72: build(72, {
    width: 2950,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'orbital_warp',
    explanations: [
      'Shō — Gravity wells curve your jumps into wormholes, and wormholes feed Plasma springs!',
      'Time your final orbital arc cleanly past the Hafnium laser onto the goal deck.'
    ],
    player: { position: { x: 105, y: 588 } },
    door: { x: 2740, y: 440 },
    checkpoints: [{ x: 1980, y: 448 }],
    platforms: [
      p(40, 620, 230, { height: 26 }),
      p(490, 520, 185, { matterState: 'cryo' }),
      p(1150, 560, 210, { height: 24, matterState: 'plasma' }),
      p(1880, 480, 240, { height: 24 }),
      p(2450, 470, 400, { height: 26 })
    ],
    gravityWells: [
      { x: 380, y: 470, radius: 165, strength: 880, polarity: 'attract' },
      { x: 950, y: 550, radius: 165, strength: 920, polarity: 'repel' },
      { x: 2250, y: 380, radius: 170, strength: 890, polarity: 'attract' }
    ],
    wormholes: [
      {
        id: 'wh-72a',
        inX: 735,
        inY: 480,
        inNormalAngleDeg: 180,
        outX: 1000,
        outY: 450,
        outNormalAngleDeg: -24,
        color: '#22d3ee'
      },
      {
        id: 'wh-72b',
        inX: 1485,
        inY: 430,
        inNormalAngleDeg: 180,
        outX: 1710,
        outY: 460,
        outNormalAngleDeg: -22,
        color: '#f472b6'
      }
    ],
    rhythmLasers: [
      { id: 'hf_1', x: 2365, y: 290, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(2950, 860)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 7,
      labelEn: 'Curve through the Hafnium wells in 7 jumps or fewer',
      labelFr: 'Traverse les puits orbitaux en 7 sauts ou moins'
    },
    parTimeMs: 9200,
    parJumps: 5
  }),

  73: build(73, {
    width: 660,
    height: 720,
    roomCameraMode: 'fit',
    screenWrap: 'horizontal',
    archetype: 'torus_cannon',
    discoveryBox: {
      enabled: true,
      mechanic: 'Dive Crack × Torus Wormhole',
      hintSteps: [
        'Dive (↓) through the cracked ice slab into the bottom wormhole',
        'It fires you LEFT across the screen-wrap corridor onto the sealed right terrace!'
      ]
    },
    explanations: [
      'Ten — Dive to shatter the sealed floor, drop into the wormhole, and wrap across space!',
      'Exit at full dive velocity through the open corridor to bypass the central wall.'
    ],
    player: { position: { x: 85, y: 188 } },
    door: { x: 565, y: 395 },
    platforms: [
      p(20, 220, 180, { height: 24 }),
      p(200, 220, 140, { height: 22, cracked: true, crackedMinVy: 480 }),
      // Walls sealing upper half & central spine down to floor so wrap only crosses open corridor (y=360..580)
      p(0, 0, 20, { height: 360 }),
      p(340, 0, 22, { height: 704 }),
      p(640, 0, 20, { height: 360 }),
      // Pit catch flush against central wall below cracked slab
      p(130, 620, 210, { height: 24 }),
      // Right-hand wrap landing & upper portal terrace (98px open climb gap past central wall)
      p(380, 530, 265, { height: 24 }),
      p(460, 425, 175, { height: 24 })
    ],
    wormholes: [
      {
        id: 'wh-73',
        inX: 268,
        inY: 575,
        inNormalAngleDeg: 90,
        outX: 115,
        outY: 465,
        outNormalAngleDeg: 192,
        color: '#2dd4bf'
      }
    ],
    rhythmLasers: [
      { id: 'ta_1', x: 505, y: 255, width: 14, height: 170, periodBeats: 4, activeBeats: [0] }
    ],
    spikes: [floor(660, 720)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Wrap into the sealed chamber in 4 jumps or fewer',
      labelFr: 'Traverse l’écran scellé en 4 sauts ou moins'
    },
    parTimeMs: 6500,
    parJumps: 3
  }),

  74: anchor(74, {
    explanations: [
      'Ketsu — Gravitational Cannon: warp through THREE paired Wormholes to conserve full velocity!',
      'Chain Cryo speedways, vertical drops, and 500 px+ warp leaps into the Tungsten portal.'
    ]
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 18 — La Poursuite Fractale (Z = 75..78)
  // ---------------------------------------------------------------------------
  75: build(75, {
    width: 3100,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1650, startAfterMs: 650 },
    archetype: 'wormhole_chase',
    discoveryBox: {
      enabled: true,
      mechanic: 'Antimatter Warp Chase',
      hintSteps: [
        'Your antimatter twin follows every step — including through wormholes!',
        'Hit the Cryo slides and crumbling decks cleanly without braking'
      ]
    },
    explanations: [
      'Ki — Even space warps won’t shake the antimatter clone for long: keep flying!',
      'Thread three consecutive wormholes over icy slabs and crumbling ledges.'
    ],
    player: { position: { x: 105, y: 588 } },
    door: { x: 2960, y: 450 },
    platforms: [
      p(40, 620, 230, { height: 26 }),
      p(755, 540, 195, { matterState: 'cryo' }),
      p(1090, 500, 175, { decayMs: 600 }),
      p(1745, 520, 195, { matterState: 'cryo' }),
      p(2455, 500, 185, { decayMs: 600 }),
      p(2780, 480, 270, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-75a',
        inX: 340,
        inY: 580,
        inNormalAngleDeg: 180,
        outX: 645,
        outY: 530,
        outNormalAngleDeg: -35,
        color: '#c084fc'
      },
      {
        id: 'wh-75b',
        inX: 1330,
        inY: 470,
        inNormalAngleDeg: 180,
        outX: 1635,
        outY: 485,
        outNormalAngleDeg: -28,
        color: '#38bdf8'
      },
      {
        id: 'wh-75c',
        inX: 2025,
        inY: 480,
        inNormalAngleDeg: 180,
        outX: 2345,
        outY: 465,
        outNormalAngleDeg: -32,
        color: '#f59e0b'
      }
    ],
    spikes: [floor(3100, 860)],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun the clone across three warps in HYPER',
      labelFr: 'Sème le clone à travers trois portails en HYPER'
    },
    parTimeMs: 8800,
    parJumps: 6
  }),

  76: build(76, {
    width: 3000,
    height: 880,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1700, startAfterMs: 700 },
    archetype: 'osmium_density',
    explanations: [
      'Shō — Anti-gravity shafts pull you onto Cryo ceilings while the clone hunts your heels!',
      'Drop smoothly out of both inverted zones before the crumbling bridges give way.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 2790, y: 470 },
    checkpoints: [{ x: 1160, y: 518 }],
    platforms: [
      p(40, 640, 280, { height: 26 }),
      // Ceiling 1 covering localGravityZone 1 (x=345..835)
      p(320, 190, 540, { height: 24, matterState: 'cryo' }),
      p(1030, 550, 290, { height: 24 }),
      p(1440, 550, 165, { decayMs: 650 }),
      p(1720, 580, 175, { matterState: 'cryo' }),
      // Ceiling 2 covering localGravityZone 2 (x=1915..2385)
      p(1890, 190, 520, { height: 24, matterState: 'cryo' }),
      p(2560, 500, 340, { height: 26 })
    ],
    localGravityZones: [
      { x: 345, y: 190, width: 490, height: 490, gravitySign: -1, gravityScale: 1 },
      { x: 1915, y: 190, width: 470, height: 460, gravitySign: -1, gravityScale: 1 }
    ],
    spikes: [floor(3000, 880)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Surf both gravity ceilings in 8 jumps or fewer',
      labelFr: 'Surfe les deux plafonds d’Osmium en 8 sauts ou moins'
    },
    parTimeMs: 9800,
    parJumps: 5
  }),

  77: build(77, {
    width: 3050,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1650, startAfterMs: 700 },
    archetype: 'iridium_phase_chase',
    explanations: [
      'Ten — Alternate Cyan and Magenta stairs at full sprint, then grab Speed for the 465 px chasm!',
      'Two rhythm lasers guard the fast descent: hesitation brings the clone straight to you.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 2890, y: 490 },
    platforms: [
      p(40, 640, 220, { height: 26 }),
      p(380, 590, 145, { phase: 'magenta' }),
      p(650, 540, 145, { phase: 'cyan' }),
      p(920, 580, 145, { phase: 'magenta' }),
      p(1190, 530, 145, { phase: 'cyan' }),
      p(1460, 560, 145, { phase: 'magenta' }),
      // Neutral Speed orb terrace before mandatory 465px chasm
      p(1730, 540, 220, { height: 24 }),
      p(2415, 500, 175, { matterState: 'cryo' }),
      p(2740, 520, 270, { height: 26 })
    ],
    rhythmLasers: [
      { id: 'ir_1', x: 1680, y: 370, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'ir_2', x: 2665, y: 330, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(3050, 860)],
    particles: [{ x: 1865, y: 506, type: 'speed' }],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Clear the Iridium phase sprint in HYPER coherence',
      labelFr: 'Dompte le sprint de phase en cohérence HYPER'
    },
    parTimeMs: 9600,
    parJumps: 8
  }),

  78: build(78, {
    width: 3500,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1500, startAfterMs: 650 },
    archetype: 'platinum_dilation_chase',
    explanations: [
      'Ketsu — Outrun the clone across 260 ms crumbling bridges using slow-motion Time Dilation!',
      'Launch off the Plasma pad and chain two neon bumpers to shake your twin at the finish.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 3340, y: 450 },
    checkpoints: [{ x: 1620, y: 328 }],
    platforms: [
      p(40, 640, 260, { height: 26 }),
      p(450, 600, 245, { decayMs: 260 }),
      p(840, 560, 245, { decayMs: 260 }),
      p(1230, 560, 160, { height: 24, matterState: 'plasma' }),
      p(1560, 360, 240, { height: 24 }),
      p(1940, 440, 245, { decayMs: 260 }),
      p(2325, 480, 245, { decayMs: 260 }),
      p(3140, 480, 300, { height: 26 })
    ],
    directionalBumpers: [
      { x: 2660, y: 430, radius: 24, angleDeg: -35, speed: 580 },
      { x: 2910, y: 420, radius: 24, angleDeg: -30, speed: 580 }
    ],
    spikes: [floor(3500, 860)],
    particles: [
      { x: 245, y: 606, type: 'timeDilation' },
      { x: 1720, y: 326, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun Platinum’s dilated pursuit in HYPER',
      labelFr: 'Sème la poursuite dilatée du Platine en HYPER'
    },
    parTimeMs: 13000,
    parJumps: 8
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 19 — L’Alchimie de l’Or et du Mercure (Z = 79..82)
  // ---------------------------------------------------------------------------
  79: build(79, {
    width: 1550,
    height: 800,
    roomCameraMode: 'follow',
    timeLoop: { cycleMs: 9500, maxEchoes: 2 },
    archetype: 'cooperative_echo',
    discoveryBox: {
      enabled: true,
      mechanic: 'Golden Chrono-Loop',
      hintSteps: [
        'Loop 1: ride the elevator & decay plank to hold the golden balcony plate',
        'Loop 2: sprint through the lower vault gate while your Echo keeps it open!'
      ]
    },
    explanations: [
      'Ki — Gold’s golden vault requires a locking Echo perched high above the sealed corridor.',
      'Reach the balcony, rewind time [⚡], then charge through the gate and laser below!'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 1410, y: 650 },
    platforms: [
      p(40, 640, 260, { height: 26 }),
      // Upper route to the golden requireLock balcony
      p(410, 570, 155, { movesTo: { y: 480, time: 1600 } }),
      p(680, 480, 150, { decayMs: 650 }),
      p(930, 410, 210, { height: 24 }),
      // Lower vault floor + sealed overhead wall forcing hero through gate-79
      p(380, 680, 1120, { height: 26 }),
      p(1140, 0, 24, { height: 484 })
    ],
    gates: [{ id: 'gate-79', x: 1140, y: 484, width: 24, height: 196 }],
    pressurePlates: [
      {
        id: 'plate-79',
        x: 1015,
        y: 394,
        width: 84,
        height: 16,
        targetGateId: 'gate-79',
        requireLock: true
      }
    ],
    rhythmLasers: [
      { id: 'au_1', x: 1290, y: 484, width: 14, height: 196, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(1550, 800)],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Unlock the Gold vault in 1 loop or fewer',
      labelFr: 'Ouvre le coffre d’Or en 1 boucle ou moins'
    },
    parTimeMs: 11500,
    parJumps: 7
  }),

  80: build(80, {
    width: 3560,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'mercury_portals_tower',
    discoveryBox: {
      enabled: true,
      mechanic: 'Mercury Dolphin Warps',
      hintSteps: [
        'Each wormhole hangs ~220 px above its deep Mercury pool — unreachable by normal jump!',
        'Plunge deep into each pool to dolphin-leap into the wormhole across a 500 px void!'
      ]
    },
    explanations: [
      'Shō — Plunge into three Mercury basins to dolphin-leap into high wormholes.',
      'Time Dilation slows the 260 ms bridge between geysers, and BPM lasers guard the exits!'
    ],
    player: { position: { x: 95, y: 568 } },
    door: { x: 3435, y: 450 },
    checkpoints: [
      { x: 1065, y: 508 },
      { x: 2370, y: 548 }
    ],
    platforms: [
      // Basin 1: drop into sunken liquid pool -> dolphin leap 220px into wh-80a across 500px void
      p(40, 600, 190, { height: 26 }),
      p(230, 610, 220, { height: 110, matterState: 'liquid' }),
      // Checkpoint 1 + dilated 260ms decay bridge descending into Basin 2
      p(950, 540, 230, { height: 24 }),
      p(1290, 580, 230, { decayMs: 260 }),
      // Basin 2: drop off crumbling deck into pool -> dolphin leap 220px into wh-80b across 500px void
      p(1560, 595, 220, { height: 110, matterState: 'liquid' }),
      // Checkpoint 2 + Basin 3 -> dolphin leap 220px into wh-80c across 500px void -> goal
      p(2280, 580, 220, { height: 24 }),
      p(2560, 585, 220, { height: 110, matterState: 'liquid' }),
      p(3280, 480, 240, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-80a',
        inX: 415,
        inY: 390,
        inNormalAngleDeg: 180,
        outX: 790,
        outY: 470,
        outNormalAngleDeg: -24,
        color: '#2dd4bf'
      },
      {
        id: 'wh-80b',
        inX: 1745,
        inY: 375,
        inNormalAngleDeg: 180,
        outX: 2120,
        outY: 495,
        outNormalAngleDeg: -22,
        color: '#38bdf8'
      },
      {
        id: 'wh-80c',
        inX: 2745,
        inY: 365,
        inNormalAngleDeg: 180,
        outX: 3120,
        outY: 425,
        outNormalAngleDeg: -20,
        color: '#f43f5e'
      }
    ],
    rhythmLasers: [
      { id: 'hg_1', x: 2020, y: 310, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'hg_2', x: 3220, y: 290, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(3560, 880)],
    particles: [
      { x: 1140, y: 506, type: 'timeDilation' },
      { x: 2450, y: 546, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain all three Mercury dolphin warps in HYPER',
      labelFr: 'Enchaîne les trois sauts du dauphin de Mercure en HYPER'
    },
    parTimeMs: 12500,
    parJumps: 6
  }),

  81: build(81, {
    width: 660,
    height: 720,
    roomCameraMode: 'fit',
    archetype: 'thallium_submerged_warp',
    discoveryBox: {
      enabled: true,
      mechanic: 'Submerged Wormhole',
      hintSteps: [
        'A hanging bulkhead blocks surface swimmers above the Thallium pool',
        'Dive underneath into the submerged wormhole — it fires you straight onto the upper deck!'
      ]
    },
    explanations: [
      'Ten — Dive beneath the solid bulkhead into an underwater wormhole hidden inside the pool.',
      'Your dive speed launches you vertically up to the upper chamber past the laser!'
    ],
    player: { position: { x: 75, y: 408 } },
    door: { x: 565, y: 200 },
    platforms: [
      p(20, 440, 120, { height: 170 }),
      // Sunken liquid pool with overhanging bulkhead ceiling (right shaft open for upward warp)
      p(140, 500, 350, { height: 150, matterState: 'liquid' }),
      p(140, 120, 190, { height: 24 }),
      p(300, 144, 16, { height: 336 }),
      // Lower right wall (240px below portal terrace — unreachable by normal 144px jump)
      p(490, 470, 150, { height: 220 }),
      // Upper portal terrace
      p(420, 230, 220, { height: 24 })
    ],
    wormholes: [
      {
        id: 'wh-81',
        inX: 425,
        inY: 565,
        inNormalAngleDeg: 180,
        outX: 365,
        outY: 200,
        outNormalAngleDeg: -22,
        color: '#22c55e'
      }
    ],
    rhythmLasers: [
      { id: 'tl_1', x: 485, y: 60, width: 14, height: 170, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(660, 720)],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Warp from beneath the pool with ZERO jumps',
      labelFr: 'Surgis sous le bassin avec ZÉRO saut'
    },
    parTimeMs: 4800,
    parJumps: 0
  }),

  82: build(82, {
    width: 2900,
    height: 880,
    roomCameraMode: 'follow',
    allowCloneFusion: false,
    archetype: 'lead_pauli_vault',
    explanations: [
      'Ketsu — Breach both thick Lead shields with Tunnel orbs while your clone holds the vault open.',
      'Switch focus at the locking balcony, grab the second Tunnel charge behind the gate, and burst out!'
    ],
    player: { position: { x: 105, y: 588 } },
    door: { x: 2740, y: 550 },
    checkpoints: [{ x: 1140, y: 508 }],
    platforms: [
      // Act 1: Cryo runway -> Tunnel through Lead Wall 1 -> Wormhole -> Checkpoint
      p(40, 620, 420, { height: 24, matterState: 'cryo' }),
      p(460, 180, 48, { height: 464 }),
      p(1050, 540, 320, { height: 24 }),
      // Act 2: Duplicate + crumbling climb -> Balcony lock plate -> Gated Lead Wall 2
      p(1480, 480, 160, { decayMs: 700 }),
      p(1740, 420, 230, { height: 24 }),
      p(2060, 580, 360, { height: 26 }),
      p(2420, 0, 52, { height: 580 }),
      p(2472, 580, 370, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-82',
        inX: 590,
        inY: 575,
        inNormalAngleDeg: 180,
        outX: 880,
        outY: 500,
        outNormalAngleDeg: -30,
        color: '#94a3b8'
      }
    ],
    gates: [{ id: 'gate-82', x: 2160, y: 0, width: 24, height: 580 }],
    pressurePlates: [
      {
        id: 'plate-82',
        x: 1815,
        y: 404,
        width: 84,
        height: 16,
        targetGateId: 'gate-82',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    rhythmLasers: [
      { id: 'pb_1', x: 2560, y: 400, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'pb_2', x: 2660, y: 400, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(2900, 880)],
    particles: [
      { x: 320, y: 586, type: 'tunnel' },
      { x: 1240, y: 506, type: 'duplicate' },
      { x: 2260, y: 546, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'max_switches',
      target: 1,
      labelEn: 'Breach both Lead shields with 1 switch or fewer',
      labelFr: 'Perce les deux blindages en 1 bascule ou moins'
    },
    parTimeMs: 11800,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 20 — Crépuscule Radioactif & Relais du Radon (Z = 83..86)
  // ---------------------------------------------------------------------------
  83: build(83, {
    width: 3250,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'bismuth_crystals',
    explanations: [
      'Ki — Phase stairs lead to two 485 px wave chasms linked by an angled wormhole.',
      'Grab each Condense orb cleanly on the neutral landings and crystallize mid-air!'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 3110, y: 470 },
    checkpoints: [{ x: 1715, y: 528 }],
    platforms: [
      p(40, 640, 200, { height: 26 }),
      p(380, 585, 145, { phase: 'magenta' }),
      p(660, 530, 145, { phase: 'cyan' }),
      // Neutral terrace 1 + Condense orb across 485px void
      p(940, 560, 210, { height: 24 }),
      p(1635, 560, 220, { height: 24 }),
      // Wormhole launches onto Terrace 2 + Condense orb across second 485px void
      p(2285, 520, 210, { height: 24 }),
      p(2980, 500, 230, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-83',
        inX: 1920,
        inY: 520,
        inNormalAngleDeg: 180,
        outX: 2145,
        outY: 480,
        outNormalAngleDeg: -30,
        color: '#d946ef'
      }
    ],
    spikes: [floor(3250, 880)],
    particles: [
      { x: 1090, y: 526, type: 'condense' },
      { x: 2430, y: 486, type: 'condense' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 10,
      labelEn: 'Crystal-bridge both Bismuth chasms in 10 jumps or fewer',
      labelFr: 'Franchis les gouffres du Bismuth en 10 sauts ou moins'
    },
    parTimeMs: 12200,
    parJumps: 8
  }),

  84: build(84, {
    width: 3200,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'polonium_half_life',
    explanations: [
      'Shō — Both entangled twins race across mirrored 440 ms bridges under dilated time!',
      'Thread four alternating floor and ceiling rhythm lasers to bring Alpha and Beta home.'
    ],
    player: { position: { x: 105, y: 648 } },
    door: { x: 3020, y: 490 },
    checkpoints: [{ x: 1300, y: 528 }],
    entanglement: {
      mode: 'inverted_gravity',
      portalMode: 'dual',
      allowHeroCollision: true,
      betaSpawn: { x: 105, y: 212 },
      betaDoor: { x: 3020, y: 370 }
    },
    platforms: [
      // Alpha (+g) floor decks
      p(40, 680, 260, { height: 26 }),
      p(440, 640, 255, { decayMs: 440 }),
      p(835, 600, 255, { decayMs: 440 }),
      p(1230, 560, 290, { height: 24 }),
      p(1650, 580, 255, { decayMs: 440 }),
      p(2045, 540, 255, { decayMs: 440 }),
      p(2440, 540, 260, { height: 24 }),
      p(2800, 520, 320, { height: 26 }),
      // Beta (-g) exact vertical mirrors: y' = 860 - y - h
      p(40, 154, 260, { height: 26 }),
      p(440, 198, 255, { decayMs: 440 }),
      p(835, 238, 255, { decayMs: 440 }),
      p(1230, 276, 290, { height: 24 }),
      p(1650, 258, 255, { decayMs: 440 }),
      p(2045, 298, 255, { decayMs: 440 }),
      p(2440, 296, 260, { height: 24 }),
      p(2800, 314, 320, { height: 26 })
    ],
    rhythmLasers: [
      { id: 'po_a1', x: 1355, y: 400, width: 14, height: 160, periodBeats: 4, activeBeats: [0] },
      { id: 'po_b1', x: 1495, y: 300, width: 14, height: 160, periodBeats: 4, activeBeats: [2] },
      { id: 'po_a2', x: 2480, y: 380, width: 14, height: 160, periodBeats: 4, activeBeats: [0] },
      { id: 'po_b2', x: 2620, y: 320, width: 14, height: 160, periodBeats: 4, activeBeats: [2] }
    ],
    spikes: [floor(3200, 860), { x: 0, y: 0, width: 3200, height: 16 }],
    particles: [
      { x: 250, y: 646, type: 'timeDilation' },
      { x: 250, y: 214, type: 'timeDilation' },
      { x: 1430, y: 526, type: 'timeDilation' },
      { x: 1430, y: 334, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Synchronize both half-life twins in HYPER',
      labelFr: 'Synchronise les deux jumeaux demi-vie en HYPER'
    },
    parTimeMs: 12000,
    parJumps: 9
  }),

  85: build(85, {
    width: 4250,
    height: 900,
    roomCameraMode: 'follow',
    archetype: 'astatine_gauntlet',
    discoveryBox: {
      enabled: true,
      mechanic: 'Astatine Three-Act Climax',
      hintSteps: [
        'Act 1: Time Dilation 260 ms decks -> Cannon Warp -> Checkpoint 1',
        'Act 2: Triple Bumper Laser Chain -> Plasma | Act 3: 485 px Condense Chasm -> Warp'
      ]
    },
    explanations: [
      'Ten — The three-act Period 6 boss: dilated decays, bumper lasers, and a 485 px wave chasm.',
      'Reach both mid-course checkpoints and sprint across Cryo into the Radon prelude!'
    ],
    player: { position: { x: 105, y: 628 } },
    door: { x: 4080, y: 440 },
    checkpoints: [
      { x: 1600, y: 508 },
      { x: 2820, y: 408 }
    ],
    platforms: [
      // Act 1: Dilated 260ms sprint + Wormhole Cannon
      p(40, 660, 260, { height: 26 }),
      p(440, 620, 245, { decayMs: 260 }),
      p(830, 580, 245, { decayMs: 260 }),
      p(1500, 540, 240, { height: 24 }),
      // Act 2: Bumper chain + Plasma spring -> Checkpoint 2
      p(2460, 620, 160, { height: 24, matterState: 'plasma' }),
      p(2740, 440, 240, { height: 24 }),
      // Act 3: 485px Condense chasm -> Wormhole -> Cryo finish
      p(3465, 480, 170, { matterState: 'cryo' }),
      p(3950, 470, 240, { height: 26 })
    ],
    directionalBumpers: [
      { x: 1830, y: 480, radius: 24, angleDeg: -38, speed: 600 },
      { x: 2060, y: 440, radius: 24, angleDeg: -30, speed: 580 },
      { x: 2290, y: 450, radius: 24, angleDeg: -22, speed: 560 }
    ],
    wormholes: [
      {
        id: 'wh-85a',
        inX: 1140,
        inY: 540,
        inNormalAngleDeg: 180,
        outX: 1360,
        outY: 500,
        outNormalAngleDeg: -35,
        color: '#fb7185'
      },
      {
        id: 'wh-85b',
        inX: 3685,
        inY: 440,
        inNormalAngleDeg: 180,
        outX: 3860,
        outY: 430,
        outNormalAngleDeg: -25,
        color: '#a855f7'
      }
    ],
    rhythmLasers: [
      { id: 'at_1', x: 1945, y: 310, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'at_2', x: 2175, y: 310, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(4250, 900)],
    particles: [
      { x: 250, y: 626, type: 'timeDilation' },
      { x: 2940, y: 406, type: 'condense' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Conquer Astatine’s three acts in HYPER coherence',
      labelFr: 'Dompte les trois actes de l’Astate en cohérence HYPER'
    },
    parTimeMs: 14500,
    parJumps: 9
  }),

  86: anchor(86, {
    discoveryBox: {
      enabled: true,
      mechanic: 'Noble Playground: Radon Temporal Relay',
      hintSteps: [
        'Zero spikes — ride bumpers and Time Dilation across 8 undulating 350 ms bridges',
        'Blitz straight to the Radon portal or rewind with Chrono-Loop just for fun!'
      ]
    },
    explanations: [
      'Ketsu — Radon Noble Playground: zero hazards, Chrono-Loop + Time Dilation rollercoaster!',
      'Trigger Time Dilation and bumpers to blitz across 8 undulating 350 ms decay bridges!'
    ]
  })
};
