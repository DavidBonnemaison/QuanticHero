import type { LevelData, Platform } from '../../types';
import { PERIODS_5_TO_7_SIGNATURE_LEVELS } from '../signatureLevels/periods5to7';
import { getElementSpectroscopy } from '../spectroscopy';
import type { KishotenketsuArc } from './periods1to3';

type HandcraftedLevelInput = Omit<
  LevelData,
  'id' | 'symbol' | 'atom' | 'period' | 'hue' | 'antiHue'
>;

export const PERIOD_7_KISHOTENKETSU_ARCS: readonly KishotenketsuArc[] = [
  {
    id: 'quatuor-21',
    periodLabel: 'Période 7 · Quatuor 21 (Fr – Th)',
    titleEn: 'Temptation & Gravitational Collapse',
    titleFr: 'La Tentation & L’Effondrement',
    beats: [
      { z: 87, role: 'ki', titleEn: 'Francium Instability', titleFr: 'Instabilité du Francium' },
      { z: 88, role: 'sho', titleEn: 'Conservation Cage', titleFr: 'La Cage de Conservation' },
      { z: 89, role: 'ten', titleEn: 'Actinium Collapse', titleFr: 'Mâchoires d’Actinium' },
      { z: 90, role: 'ketsu', titleEn: 'Thorium Crush Gauntlet', titleFr: 'L’Étau du Thorium' }
    ]
  },
  {
    id: 'quatuor-22',
    periodLabel: 'Période 7 · Quatuor 22 (Pa – Pu)',
    titleEn: 'Schrödinger’s Cat',
    titleFr: 'Le Chat de Schrödinger',
    beats: [
      { z: 91, role: 'ki', titleEn: 'Wavefunction Bridge', titleFr: 'Le Pont de Schrödinger' },
      { z: 92, role: 'sho', titleEn: 'The Blind Lighthouse', titleFr: 'Le Phare Aveugle' },
      { z: 93, role: 'ten', titleEn: 'Neptunium Eye Spire', titleFr: 'La Tour des Yeux' },
      { z: 94, role: 'ketsu', titleEn: 'Plutonium Criticality', titleFr: 'Criticité du Plutonium' }
    ]
  },
  {
    id: 'quatuor-23',
    periodLabel: 'Période 7 · Quatuor 23 (Am – Cf)',
    titleEn: 'Fission Relays',
    titleFr: 'Relais de Fission',
    beats: [
      { z: 95, role: 'ki', titleEn: 'Americium Double Lock', titleFr: 'Double Verrou d’Américium' },
      { z: 96, role: 'sho', titleEn: 'Curium Flight Fission', titleFr: 'Fission en Plein Vol' },
      { z: 97, role: 'ten', titleEn: 'Berkelium Pauli Cannon', titleFr: 'Canon de Pauli' },
      {
        z: 98,
        role: 'ketsu',
        titleEn: 'Californium Neutron Flux',
        titleFr: 'Flux du Californium'
      }
    ]
  },
  {
    id: 'quatuor-24',
    periodLabel: 'Période 7 · Quatuor 24 (Es – No)',
    titleEn: 'Relativity & Temporal Surf',
    titleFr: 'Relativité & Surf Temporel',
    beats: [
      { z: 99, role: 'ki', titleEn: 'Einsteinium Relativity', titleFr: 'Relativité d’Einsteinium' },
      { z: 100, role: 'sho', titleEn: 'Fermium Temporal Surf', titleFr: 'Surf du Fermium' },
      { z: 101, role: 'ten', titleEn: 'Triple Echo Spire', titleFr: 'La Tour aux Trois Échos' },
      {
        z: 102,
        role: 'ketsu',
        titleEn: 'Nobelium Pauli Echo',
        titleFr: 'Écho de Pauli du Nobélium'
      }
    ]
  },
  {
    id: 'quatuor-25',
    periodLabel: 'Période 7 · Quatuor 25 (Lr – Sg)',
    titleEn: 'Elemental Synthesis',
    titleFr: 'Synthèse Élémentaire',
    beats: [
      {
        z: 103,
        role: 'ki',
        titleEn: 'Lawrencium Dive Phase',
        titleFr: 'Phase Plongée du Lawrencium'
      },
      { z: 104, role: 'sho', titleEn: 'Rutherfordium Orbits', titleFr: 'Orbites du Rutherfordium' },
      {
        z: 105,
        role: 'ten',
        titleEn: 'Dubnium Buoyancy Shaft',
        titleFr: 'Puits de Poussée du Dubnium'
      },
      {
        z: 106,
        role: 'ketsu',
        titleEn: 'Seaborgium Relativistic Lift',
        titleFr: 'Ascenseur du Seaborgium'
      }
    ]
  },
  {
    id: 'quatuor-26',
    periodLabel: 'Période 7 · Quatuor 26 (Bh – Ds)',
    titleEn: 'Fundamental Forces',
    titleFr: 'Forces Fondamentales',
    beats: [
      { z: 107, role: 'ki', titleEn: 'Bohrium Polarity Flip', titleFr: 'Inversions du Bohrium' },
      { z: 108, role: 'sho', titleEn: 'Hassium Event Horizon', titleFr: 'Horizon du Hassium' },
      {
        z: 109,
        role: 'ten',
        titleEn: 'Meitnerium Tunnel Breach',
        titleFr: 'Brèche Tunnel du Meitnérium'
      },
      {
        z: 110,
        role: 'ketsu',
        titleEn: 'Darmstadtium Reveal Tether',
        titleFr: 'Laisse Révélée du Darmstadtium'
      }
    ]
  },
  {
    id: 'quatuor-27',
    periodLabel: 'Période 7 · Quatuor 27 (Rg – Fl)',
    titleEn: 'Total Symmetry',
    titleFr: 'Symétrie Totale',
    beats: [
      {
        z: 111,
        role: 'ki',
        titleEn: 'Roentgenium Mirror Rhythm',
        titleFr: 'Miroir Rythmique du Roentgenium'
      },
      {
        z: 112,
        role: 'sho',
        titleEn: 'Copernicium Central Parity',
        titleFr: 'Parité Centrale du Copernicium'
      },
      { z: 113, role: 'ten', titleEn: 'Nihonium Dual Phase', titleFr: 'Double Phase du Nihonium' },
      {
        z: 114,
        role: 'ketsu',
        titleEn: 'Flerovium Dual Dilation',
        titleFr: 'Dilatation Double du Flérovium'
      }
    ]
  },
  {
    id: 'quatuor-28',
    periodLabel: 'Période 7 · Quatuor 28 (Mc – Og)',
    titleEn: 'The Quantum Apotheosis',
    titleFr: 'L’Apothéose Quantique',
    beats: [
      { z: 115, role: 'ki', titleEn: 'Moscovium Triple Eye', titleFr: 'Triple Œil du Moscovium' },
      {
        z: 116,
        role: 'sho',
        titleEn: 'Livermorium Pauli Crush',
        titleFr: 'Étau Pauli du Livermorium'
      },
      {
        z: 117,
        role: 'ten',
        titleEn: 'Tennessine Three-Act Trial',
        titleFr: 'Épreuve Trois Actes du Tennesse'
      },
      { z: 118, role: 'ketsu', titleEn: 'Oganesson Apotheosis', titleFr: 'Apothéose Oganesson' }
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

/** Duplicates Alpha platforms across horizontal mirror x' = width - x - w. */
function mirrorX(width: number, alphaPlatforms: Platform[]): Platform[] {
  return [
    ...alphaPlatforms,
    ...alphaPlatforms.map((pl) => ({ ...pl, x: width - pl.x - pl.width }))
  ];
}

/** Duplicates Alpha platforms across central symmetry (width - x - w, height - y - h). */
function mirrorCentral(width: number, height: number, alphaPlatforms: Platform[]): Platform[] {
  return [
    ...alphaPlatforms,
    ...alphaPlatforms.map((pl) => ({
      ...pl,
      x: width - pl.x - pl.width,
      y: height - pl.y - pl.height
    }))
  ];
}

export const PERIOD_7_HANDCRAFTED_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // QUATUOR 21 — La Tentation & L’Effondrement (Z = 87..90)
  // ---------------------------------------------------------------------------
  87: build(87, {
    width: 3100,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1550, startAfterMs: 650 },
    archetype: 'francium_instability',
    discoveryBox: {
      enabled: true,
      mechanic: 'Half-Life Pursuit',
      hintSteps: [
        'Francium decays faster than anything — long 240 ms bridges shatter under normal speed',
        'Grab both Time Dilation orbs to slow collapse while outrunning your antimatter clone!'
      ]
    },
    explanations: [
      'Ki — Extreme instability: 240 ms half-life decks crumble before a normal runner crosses.',
      'Use dilated time to survive the ice and thread both rhythm lasers ahead of the clone!'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 2940, y: 490 },
    platforms: [
      p(40, 640, 260, { height: 26 }),
      p(445, 600, 245, { decayMs: 240 }),
      p(835, 560, 245, { decayMs: 240 }),
      p(1225, 540, 240, { height: 24, matterState: 'cryo' }),
      p(1615, 560, 245, { decayMs: 240 }),
      p(2005, 520, 245, { decayMs: 240 }),
      p(2395, 540, 175, { matterState: 'cryo' }),
      p(2720, 520, 320, { height: 26 })
    ],
    rhythmLasers: [
      { id: 'fr_1', x: 1350, y: 370, width: 14, height: 170, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'fr_2', x: 2635, y: 350, width: 14, height: 170, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(3100, 860)],
    particles: [
      { x: 250, y: 606, type: 'timeDilation' },
      { x: 1405, y: 506, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun Francium decay in HYPER coherence',
      labelFr: 'Survis à la demi-vie du Francium en cohérence HYPER'
    },
    parTimeMs: 11200,
    parJumps: 8
  }),

  88: anchor(88, {
    explanations: [
      'Shō — Conservation Cage: DO NOT touch the 5 tempting overhead bait orbs!',
      'Thread the low-arc undulating gauntlet to keep the golden portal cage open.'
    ]
  }),

  89: build(89, {
    width: 3150,
    height: 960,
    roomCameraMode: 'follow',
    collapse: { delayMs: 2200, speedY: 22 },
    archetype: 'actinium_collapse',
    discoveryBox: {
      enabled: true,
      mechanic: 'Gravitational Collapse',
      hintSteps: [
        'Neon spike jaws close in from ceiling and floor once Actinium destabilizes!',
        'Grab Time Dilation orbs to slow the crush and decay decks, then warp through the cannon!'
      ]
    },
    explanations: [
      'Ten — Ceiling and floor spike jaws crush inward across the horizontal shaft.',
      'Time Dilation slows both jaws and 250 ms bridges — dive through the wormhole before they meet!'
    ],
    player: { position: { x: 105, y: 558 } },
    door: { x: 2980, y: 510 },
    platforms: [
      p(40, 590, 260, { height: 26 }),
      p(445, 570, 245, { decayMs: 250 }),
      p(835, 550, 185, { matterState: 'cryo' }),
      p(1600, 540, 230, { height: 24 }),
      p(1975, 560, 245, { decayMs: 250 }),
      p(2360, 540, 175, { matterState: 'cryo' }),
      p(2680, 540, 390, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-89',
        inX: 1055,
        inY: 510,
        inNormalAngleDeg: 180,
        outX: 1475,
        outY: 500,
        outNormalAngleDeg: -14,
        color: '#38bdf8'
      }
    ],
    spikes: [floor(3150, 960)],
    particles: [
      { x: 250, y: 556, type: 'timeDilation' },
      { x: 1775, y: 506, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Escape the Actinium collapse in HYPER coherence',
      labelFr: 'Échappe à l’effondrement de l’Actinium en HYPER'
    },
    parTimeMs: 11000,
    parJumps: 7
  }),

  90: build(90, {
    width: 3450,
    height: 960,
    roomCameraMode: 'follow',
    collapse: { delayMs: 2000, speedY: 23 },
    archetype: 'thorium_crush_gauntlet',
    explanations: [
      'Ketsu — Closing jaws, 250 ms bridges, flat neon bumpers and two BPM lasers inside the vise.',
      'Hold horizontal flow off the low-arc bumpers so you never graze the descending ceiling!'
    ],
    player: { position: { x: 105, y: 568 } },
    door: { x: 3270, y: 510 },
    checkpoints: [{ x: 1730, y: 528 }],
    platforms: [
      p(40, 600, 260, { height: 26 }),
      p(445, 580, 245, { decayMs: 250 }),
      // Flat bumper launch across center bridge -> Checkpoint terrace
      p(1110, 560, 240),
      p(1600, 560, 260, { height: 24 }),
      p(2005, 550, 245, { decayMs: 250 }),
      // Second flat bumper + Cryo laser finish
      p(2660, 550, 175, { matterState: 'cryo' }),
      p(3065, 540, 320, { height: 26 })
    ],
    directionalBumpers: [
      { x: 765, y: 515, radius: 24, angleDeg: -30, speed: 580 },
      { x: 1445, y: 505, radius: 24, angleDeg: -26, speed: 560 },
      { x: 2335, y: 495, radius: 24, angleDeg: -34, speed: 600 }
    ],
    rhythmLasers: [
      { id: 'th_1', x: 1515, y: 390, width: 14, height: 170, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'th_2', x: 3000, y: 370, width: 14, height: 170, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(3450, 960)],
    particles: [
      { x: 250, y: 566, type: 'timeDilation' },
      { x: 1805, y: 526, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outpace the Thorium jaws in HYPER coherence',
      labelFr: 'Devance l’étau du Thorium en cohérence HYPER'
    },
    parTimeMs: 12000,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 22 — Le Chat de Schrödinger (Z = 91..94)
  // ---------------------------------------------------------------------------
  91: build(91, {
    width: 660,
    height: 700,
    roomCameraMode: 'fit',
    archetype: 'schrodinger_bridge',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wavefunction Observation ([⚡] ◉)',
      hintSteps: [
        'Superposed bridges & spikes start intangible until observed!',
        'Watch the ghostly B-state (>50% bright), then tap [⚡] to lock bridges LOW & lift spikes UP!'
      ]
    },
    explanations: [
      'Ki — Nothing is solid until observed: trigger [⚡] when the lower B-state dominates (>50%).',
      'Lock both ascending bridges at y=500 & y=420, and lift the superposed spike off the portal deck!'
    ],
    player: { position: { x: 80, y: 548 } },
    door: { x: 585, y: 310 },
    platforms: [
      p(20, 580, 150, { height: 26 }),
      // State A sits unreachable high; State B (altY) builds the climb to the high portal terrace
      {
        x: 195,
        y: 300,
        width: 140,
        height: 22,
        superposition: { altX: 195, altY: 500, periodMs: 2800, lockDurationMs: 3400 }
      },
      {
        x: 365,
        y: 230,
        width: 140,
        height: 22,
        superposition: { altX: 365, altY: 420, periodMs: 2800, lockDurationMs: 3400 }
      },
      // Portal terrace 240px higher than floor (unreachable from spawn without observed bridges)
      p(495, 340, 145, { height: 26 })
    ],
    spikes: [
      {
        x: 505,
        y: 322,
        width: 44,
        height: 18,
        superposition: { altX: 505, altY: 140, periodMs: 2400, lockDurationMs: 3400 }
      },
      floor(660, 700)
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_observations',
      target: 2,
      labelEn: 'Collapse the Protactinium stairs in 2 observations or fewer',
      labelFr: 'Effondre l’escalier en 2 observations ou moins'
    },
    parTimeMs: 7000,
    parJumps: 4
  }),

  92: anchor(92, {
    explanations: [
      'Shō — Twin Observer Beams sweep superposed spikes across an undulating Uranium gauntlet!',
      'Press [⚡] (◉) to observe and lock the superposed exit bridges before the portal.'
    ]
  }),

  93: build(93, {
    width: 620,
    height: 1240,
    roomCameraMode: 'tower',
    screenWrap: 'horizontal',
    archetype: 'neptunium_eye_tower',
    discoveryBox: {
      enabled: true,
      mechanic: 'Rotating Observer Tower',
      hintSteps: [
        'Counter-rotating Observer Beams sweep the entire shaft and collapse ledges automatically',
        'Time each climb step or wrap horizontally across the edges as beams lock the stairs!'
      ]
    },
    explanations: [
      'Ten — Two 360° rotating Observer Beams awaken a zigzag spire of superposed platforms.',
      'Wrap horizontally across the tower edges or surf the upper Cryo quantum ledges to the peak!'
    ],
    player: { position: { x: 105, y: 1128 } },
    door: { x: 115, y: 170 },
    checkpoints: [{ x: 110, y: 648 }],
    observerBeams: [
      { x: 310, y: 900, sweepAngleDeg: 360, speedDegPerSec: 36, range: 420 },
      { x: 310, y: 420, sweepAngleDeg: 360, speedDegPerSec: -32, range: 420 }
    ],
    platforms: [
      p(40, 1160, 210, { height: 26 }),
      {
        x: 295,
        y: 1060,
        width: 155,
        height: 22,
        superposition: { altX: 295, altY: 965, periodMs: 2800, lockDurationMs: 3400 }
      },
      {
        x: 115,
        y: 960,
        width: 155,
        height: 22,
        superposition: { altX: 115, altY: 865, periodMs: 2600, lockDurationMs: 3400 }
      },
      {
        x: 335,
        y: 860,
        width: 155,
        height: 22,
        superposition: { altX: 335, altY: 765, periodMs: 3000, lockDurationMs: 3400 }
      },
      p(160, 760, 155, { height: 22 }),
      // Mid-tower solid checkpoint terrace
      p(40, 680, 220, { height: 24 }),
      {
        x: 295,
        y: 580,
        width: 155,
        height: 22,
        matterState: 'cryo',
        superposition: { altX: 295, altY: 485, periodMs: 2800, lockDurationMs: 3400 }
      },
      {
        x: 115,
        y: 480,
        width: 155,
        height: 22,
        superposition: { altX: 115, altY: 385, periodMs: 2600, lockDurationMs: 3400 }
      },
      {
        x: 335,
        y: 380,
        width: 155,
        height: 22,
        superposition: { altX: 335, altY: 285, periodMs: 3000, lockDurationMs: 3400 }
      },
      p(175, 290, 150, { height: 22 }),
      p(40, 200, 220, { height: 26 })
    ],
    spikes: [
      {
        x: 168,
        y: 742,
        width: 32,
        height: 18,
        superposition: { altX: 168, altY: 620, periodMs: 2400, lockDurationMs: 3000 }
      },
      floor(620, 1240)
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_observations',
      target: 3,
      labelEn: 'Summit the Observer spire in 3 manual observations or fewer',
      labelFr: 'Gravis la tour des Yeux en 3 observations ou moins'
    },
    parTimeMs: 12000,
    parJumps: 11
  }),

  94: build(94, {
    width: 3150,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1850, startAfterMs: 700 },
    archetype: 'plutonium_criticality',
    explanations: [
      'Ketsu — Observe quantum bridges ahead of your antimatter clone and fire through a wormhole!',
      'Three sweeping beams keep shifting the spikes — dive the liquid basin to leap high over danger!'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 2980, y: 490 },
    checkpoints: [{ x: 1705, y: 488 }],
    observerBeams: [
      { x: 640, y: 290, sweepAngleDeg: 140, speedDegPerSec: 44, range: 490 },
      { x: 1550, y: 260, sweepAngleDeg: 140, speedDegPerSec: -42, range: 490 },
      { x: 2480, y: 280, sweepAngleDeg: 150, speedDegPerSec: 46, range: 490 }
    ],
    platforms: [
      p(40, 640, 240, { height: 26 }),
      {
        x: 410,
        y: 590,
        width: 175,
        height: 22,
        superposition: { altX: 410, altY: 470, periodMs: 2800, lockDurationMs: 3400 }
      },
      {
        x: 715,
        y: 540,
        width: 175,
        height: 22,
        superposition: { altX: 715, altY: 425, periodMs: 2600, lockDurationMs: 3400 }
      },
      p(1020, 560, 175, { matterState: 'cryo' }),
      // Optional sunken liquid basin beneath the mid-course warp for dolphin-leap vaults
      p(1270, 620, 250, { height: 90, matterState: 'liquid' }),
      // Wormhole cannon launches onto mid Checkpoint terrace
      p(1565, 520, 280, { height: 24 }),
      {
        x: 2020,
        y: 520,
        width: 175,
        height: 22,
        superposition: { altX: 2020, altY: 410, periodMs: 2600, lockDurationMs: 3400 }
      },
      {
        x: 2330,
        y: 540,
        width: 175,
        height: 22,
        superposition: { altX: 2330, altY: 430, periodMs: 2800, lockDurationMs: 3400 }
      },
      p(2640, 520, 440, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-94',
        inX: 1245,
        inY: 510,
        inNormalAngleDeg: 180,
        outX: 1485,
        outY: 475,
        outNormalAngleDeg: -18,
        color: '#f97316'
      }
    ],
    spikes: [
      {
        x: 1795,
        y: 502,
        width: 40,
        height: 18,
        superposition: { altX: 1795, altY: 375, periodMs: 2400, lockDurationMs: 3000 }
      },
      {
        x: 2740,
        y: 502,
        width: 40,
        height: 18,
        superposition: { altX: 2740, altY: 375, periodMs: 2400, lockDurationMs: 3000 }
      },
      floor(3150, 860)
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_observations',
      target: 3,
      labelEn: 'Outrun Plutonium criticality in 3 observations or fewer',
      labelFr: 'Maîtrise la criticité du Plutonium en 3 observations ou moins'
    },
    parTimeMs: 10500,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 23 — Relais de Fission (Z = 95..98)
  // ---------------------------------------------------------------------------
  95: build(95, {
    width: 3150,
    height: 860,
    roomCameraMode: 'follow',
    allowCloneFusion: false,
    archetype: 'americium_double_lock',
    explanations: [
      'Ki — Two gated chambers, two clones: lock each auto-switch plate across moving & decaying decks!',
      'Time both rhythm lasers inside the corridors so neither twin arrives on a dead beat.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 2980, y: 470 },
    checkpoints: [{ x: 1580, y: 508 }],
    platforms: [
      // Act 1
      p(40, 640, 240, { height: 26 }),
      p(410, 580, 155, { movesTo: { y: 495, time: 1650 } }),
      p(700, 520, 250, { height: 24 }),
      p(1080, 540, 400, { height: 26 }),
      // Act 2 Checkpoint + Duplicate #2 -> Balcony lock -> Decay sprint
      p(1520, 540, 260, { height: 24 }),
      p(1910, 480, 155, { movesTo: { y: 400, time: 1600 } }),
      p(2195, 420, 230, { height: 24 }),
      p(2550, 500, 160, { decayMs: 600 }),
      p(2830, 500, 270, { height: 26 })
    ],
    gates: [
      { id: 'gate-95a', x: 1210, y: 0, width: 24, height: 540 },
      { id: 'gate-95b', x: 2630, y: 0, width: 24, height: 500 }
    ],
    pressurePlates: [
      {
        id: 'plate-95a',
        x: 785,
        y: 504,
        width: 84,
        height: 16,
        targetGateId: 'gate-95a',
        requireLock: true,
        autoSwitchOnTrigger: true
      },
      {
        id: 'plate-95b',
        x: 2270,
        y: 404,
        width: 84,
        height: 16,
        targetGateId: 'gate-95b',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    rhythmLasers: [
      { id: 'am_1', x: 1350, y: 360, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'am_2', x: 2905, y: 320, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(3150, 860)],
    particles: [
      { x: 205, y: 606, type: 'duplicate' },
      { x: 1695, y: 506, type: 'duplicate' }
    ],
    quantumChallenge: {
      kind: 'max_switches',
      target: 2,
      labelEn: 'Unlock both Americium chambers in 2 switches or fewer',
      labelFr: 'Ouvre les deux chambres en 2 bascules ou moins'
    },
    parTimeMs: 11500,
    parJumps: 8
  }),

  96: build(96, {
    width: 660,
    height: 720,
    roomCameraMode: 'fit',
    allowCloneFusion: true,
    archetype: 'curium_fission_tower',
    discoveryBox: {
      enabled: true,
      mechanic: 'Super-Quanta Flight Fission',
      hintSteps: [
        'Merge with your clone into golden Super-Quanta, then jump toward the high balcony',
        'Tap [⚡] AT THE APEX of your Super-Quanta jump to fission UP onto the 310 px ledge!'
      ]
    },
    explanations: [
      'Shō — Neither a normal jump (144 px) nor Super-Quanta alone (251 px) reaches 310 px!',
      'Merge into Super-Quanta, leap toward the ledge, and press [⚡] mid-air to fission upward!'
    ],
    player: { position: { x: 85, y: 588 } },
    door: { x: 565, y: 280 },
    platforms: [
      p(20, 620, 320, { height: 26 }),
      // Upper balcony 310px higher than spawn deck with a cracked landing slab for fused Super-Quanta
      p(365, 310, 110, { height: 26 }),
      p(475, 310, 90, { height: 22, cracked: true, crackedMinVy: 460 }),
      p(565, 310, 75, { height: 26 }),
      // Framing wall below right edge so lower floor does not reach right wall
      p(365, 336, 24, { height: 368 })
    ],
    rhythmLasers: [
      { id: 'cm_1', x: 475, y: 130, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(660, 720)],
    particles: [{ x: 225, y: 586, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 2,
      labelEn: 'Reach the Curium summit with flight fission in 2 jumps or fewer',
      labelFr: 'Atteins le sommet par fission en vol en 2 sauts ou moins'
    },
    parTimeMs: 5200,
    parJumps: 1
  }),

  97: build(97, {
    width: 3350,
    height: 880,
    roomCameraMode: 'follow',
    allowCloneFusion: false,
    archetype: 'berkelium_pauli_cannon',
    discoveryBox: {
      enabled: true,
      mechanic: 'Pauli × Wormhole Ballistics',
      hintSteps: [
        'Grab Duplicate + Pauli and jump off each deck to detonate across a 420 px chasm!',
        'Chain the plasma trampolines into the mid-course wormhole and lasers!'
      ]
    },
    explanations: [
      'Ten — Twin Pauli blasts catapult you over two 420 px radioactive abysses.',
      'Ride the Plasma trampolines, grab the checkpoint trio, and clear the final laser!'
    ],
    player: { position: { x: 95, y: 608 } },
    door: { x: 3140, y: 430 },
    checkpoints: [{ x: 1735, y: 508 }],
    platforms: [
      // Act 1: Duplicate + Pauli launch across 420px chasm -> Plasma bounce -> Wormhole -> Checkpoint
      p(40, 640, 390, { height: 26 }),
      p(850, 540, 220, { height: 24, matterState: 'plasma' }),
      p(1190, 540, 220, { height: 24, matterState: 'cryo' }),
      p(1670, 540, 390, { height: 24 }),
      // Act 2: Second Pauli launch across 420px chasm -> Plasma bounce -> Final run
      p(2480, 460, 220, { height: 22, matterState: 'plasma' }),
      p(2820, 460, 420, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-97',
        inX: 1460,
        inY: 500,
        inNormalAngleDeg: 180,
        outX: 1580,
        outY: 485,
        outNormalAngleDeg: -16,
        color: '#38bdf8'
      }
    ],
    rhythmLasers: [
      { id: 'bk_1', x: 1300, y: 360, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'bk_2', x: 2920, y: 280, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(3350, 880)],
    particles: [
      { x: 180, y: 604, type: 'duplicate' },
      { x: 330, y: 604, type: 'pauli' },
      { x: 1810, y: 504, type: 'duplicate' },
      { x: 1960, y: 504, type: 'pauli' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Launch both Pauli cannons in HYPER coherence',
      labelFr: 'Déclenche les deux canons de Pauli en HYPER'
    },
    parTimeMs: 9800,
    parJumps: 5
  }),

  98: build(98, {
    width: 3550,
    height: 880,
    roomCameraMode: 'follow',
    allowCloneFusion: true,
    cosmicClone: { delayMs: 1800, startAfterMs: 700 },
    archetype: 'californium_neutron_flux',
    explanations: [
      'Ketsu — Pauli launch, wormholes, locking gate, Clone Fusion, Tunnel breach AND the dark clone!',
      'Lock the gate, warp home, and phase straight through the final quantum barrier!'
    ],
    player: { position: { x: 95, y: 608 } },
    door: { x: 3420, y: 470 },
    checkpoints: [{ x: 1755, y: 508 }],
    platforms: [
      // Act 1: Pauli launch across 420px chasm -> Cryo hop -> Wormhole 1 -> Checkpoint
      p(40, 640, 390, { height: 26 }),
      p(850, 540, 220, { height: 24, matterState: 'cryo' }),
      p(1190, 540, 240, { height: 24 }),
      p(1690, 540, 280, { height: 24 }),
      // Act 2: Balcony lock plate -> Gated terrace -> Wormhole 2 -> Decay -> Tunnel breach -> Portal
      p(2090, 470, 220, { height: 24 }),
      p(2430, 560, 360, { height: 26 }),
      p(3030, 500, 160, { decayMs: 560 }),
      p(3300, 500, 210, { height: 26 }),
      // Thin quantum tunnel barrier guarding the final portal deck
      p(3325, 0, 24, { height: 500 })
    ],
    wormholes: [
      {
        id: 'wh-98a',
        inX: 1480,
        inY: 500,
        inNormalAngleDeg: 180,
        outX: 1600,
        outY: 485,
        outNormalAngleDeg: -16,
        color: '#fb923c'
      },
      {
        id: 'wh-98b',
        inX: 2840,
        inY: 515,
        inNormalAngleDeg: 180,
        outX: 2945,
        outY: 465,
        outNormalAngleDeg: -16,
        color: '#a855f7'
      }
    ],
    gates: [{ id: 'gate-98', x: 2610, y: 0, width: 24, height: 560 }],
    pressurePlates: [
      {
        id: 'plate-98',
        x: 2160,
        y: 454,
        width: 84,
        height: 16,
        targetGateId: 'gate-98',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    spikes: [floor(3550, 880)],
    particles: [
      { x: 180, y: 604, type: 'duplicate' },
      { x: 330, y: 604, type: 'pauli' },
      { x: 1875, y: 504, type: 'duplicate' },
      { x: 3110, y: 464, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun Californium’s neutron flux in HYPER',
      labelFr: 'Dompte le flux du Californium en cohérence HYPER'
    },
    parTimeMs: 11800,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 24 — Relativité & Surf Temporel (Z = 99..102)
  // ---------------------------------------------------------------------------
  99: build(99, {
    width: 3350,
    height: 960,
    roomCameraMode: 'follow',
    collapse: { delayMs: 2800, speedY: 15 },
    archetype: 'einsteinium_relativity',
    explanations: [
      'Ki — Dilate spacetime against collapse jaws, curved gravity wells, and inverted relativity!',
      'Keep low after the Plasma springboard and ride the ceiling gravity pocket toward the portal.'
    ],
    player: { position: { x: 105, y: 588 } },
    door: { x: 3170, y: 510 },
    checkpoints: [{ x: 1810, y: 508 }],
    localGravityZones: [
      { x: 1350, y: 390, width: 190, height: 145, gravitySign: -1, gravityScale: 0.9 }
    ],
    gravityWells: [{ x: 865, y: 495, radius: 130, strength: 420, polarity: 'attract' }],
    platforms: [
      p(40, 620, 260, { height: 26 }),
      p(445, 580, 245, { decayMs: 240 }),
      // Wormhole 1 -> Low Plasma pad (max apex well below top collapse jaw!)
      p(1035, 660, 165, { height: 24, matterState: 'plasma' }),
      p(1335, 560, 220, { matterState: 'cryo' }),
      // Mid checkpoint + dilated 240ms sprint -> Wormhole 2 -> Portal
      p(1725, 540, 260, { height: 24 }),
      p(2215, 540, 245, { decayMs: 240 }),
      p(2920, 540, 360, { height: 26 }),
      // Ceiling catch covering the inverted localGravityZone (safe below initial collapse jaw y=280)
      p(1330, 380, 230, { height: 22 })
    ],
    wormholes: [
      {
        id: 'wh-99a',
        inX: 745,
        inY: 535,
        inNormalAngleDeg: 180,
        outX: 930,
        outY: 530,
        outNormalAngleDeg: -18,
        color: '#2dd4bf'
      },
      {
        id: 'wh-99b',
        inX: 2525,
        inY: 495,
        inNormalAngleDeg: 180,
        outX: 2770,
        outY: 485,
        outNormalAngleDeg: -26,
        color: '#38bdf8'
      }
    ],
    spikes: [floor(3350, 960)],
    particles: [
      { x: 250, y: 586, type: 'timeDilation' },
      { x: 1925, y: 506, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outlast relativistic collapse in HYPER coherence',
      labelFr: 'Survis à l’effondrement relativiste en HYPER'
    },
    parTimeMs: 11200,
    parJumps: 7
  }),

  100: anchor(100, {
    phaseTrigger: 'wall',
    platforms: [
      { x: 40, y: 680, width: 220, height: 26 },
      { x: 400, y: 600, width: 160, height: 22, phase: 'cyan' },
      { x: 695, y: 515, width: 160, height: 22, decayMs: 620 },
      { x: 990, y: 430, width: 165, height: 22, matterState: 'cryo' },
      { x: 1315, y: 545, width: 165, height: 22, phase: 'magenta' },
      { x: 1630, y: 625, width: 165, height: 22, decayMs: 600 },
      { x: 1965, y: 515, width: 165, height: 22 },
      { x: 2265, y: 445, width: 155, height: 22, matterState: 'cryo' },
      { x: 2540, y: 430, width: 250, height: 26 },
      { x: 2806, y: 170, width: 22, height: 260, kind: 'wall' }
    ],
    explanations: [
      'Shō — Temporal Surf: record a jump arc in Loop 1, then press [⚡] (⟲) to surf your own Echo!',
      'Wall-bounces flip Cyan/Magenta phase across Fermium’s decaying ledges and bumpers!'
    ]
  }),

  101: build(101, {
    width: 620,
    height: 1180,
    roomCameraMode: 'tower',
    screenWrap: 'horizontal',
    timeLoop: { cycleMs: 12000, maxEchoes: 3 },
    archetype: 'mendelevium_echo_tower',
    discoveryBox: {
      enabled: true,
      mechanic: 'Triple Echo Ladder (3 Max Echoes)',
      hintSteps: [
        'Each tier rises 190 px — impossible with a normal 144 px jump!',
        'Stack Cyan (1), Violet (2), and Gold (3) Echoes onto consecutive steps to surf to the peak!'
      ]
    },
    explanations: [
      'Ten — Build a living three-story staircase out of Cyan, Violet, and Gold temporal Echoes!',
      'Park each loop slightly higher up the shaft, then bounce off all three Echoes to clear the lasers!'
    ],
    player: { position: { x: 85, y: 1048 } },
    door: { x: 525, y: 230 },
    platforms: [
      p(20, 1080, 580, { height: 26 }),
      // Step 1: 110px (normal jump) -> Step 2..4: each +190px (strictly requires Ghost Surf on Echoes 1, 2, 3!)
      p(145, 970, 145, { height: 22 }),
      p(295, 780, 145, { height: 22 }),
      p(145, 590, 145, { height: 22 }),
      p(295, 400, 145, { height: 22 }),
      // Summit 140px above Step 4
      p(385, 260, 215, { height: 26 })
    ],
    rhythmLasers: [
      { id: 'md_1', x: 280, y: 430, width: 14, height: 150, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'md_2', x: 455, y: 80, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(620, 1180)],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 3,
      labelEn: 'Climb the triple echo spire in 3 loops or fewer',
      labelFr: 'Gravis la tour en 3 boucles ou moins'
    },
    parTimeMs: 16500,
    parJumps: 9
  }),

  102: build(102, {
    width: 1650,
    height: 800,
    roomCameraMode: 'follow',
    timeLoop: { cycleMs: 12000, maxEchoes: 2 },
    archetype: 'nobelium_echo_pauli_vault',
    explanations: [
      'Ketsu — Echo 1 holds the balcony plate; Echo 2 grabs Pauli inside the vault to catapult you UP & LEFT!',
      'Collide from the left of Echo 2 to rocket onto the sealed 215 px portal balcony!'
    ],
    player: { position: { x: 95, y: 608 } },
    door: { x: 1055, y: 395 },
    platforms: [
      // Lower floor spanning outer hall and inner vault
      p(40, 640, 1560, { height: 26 }),
      // Outer balcony holding requireLock plate for Echo 1
      p(360, 520, 135, { height: 20 }),
      p(530, 410, 210, { height: 22 }),
      // Sealed overhead wall above gate
      p(880, 0, 24, { height: 440 }),
      // Elevated inner vault balcony (215px above floor -> only reachable via Temporal Pauli Repulsion!)
      p(965, 425, 235, { height: 24 })
    ],
    gates: [{ id: 'gate-102', x: 880, y: 440, width: 24, height: 200 }],
    pressurePlates: [
      {
        id: 'plate-102',
        x: 590,
        y: 394,
        width: 84,
        height: 16,
        targetGateId: 'gate-102',
        requireLock: true
      }
    ],
    rhythmLasers: [
      { id: 'no_1', x: 1145, y: 245, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(1650, 800)],
    particles: [{ x: 1420, y: 606, type: 'pauli' }],
    quantumChallenge: {
      kind: 'max_loops',
      target: 2,
      labelEn: 'Solve the Pauli echo vault in 2 loops or fewer',
      labelFr: 'Résous le coffre de Pauli en 2 boucles ou moins'
    },
    parTimeMs: 15000,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 25 — Synthèse Élémentaire (Z = 103..106)
  // ---------------------------------------------------------------------------
  103: build(103, {
    width: 3100,
    height: 860,
    roomCameraMode: 'follow',
    phaseTrigger: 'dive',
    cosmicClone: { delayMs: 1700, startAfterMs: 700 },
    archetype: 'lawrencium_dive_phase',
    discoveryBox: {
      enabled: true,
      mechanic: 'Dive-Phase Shift',
      hintSteps: [
        'Cyan & Magenta bridges only toggle when you tap DOWN to dive mid-air!',
        'Chain every dive-toggle rhythmically so your antimatter clone never catches up!'
      ]
    },
    explanations: [
      'Ki — Phase switches only trigger on your downward dive [↓], chased by your dark clone!',
      'Time each mid-air dive cleanly past the twin BPM lasers toward the Lawrencium gate.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 2940, y: 460 },
    checkpoints: [{ x: 1580, y: 508 }],
    platforms: [
      p(40, 640, 260, { height: 26, phase: 'cyan' }),
      p(435, 575, 220, { phase: 'magenta' }),
      // Rising gas updraft plumes to ride upward before dive-switching phase
      p(680, 390, 80, { height: 220, matterState: 'gas' }),
      p(785, 515, 220, { phase: 'cyan', matterState: 'cryo' }),
      p(1135, 560, 220, { phase: 'magenta' }),
      p(1485, 540, 260, { height: 24 }),
      p(1875, 490, 220, { phase: 'cyan' }),
      p(2120, 360, 80, { height: 210, matterState: 'gas' }),
      p(2225, 490, 220, { phase: 'magenta', matterState: 'cryo' }),
      p(2575, 490, 440, { height: 26, phase: 'cyan' })
    ],
    rhythmLasers: [
      { id: 'lr_1', x: 980, y: 335, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'lr_2', x: 2420, y: 310, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [floor(3100, 860)],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun your clone across Dive-Phase in HYPER coherence',
      labelFr: 'Devance ton clone en Phase-Plongée HYPER'
    },
    parTimeMs: 10200,
    parJumps: 8
  }),

  104: build(104, {
    width: 3580,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'rutherfordium_orbital_pinball',
    explanations: [
      'Shō — Chain 5 neon bumpers, 4 orbital gravity wells, a liquid leap, and a wormhole slingshot!',
      'Stay in smooth ballistic flow across the Cryo landings straight into the Rutherfordium arc.'
    ],
    player: { position: { x: 105, y: 668 } },
    door: { x: 3410, y: 270 },
    checkpoints: [{ x: 1665, y: 508 }],
    platforms: [
      p(40, 700, 230, { height: 26 }),
      // Sunken liquid dolphin-leap pool feeding the first gravity well slingshot
      p(360, 700, 220, { height: 90, matterState: 'liquid' }),
      p(660, 620, 170, { matterState: 'cryo' }),
      p(1220, 540, 170),
      p(1580, 540, 170, { height: 24 }),
      p(2140, 460, 170, { matterState: 'cryo' }),
      p(2700, 380, 170),
      p(3260, 300, 280, { height: 26 })
    ],
    directionalBumpers: [
      { x: 365, y: 640, radius: 24, angleDeg: -38, speed: 600 },
      { x: 925, y: 560, radius: 24, angleDeg: -38, speed: 600 },
      { x: 1845, y: 480, radius: 24, angleDeg: -38, speed: 600 },
      { x: 2405, y: 400, radius: 24, angleDeg: -38, speed: 600 },
      { x: 2965, y: 320, radius: 24, angleDeg: -38, speed: 600 }
    ],
    gravityWells: [
      { x: 515, y: 530, radius: 120, strength: 380, polarity: 'repel' },
      { x: 1075, y: 450, radius: 120, strength: 380, polarity: 'repel' },
      { x: 2000, y: 380, radius: 120, strength: 360, polarity: 'attract' },
      { x: 2560, y: 430, radius: 120, strength: 380, polarity: 'repel' }
    ],
    wormholes: [
      {
        id: 'wh-104',
        inX: 1435,
        inY: 500,
        inNormalAngleDeg: 180,
        outX: 1525,
        outY: 495,
        outNormalAngleDeg: -14,
        color: '#38bdf8'
      }
    ],
    spikes: [floor(3580, 880)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Ride the orbital bumpers in 6 jumps or fewer',
      labelFr: 'Enchaîne les orbites en 6 sauts ou moins'
    },
    parTimeMs: 10800,
    parJumps: 5
  }),

  105: build(105, {
    width: 620,
    height: 1180,
    roomCameraMode: 'tower',
    screenWrap: 'horizontal',
    archetype: 'dubnium_buoyancy_shaft',
    discoveryBox: {
      enabled: true,
      mechanic: 'Buoyancy Slingshot Tower',
      hintSteps: [
        'Dive through the cracked ice into the heavy-water tanks — wrap edges freely!',
        'Dolphin-leap 215 px high out of each tank straight into the suspended wormhole cannons!'
      ]
    },
    explanations: [
      'Ten — Both wormhole inlets sit >205 px above the pools — unreachable by normal jumping.',
      'Dive beneath each bulkhead, shatter the cracked ice, and ride the thermal Gas climb!'
    ],
    player: { position: { x: 75, y: 988 } },
    door: { x: 110, y: 230 },
    checkpoints: [{ x: 110, y: 713 }],
    platforms: [
      // Tier 1: Dry entry -> Heavy-water Pool 1 + cracked dive lid + submerged bulkhead -> wh-105a
      p(20, 1020, 140, { height: 110 }),
      p(160, 998, 120, { height: 20, cracked: true, crackedMinVy: 480 }),
      p(160, 1020, 420, { height: 120, matterState: 'liquid' }),
      p(320, 984, 52, { height: 22 }),
      // Tier 2: Mid landing -> Gas thermal pocket -> Dry lip -> Pool 2 + bulkhead -> Dolphin leap into wh-105b
      p(40, 745, 175, { height: 24 }),
      p(265, 650, 130, { height: 22, matterState: 'gas' }),
      p(40, 560, 140, { height: 110 }),
      p(180, 560, 390, { height: 110, matterState: 'liquid' }),
      p(340, 524, 52, { height: 22 }),
      // Summit terrace
      p(40, 260, 260, { height: 26 })
    ],
    wormholes: [
      {
        id: 'wh-105a',
        inX: 520,
        inY: 800,
        inNormalAngleDeg: 90,
        outX: 165,
        outY: 710,
        outNormalAngleDeg: 0,
        color: '#2dd4bf'
      },
      {
        id: 'wh-105b',
        inX: 505,
        inY: 345,
        inNormalAngleDeg: 90,
        outX: 250,
        outY: 225,
        outNormalAngleDeg: 180,
        color: '#38bdf8'
      }
    ],
    spikes: [floor(620, 1180)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Ascend the Dubnium tanks in 6 jumps or fewer',
      labelFr: 'Gravissez les bassins en 6 sauts ou moins'
    },
    parTimeMs: 11500,
    parJumps: 5
  }),

  106: build(106, {
    width: 3400,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'seaborgium_relativistic_lift',
    explanations: [
      'Ketsu — 230 ms fragile decks, vertical quantum elevators, plasma launch, tunnel wall & warps!',
      'Grab the Tunnel orb at the final deck to phase cleanly through the portal barrier.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 3220, y: 450 },
    checkpoints: [{ x: 1715, y: 488 }],
    platforms: [
      // Act 1: 230ms bridge -> elevator 1 -> Plasma launch -> wormhole 1
      p(40, 640, 260, { height: 26 }),
      p(440, 595, 245, { decayMs: 230 }),
      p(825, 575, 165, { movesTo: { y: 465, time: 1600 } }),
      p(1125, 510, 180, { matterState: 'plasma' }),
      // Checkpoint terrace + Act 2: dilated 230ms bridge -> elevator 2 -> wh-106b -> Tunnel wall -> portal
      p(1640, 520, 260, { height: 24 }),
      p(2040, 520, 245, { decayMs: 230 }),
      p(2425, 540, 165, { movesTo: { y: 440, time: 1650 } }),
      p(3060, 480, 280, { height: 26 }),
      p(3130, 0, 24, { height: 480 })
    ],
    wormholes: [
      {
        id: 'wh-106a',
        inX: 1365,
        inY: 465,
        inNormalAngleDeg: 180,
        outX: 1555,
        outY: 475,
        outNormalAngleDeg: -16,
        color: '#f59e0b'
      },
      {
        id: 'wh-106b',
        inX: 2665,
        inY: 455,
        inNormalAngleDeg: 180,
        outX: 2955,
        outY: 435,
        outNormalAngleDeg: -16,
        color: '#38bdf8'
      }
    ],
    spikes: [floor(3400, 880)],
    particles: [
      { x: 250, y: 606, type: 'timeDilation' },
      { x: 1845, y: 486, type: 'timeDilation' },
      { x: 3090, y: 444, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Cross all 230 ms decks in HYPER coherence',
      labelFr: 'Franchis tous les ponts de 230 ms en HYPER'
    },
    parTimeMs: 11600,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 26 — Forces Fondamentales (Z = 107..110)
  // ---------------------------------------------------------------------------
  107: build(107, {
    width: 3300,
    height: 880,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1750, startAfterMs: 700 },
    archetype: 'bohrium_polarity_flip',
    discoveryBox: {
      enabled: true,
      mechanic: 'Inverted Gravity Gauntlet',
      hintSteps: [
        'Three anti-gravity corridors flip you onto the ceiling mid-sprint!',
        'Outpace your antimatter clone across all three polarity inversions!'
      ]
    },
    explanations: [
      'Ki — Three ceiling gravity inversions test your reflex switching while your clone hunts you!',
      'Drop smoothly back down at each zone exit before the Cryo floors and final deck.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 3130, y: 500 },
    checkpoints: [{ x: 1690, y: 538 }],
    localGravityZones: [
      { x: 360, y: 190, width: 420, height: 470, gravitySign: -1, gravityScale: 1 },
      { x: 1080, y: 190, width: 420, height: 470, gravitySign: -1, gravityScale: 1 },
      { x: 2040, y: 190, width: 470, height: 470, gravitySign: -1, gravityScale: 1 }
    ],
    platforms: [
      // Act 1: Zone 1 + Zone 2 ceiling rides -> Checkpoint
      p(40, 640, 270, { height: 26 }),
      p(335, 190, 470, { height: 24, matterState: 'cryo' }),
      p(835, 580, 210, { height: 24 }),
      p(1055, 190, 470, { height: 24, matterState: 'cryo' }),
      // Mid checkpoint -> Decay sprint -> Zone 3 ceiling ride -> Portal
      p(1590, 570, 230, { height: 24 }),
      p(1870, 560, 145, { decayMs: 620 }),
      p(2015, 190, 520, { height: 24, matterState: 'cryo' }),
      p(2600, 550, 185, { matterState: 'cryo' }),
      p(2915, 530, 320, { height: 26 })
    ],
    spikes: [floor(3300, 880)],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Clear all 3 polarity inversions in HYPER',
      labelFr: 'Survole les 3 inversions en cohérence HYPER'
    },
    parTimeMs: 11200,
    parJumps: 8
  }),

  108: build(108, {
    width: 3450,
    height: 1160,
    roomCameraMode: 'follow',
    collapse: { delayMs: 3600, speedY: 13 },
    archetype: 'hassium_event_horizon',
    explanations: [
      'Shō — Crush jaws close around twin 485 px quantum-condensed abysses and 240 ms decks!',
      'Catch the thermal Gas updrafts inside each abyss or ignite Condense right off each ledge.'
    ],
    player: { position: { x: 105, y: 688 } },
    door: { x: 3270, y: 620 },
    checkpoints: [{ x: 1680, y: 638 }],
    platforms: [
      p(40, 720, 340, { height: 26 }),
      // Gas updraft column inside abyss #1
      p(560, 560, 120, { height: 260, matterState: 'gas' }),
      // Condense bridge #1 across 485px gap (380 -> 865)
      p(865, 670, 220, { height: 24, matterState: 'cryo' }),
      p(1225, 660, 245, { decayMs: 240 }),
      // Checkpoint terrace + Gas updraft column #2 + second 485px Condense chasm (1880 -> 2365)
      p(1600, 670, 280, { height: 24 }),
      p(2060, 540, 120, { height: 260, matterState: 'gas' }),
      p(2365, 650, 220, { height: 24, matterState: 'cryo' }),
      p(2725, 650, 245, { decayMs: 240 }),
      p(3110, 650, 280, { height: 26 })
    ],
    spikes: [floor(3450, 1160)],
    particles: [
      { x: 315, y: 686, type: 'condense' },
      { x: 975, y: 636, type: 'timeDilation' },
      { x: 1810, y: 636, type: 'condense' },
      { x: 2475, y: 616, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Bridge both event horizons before collapse in HYPER',
      labelFr: 'Franchis les deux gouffres avant l’effondrement'
    },
    parTimeMs: 11400,
    parJumps: 6
  }),

  109: build(109, {
    width: 3600,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'meitnerium_tunnel_breach',
    discoveryBox: {
      enabled: true,
      mechanic: 'Triple Quantum Tunneling',
      hintSteps: [
        'Three solid monolith barriers seal every lane — impossible to jump over!',
        'Grab each Tunnel orb on the approach deck and dash straight through the stone!'
      ]
    },
    explanations: [
      'Ten — Smash through three full-height monolith barriers with phased Tunnel orbs,',
      'riding bumpers, a gravity well curve, a cracked deck, and a wormhole to the core!'
    ],
    player: { position: { x: 105, y: 588 } },
    door: { x: 3440, y: 470 },
    checkpoints: [{ x: 1715, y: 468 }],
    platforms: [
      // Wall 1 (460..508 full height) + post-wall landing (508..718)
      p(40, 620, 420, { height: 24, matterState: 'cryo' }),
      p(460, 0, 48, { height: 644 }),
      p(508, 620, 210, { height: 24 }),
      // Bumper 1 -> Cryo deck -> Wall 2 (1280..1328) -> post-wall (1328..1548)
      p(1000, 550, 280, { height: 24, matterState: 'cryo' }),
      p(1280, 0, 48, { height: 574 }),
      p(1328, 550, 220, { height: 24 }),
      // Checkpoint -> wh-109 -> Cracked deck -> Bumper 2 -> Wall 3 (3060..3108) -> Final deck
      p(1660, 500, 250, { height: 24 }),
      p(2145, 530, 190, { height: 22, cracked: true, crackedMinVy: 480 }),
      p(2740, 500, 320, { height: 24, matterState: 'cryo' }),
      p(3060, 0, 48, { height: 524 }),
      p(3108, 500, 420, { height: 26 })
    ],
    directionalBumpers: [
      { x: 795, y: 560, radius: 24, angleDeg: -34, speed: 580 },
      { x: 2410, y: 470, radius: 24, angleDeg: -36, speed: 580 }
    ],
    gravityWells: [{ x: 2580, y: 420, radius: 130, strength: 380, polarity: 'attract' }],
    wormholes: [
      {
        id: 'wh-109',
        inX: 1965,
        inY: 460,
        inNormalAngleDeg: 180,
        outX: 2075,
        outY: 485,
        outNormalAngleDeg: -16,
        color: '#94a3b8'
      }
    ],
    spikes: [floor(3600, 880)],
    particles: [
      { x: 355, y: 586, type: 'tunnel' },
      { x: 1185, y: 516, type: 'tunnel' },
      { x: 2985, y: 466, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Breach all three monoliths in HYPER coherence',
      labelFr: 'Traverse les trois murs en cohérence HYPER'
    },
    parTimeMs: 11600,
    parJumps: 6
  }),

  110: build(110, {
    width: 2400,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'darmstadtium_reveal_tether',
    discoveryBox: {
      enabled: true,
      mechanic: 'Entangled Reveal & Tether',
      hintSteps: [
        'Start zoomed on Alpha — crossing the reveal threshold pulls the camera out to show your Beta twin!',
        'Both heroes mirror left/right movement across the central axis to enter both portals simultaneously!'
      ]
    },
    explanations: [
      'Ketsu — Mirrored X entanglement with dramatic mid-course zoom reveal and quantum tether!',
      'Guide Alpha rightward toward the center while Beta converges from the opposite wing.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 1080, y: 460 },
    checkpoints: [{ x: 760, y: 483 }],
    entanglement: {
      mode: 'mirror_x',
      portalMode: 'dual',
      revealAtX: 520,
      tetherPhysical: true,
      tetherMaxLength: 560,
      betaSpawn: { x: 2295, y: 608 },
      betaDoor: { x: 1320, y: 460 }
    },
    tetherPylons: [
      { x: 640, y: 440, radius: 18, maxLength: 560 },
      { x: 1200, y: 440, radius: 18, maxLength: 560 },
      { x: 1760, y: 440, radius: 18, maxLength: 560 }
    ],
    platforms: mirrorX(2400, [
      p(40, 640, 240, { height: 26 }),
      p(405, 575, 175, { matterState: 'cryo' }),
      p(705, 515, 175, { decayMs: 650 }),
      p(990, 490, 175, { height: 26 })
    ]),
    spikes: [floor(2400, 860)],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Converge both portals in 5 jumps or fewer',
      labelFr: 'Converge vers les portails en 5 sauts ou moins'
    },
    parTimeMs: 7400,
    parJumps: 4
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 27 — Symétrie Totale (Z = 111..114)
  // ---------------------------------------------------------------------------
  111: build(111, {
    width: 2600,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'roentgenium_mirror_rhythm',
    explanations: [
      'Ki — Symmetrical BPM laser ballet: every beat cuts identically through Alpha’s and Beta’s lanes!',
      'Lock into the musical pulse so both twins clear three mirrored laser gates together.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 1150, y: 450 },
    checkpoints: [{ x: 745, y: 473 }],
    entanglement: {
      mode: 'mirror_x',
      portalMode: 'dual',
      betaSpawn: { x: 2495, y: 608 },
      betaDoor: { x: 1450, y: 450 }
    },
    platforms: mirrorX(2600, [
      p(40, 640, 230, { height: 26 }),
      p(395, 570, 185),
      p(710, 505, 195, { matterState: 'cryo' }),
      p(1030, 480, 210, { height: 26 })
    ]),
    rhythmLasers: [
      { id: 'rg_1a', x: 480, y: 390, width: 14, height: 180, periodBeats: 4, activeBeats: [0] },
      { id: 'rg_1b', x: 2106, y: 390, width: 14, height: 180, periodBeats: 4, activeBeats: [0] },
      { id: 'rg_2a', x: 800, y: 325, width: 14, height: 180, periodBeats: 4, activeBeats: [2] },
      { id: 'rg_2b', x: 1786, y: 325, width: 14, height: 180, periodBeats: 4, activeBeats: [2] },
      { id: 'rg_3a', x: 1085, y: 300, width: 14, height: 180, periodBeats: 4, activeBeats: [0] },
      { id: 'rg_3b', x: 1501, y: 300, width: 14, height: 180, periodBeats: 4, activeBeats: [0] }
    ],
    spikes: [floor(2600, 860)],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Sync all 6 lasers in HYPER coherence',
      labelFr: 'Synchronise les 6 lasers en HYPER'
    },
    parTimeMs: 7800,
    parJumps: 5
  }),

  112: build(112, {
    width: 2800,
    height: 1120,
    roomCameraMode: 'follow',
    archetype: 'copernicium_central_parity',
    discoveryBox: {
      enabled: true,
      mechanic: 'Central Parity (mirror_and_gravity)',
      hintSteps: [
        'Beta is inverted BOTH horizontally and vertically across the center of the arena!',
        'Jumping UP on the floor sends Beta diving DOWN from the ceiling in mirrored symmetry!'
      ]
    },
    explanations: [
      'Shō — True PT-symmetry with living-floor collision: Alpha climbs right while Beta crosses left!',
      'Every platform, jump arc, and portal is a 180° central point reflection across Copernicium.'
    ],
    player: { position: { x: 105, y: 848 } },
    door: { x: 2620, y: 740 },
    checkpoints: [{ x: 1495, y: 748 }],
    entanglement: {
      mode: 'mirror_and_gravity',
      portalMode: 'dual',
      allowHeroCollision: true,
      betaSpawn: { x: 2695, y: 272 },
      betaDoor: { x: 180, y: 380 }
    },
    platforms: mirrorCentral(2800, 1120, [
      p(40, 880, 260, { height: 26 }),
      p(435, 830, 175, { matterState: 'cryo' }),
      p(745, 780, 175, { decayMs: 650 }),
      p(1055, 830, 190, { matterState: 'cryo' }),
      p(1385, 780, 220, { height: 24 }),
      p(1745, 840, 175, { decayMs: 620 }),
      p(2055, 790, 175, { matterState: 'cryo' }),
      p(2365, 770, 360, { height: 26 })
    ]),
    spikes: [floor(2800, 1120), { x: 0, y: 0, width: 2800, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 9,
      labelEn: 'Master central parity in 9 jumps or fewer',
      labelFr: 'Maîtrise la parité centrale en 9 sauts ou moins'
    },
    parTimeMs: 9600,
    parJumps: 7
  }),

  113: build(113, {
    width: 2950,
    height: 1120,
    roomCameraMode: 'follow',
    archetype: 'nihonium_dual_phase',
    explanations: [
      'Ten — Central parity meets phase shifts, a physical tether, and twin 1-beat laser pulses!',
      'One phase tap switches Alpha’s and Beta’s bridges at the exact same beat.'
    ],
    player: { position: { x: 105, y: 848 } },
    door: { x: 2770, y: 740 },
    checkpoints: [{ x: 1550, y: 743 }],
    entanglement: {
      mode: 'mirror_and_gravity',
      portalMode: 'dual',
      tetherPhysical: true,
      tetherMaxLength: 560,
      betaSpawn: { x: 2845, y: 272 },
      betaDoor: { x: 180, y: 380 }
    },
    tetherPylons: [
      { x: 1180, y: 560, radius: 18, maxLength: 560 },
      { x: 1770, y: 560, radius: 18, maxLength: 560 }
    ],
    platforms: mirrorCentral(2950, 1120, [
      p(40, 880, 260, { height: 26, phase: 'cyan' }),
      p(435, 825, 190, { phase: 'magenta' }),
      p(760, 775, 190, { phase: 'cyan', matterState: 'cryo' }),
      p(1090, 825, 210, { phase: 'magenta' }),
      p(1440, 775, 220, { height: 24 }),
      p(1800, 830, 190, { phase: 'cyan', decayMs: 620 }),
      p(2130, 780, 190, { phase: 'magenta', matterState: 'cryo' }),
      p(2460, 770, 410, { height: 26, phase: 'cyan' })
    ]),
    rhythmLasers: [
      { id: 'nh_1a', x: 845, y: 605, width: 14, height: 170, periodBeats: 4, activeBeats: [0] },
      { id: 'nh_1b', x: 2091, y: 345, width: 14, height: 170, periodBeats: 4, activeBeats: [0] },
      { id: 'nh_2a', x: 2215, y: 610, width: 14, height: 170, periodBeats: 4, activeBeats: [2] },
      { id: 'nh_2b', x: 721, y: 340, width: 14, height: 170, periodBeats: 4, activeBeats: [2] }
    ],
    spikes: [floor(2950, 1120), { x: 0, y: 0, width: 2950, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Phase-weave both inverted twins in HYPER',
      labelFr: 'Traverse les deux phases inversées en HYPER'
    },
    parTimeMs: 10200,
    parJumps: 7
  }),

  114: build(114, {
    width: 3050,
    height: 1120,
    roomCameraMode: 'follow',
    archetype: 'flerovium_dual_dilation',
    explanations: [
      'Ketsu — Central parity, zoom reveal, 420 ms crumbling decks, and mirrored Time Dilation orbs!',
      'Both Alpha and Beta must collect their own mirrored Time Dilation orb to survive the sprint.'
    ],
    player: { position: { x: 105, y: 848 } },
    door: { x: 2870, y: 740 },
    checkpoints: [{ x: 1320, y: 738 }],
    entanglement: {
      mode: 'mirror_and_gravity',
      portalMode: 'dual',
      revealAtX: 560,
      betaSpawn: { x: 2945, y: 272 },
      betaDoor: { x: 180, y: 380 }
    },
    platforms: mirrorCentral(3050, 1120, [
      p(40, 880, 260, { height: 26 }),
      p(440, 830, 245, { decayMs: 420 }),
      p(825, 790, 245, { decayMs: 420 }),
      p(1210, 770, 240, { height: 24, matterState: 'cryo' }),
      p(1590, 820, 245, { decayMs: 420 }),
      p(1975, 780, 245, { decayMs: 420 }),
      p(2360, 770, 610, { height: 26 })
    ]),
    spikes: [floor(3050, 1120), { x: 0, y: 0, width: 3050, height: 16 }],
    particles: [
      { x: 250, y: 846, type: 'timeDilation' },
      { x: 2800, y: 274, type: 'timeDilation' },
      { x: 1380, y: 736, type: 'timeDilation' },
      { x: 1670, y: 384, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Cross all 420 ms parity bridges in HYPER',
      labelFr: 'Survole les ponts 420 ms en parité HYPER'
    },
    parTimeMs: 10600,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 28 — L’Apothéose Quantique (Z = 115..118)
  // ---------------------------------------------------------------------------
  115: build(115, {
    width: 3350,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'moscovium_triple_eye',
    explanations: [
      'Ki — Three Observer searchlights sweep superposed bridges, inverted gravity, and a Plasma pad!',
      'Press [⚡] before diving into each dual wormhole cannon so the bridges lock solid beneath you.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 3180, y: 490 },
    checkpoints: [{ x: 1715, y: 488 }],
    localGravityZones: [
      { x: 2640, y: 210, width: 190, height: 230, gravitySign: -1, gravityScale: 0.85 }
    ],
    observerBeams: [
      { x: 640, y: 290, sweepAngleDeg: 150, speedDegPerSec: 46, range: 500 },
      { x: 1640, y: 270, sweepAngleDeg: 150, speedDegPerSec: -44, range: 500 },
      { x: 2660, y: 280, sweepAngleDeg: 150, speedDegPerSec: 46, range: 500 }
    ],
    platforms: [
      p(40, 640, 240, { height: 26 }),
      {
        x: 410,
        y: 585,
        width: 175,
        height: 22,
        superposition: { altX: 410, altY: 465, periodMs: 2800, lockDurationMs: 3400 }
      },
      {
        x: 715,
        y: 530,
        width: 175,
        height: 22,
        matterState: 'plasma',
        superposition: { altX: 715, altY: 415, periodMs: 2600, lockDurationMs: 3400 }
      },
      // Wormhole 1 -> Checkpoint
      p(1600, 520, 260, { height: 24 }),
      {
        x: 1990,
        y: 520,
        width: 175,
        height: 22,
        superposition: { altX: 1990, altY: 405, periodMs: 2600, lockDurationMs: 3400 }
      },
      // Wormhole 2 -> Cryo -> Portal
      p(2640, 540, 185, { matterState: 'cryo' }),
      p(2955, 520, 330, { height: 26 }),
      // Ceiling catch over inverted gravity zone
      p(2620, 200, 230, { height: 22 })
    ],
    wormholes: [
      {
        id: 'wh-115a',
        inX: 955,
        inY: 495,
        inNormalAngleDeg: 180,
        outX: 1495,
        outY: 475,
        outNormalAngleDeg: -16,
        color: '#38bdf8'
      },
      {
        id: 'wh-115b',
        inX: 2230,
        inY: 485,
        inNormalAngleDeg: 180,
        outX: 2535,
        outY: 495,
        outNormalAngleDeg: -18,
        color: '#a855f7'
      }
    ],
    spikes: [
      {
        x: 1795,
        y: 502,
        width: 40,
        height: 18,
        superposition: { altX: 1795, altY: 375, periodMs: 2400, lockDurationMs: 3000 }
      },
      {
        x: 3235,
        y: 502,
        width: 32,
        height: 18,
        superposition: { altX: 3235, altY: 375, periodMs: 2400, lockDurationMs: 3000 }
      },
      floor(3350, 880)
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_observations',
      target: 3,
      labelEn: 'Outwit the Triple Eye in 3 observations or fewer',
      labelFr: 'Déjoue le Triple Œil en 3 observations ou moins'
    },
    parTimeMs: 11200,
    parJumps: 7
  }),

  116: build(116, {
    width: 3450,
    height: 1080,
    roomCameraMode: 'follow',
    allowCloneFusion: true,
    collapse: { delayMs: 3800, speedY: 12 },
    cosmicClone: { delayMs: 1850, startAfterMs: 750 },
    archetype: 'livermorium_pauli_crush',
    explanations: [
      'Shō — Fuse or blast off a Pauli chasm while jaws close and your dark clone pursues!',
      'Catch the wormhole into the dilated 240 ms final sprint before the Livermorium vise seals.'
    ],
    player: { position: { x: 95, y: 588 } },
    door: { x: 3270, y: 510 },
    checkpoints: [{ x: 1735, y: 508 }],
    platforms: [
      // Pauli launch (40..430) -> 420px chasm -> Cryo catch -> 120px hop -> wh-116 -> Checkpoint -> 240ms sprint
      p(40, 620, 390, { height: 26 }),
      p(850, 540, 220, { height: 24, matterState: 'cryo' }),
      p(1190, 540, 220, { height: 24, matterState: 'cryo' }),
      p(1670, 540, 280, { height: 24 }),
      p(2075, 540, 245, { decayMs: 240 }),
      p(2445, 540, 245, { decayMs: 240 }),
      p(2815, 540, 555, { height: 26 }),
      p(3115, 620, 120, { height: 22, cracked: true, crackedMinVy: 480 })
    ],
    wormholes: [
      {
        id: 'wh-116',
        inX: 1460,
        inY: 500,
        inNormalAngleDeg: 180,
        outX: 1580,
        outY: 485,
        outNormalAngleDeg: -16,
        color: '#f43f5e'
      }
    ],
    rhythmLasers: [
      { id: 'lv_1', x: 3000, y: 370, width: 14, height: 170, periodBeats: 4, activeBeats: [0, 1] }
    ],
    spikes: [floor(3450, 1080)],
    particles: [
      { x: 180, y: 584, type: 'duplicate' },
      { x: 330, y: 584, type: 'pauli' },
      { x: 1810, y: 506, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Escape the Livermorium vise in HYPER coherence',
      labelFr: 'Échappe à l’étau du Livermorium en HYPER'
    },
    parTimeMs: 11200,
    parJumps: 6
  }),

  117: build(117, {
    width: 3550,
    height: 900,
    roomCameraMode: 'follow',
    phaseTrigger: 'dive',
    archetype: 'tennessine_three_act_trial',
    explanations: [
      'Ten — Three-act penultimate boss: Act 1 Dive-Phase + liquid plunge; Act 2 Gravity bumpers + warp;',
      'Act 3 Dilated 240 ms bridge + 485 px Condense chasm straight into the Oganesson threshold!'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 3390, y: 470 },
    checkpoints: [
      { x: 960, y: 528 },
      { x: 2070, y: 498 }
    ],
    platforms: [
      // ACT 1 — Dive-Phase climb + BPM lasers -> CP1 (890..1110)
      p(40, 660, 230, { height: 26, phase: 'cyan' }),
      p(400, 595, 195, { phase: 'magenta' }),
      p(635, 560, 165, { phase: 'cyan', matterState: 'cryo' }),
      // Sunken liquid basin whose dive-plunge synergizes with phaseTrigger: 'dive'
      p(810, 650, 180, { height: 90, matterState: 'liquid' }),
      p(890, 560, 220, { height: 24 }),
      // ACT 2 — Gravity wells + Bumpers + wh-117 -> CP2 (1990..2260)
      p(1445, 530, 185, { height: 22, matterState: 'cryo' }),
      p(1990, 530, 270, { height: 24 }),
      // ACT 3 — Dilated 240ms sprint + 485px Condense chasm (2645 -> 3130) -> Final deck
      p(2400, 530, 245, { decayMs: 240 }),
      p(3130, 500, 350, { height: 26, matterState: 'cryo' })
    ],
    rhythmLasers: [
      { id: 'ts_1', x: 500, y: 415, width: 14, height: 180, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'ts_2', x: 720, y: 380, width: 14, height: 180, periodBeats: 4, activeBeats: [2, 3] }
    ],
    gravityWells: [
      { x: 1320, y: 425, radius: 135, strength: 640, polarity: 'attract' },
      { x: 1825, y: 585, radius: 130, strength: 620, polarity: 'repel' }
    ],
    directionalBumpers: [
      { x: 1185, y: 500, radius: 24, angleDeg: -32, speed: 570 },
      { x: 1705, y: 470, radius: 24, angleDeg: -30, speed: 560 }
    ],
    wormholes: [
      {
        id: 'wh-117',
        inX: 1875,
        inY: 445,
        inNormalAngleDeg: 180,
        outX: 1995,
        outY: 485,
        outNormalAngleDeg: -16,
        color: '#a855f7'
      }
    ],
    spikes: [floor(3550, 900)],
    particles: [
      { x: 2150, y: 496, type: 'timeDilation' },
      { x: 2565, y: 496, type: 'condense' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Survive all three Tennessine acts in HYPER',
      labelFr: 'Survis aux trois actes du Tennesse en HYPER'
    },
    parTimeMs: 12200,
    parJumps: 8
  }),

  118: anchor(118, {
    platforms: [
      // ACT 1 — Phase Superposition Climb + 3 BPM Rhythm Lasers + Gas updraft
      { x: 40, y: 680, width: 215, height: 26 },
      { x: 380, y: 605, width: 175, height: 22, phase: 'magenta' },
      { x: 585, y: 420, width: 85, height: 200, matterState: 'gas' },
      { x: 690, y: 530, width: 175, height: 22, phase: 'cyan' },
      // Checkpoint 1 terrace
      { x: 1005, y: 500, width: 245, height: 24 },
      // ACT 2 — Gravity Well Slingshot + Plasma trampoline + Bumper + Wormhole Cannon
      { x: 1415, y: 575, width: 175, height: 22, matterState: 'plasma' },
      { x: 1775, y: 485, width: 185, height: 22 },
      // Checkpoint 2 + ACT 3 — Cryo Speed + Full-Height Tunnel Breach
      { x: 2120, y: 550, width: 450, height: 24, matterState: 'cryo' },
      { x: 2410, y: 0, width: 20, height: 550 },
      // Final Apotheosis Decay + Plasma launch into Portal!
      { x: 2705, y: 530, width: 155, height: 22, decayMs: 560 },
      { x: 3085, y: 470, width: 255, height: 26 },
      // Neon framing backstop wall
      { x: 3356, y: 200, width: 24, height: 280, kind: 'wall' }
    ],
    discoveryBox: {
      enabled: true,
      mechanic: 'Quantum Apotheosis',
      hintSteps: [
        'Act 1: Phase ledges, Gas updraft & BPM Lasers — Act 2: Gravity Wells, Plasma & Wormhole warp',
        'Act 3: Cryo Speed + Tunnel breach, Decay sprint & Chrono-Echo into Oganesson!'
      ]
    },
    explanations: [
      'Ketsu — Grand Finale: all quantum mechanics unite across Oganesson (Act 1–3)!',
      'Thread Phase, Gas, Plasma, Gravity Wells, Wormhole, Tunnel & Decay to ignite the Constellation!'
    ]
  })
};
