import type { LevelData } from '../../types';
import { PERIODS_5_TO_7_SIGNATURE_LEVELS } from '../signatureLevels/periods5to7';
import { getElementSpectroscopy } from '../spectroscopy';
import type { KishotenketsuArc } from './periods1to3';

type HandcraftedLevelInput = Omit<
  LevelData,
  'id' | 'symbol' | 'atom' | 'period' | 'hue' | 'antiHue'
>;

export const PERIOD_5_KISHOTENKETSU_ARCS: readonly KishotenketsuArc[] = [
  {
    id: 'quatuor-9',
    periodLabel: 'Période 5 · Quatuor 9 (Rb – Zr)',
    titleEn: 'Twin Worlds & The Living Floor',
    titleFr: 'Mondes Jumeaux & Plancher Vivant',
    beats: [
      { z: 37, role: 'ki', titleEn: 'The Twin Stroll', titleFr: 'La Promenade des Jumeaux' },
      { z: 38, role: 'sho', titleEn: 'Cryo Waves Below & Above', titleFr: 'Vagues Cryo Jumelles' },
      { z: 39, role: 'ten', titleEn: 'One Jump, Two Threats', titleFr: 'Un Saut, Deux Menaces' },
      { z: 40, role: 'ketsu', titleEn: 'The Living Floor', titleFr: 'Le Plancher Vivant' }
    ]
  },
  {
    id: 'quatuor-10',
    periodLabel: 'Période 5 · Quatuor 10 (Nb – Ru)',
    titleEn: 'Phase Alchemy',
    titleFr: 'Alchimie de Phase',
    beats: [
      { z: 41, role: 'ki', titleEn: 'Phase Hop Stairs', titleFr: 'L’Escalier de Phase' },
      { z: 42, role: 'sho', titleEn: 'The Phase Remote', titleFr: 'La Télécommande de Phase' },
      { z: 43, role: 'ten', titleEn: 'Hop in Place', titleFr: 'Sauter sur Place' },
      { z: 44, role: 'ketsu', titleEn: 'Ruthenium Gauntlet', titleFr: 'Le Défi du Ruthénium' }
    ]
  },
  {
    id: 'quatuor-11',
    periodLabel: 'Période 5 · Quatuor 11 (Rh – Cd)',
    titleEn: 'The Antimatter Pursuit',
    titleFr: 'La Poursuite d’Antimatière',
    beats: [
      { z: 45, role: 'ki', titleEn: 'Never Stop Moving', titleFr: 'Ne Jamais S’Arrêter' },
      { z: 46, role: 'sho', titleEn: 'The Climbing Chase', titleFr: 'La Poursuite Ascendante' },
      { z: 47, role: 'ten', titleEn: 'Silver Speed Chase', titleFr: 'Course Argentée' },
      { z: 48, role: 'ketsu', titleEn: 'Cadmium Coaster', titleFr: 'Montagnes Russes au Cadmium' }
    ]
  },
  {
    id: 'quatuor-12',
    periodLabel: 'Période 5 · Quatuor 12 (In – Te)',
    titleEn: 'Waves & Ricochets',
    titleFr: 'Ondes & Ricochets',
    beats: [
      { z: 49, role: 'ki', titleEn: 'The First Wave Bridge', titleFr: 'Le Premier Pont d’Onde' },
      { z: 50, role: 'sho', titleEn: 'Tin Wave Chasms', titleFr: 'Les Gouffres d’Étain' },
      { z: 51, role: 'ten', titleEn: 'Antimony Ricochet', titleFr: 'Ricochets d’Antimoine' },
      { z: 52, role: 'ketsu', titleEn: 'Tellurium Skyway', titleFr: 'Voie Céleste du Tellure' }
    ]
  },
  {
    id: 'finale-p5',
    periodLabel: 'Période 5 · Finale (I – Xe)',
    titleEn: 'Iodine Chase & Xenon Symphony',
    titleFr: 'Chasse d’Iode & Symphonie du Xénon',
    beats: [
      { z: 53, role: 'ki', titleEn: 'The Last Chase', titleFr: 'La Dernière Poursuite' },
      { z: 54, role: 'ketsu', titleEn: 'Xenon Symphony', titleFr: 'Symphonie du Xénon' }
    ]
  }
];

function buildPeriod5Level(z: number, spec: HandcraftedLevelInput): LevelData {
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

/**
 * 18 handcrafted campaign levels covering Period 5 (Z = 37..54, Rb to Xe):
 * entangled twin worlds (inverted-gravity Living Floor), phase alchemy,
 * the antimatter cosmic clone, de Broglie wave bridges, bumper ricochets
 * and the Xenon noble playground.
 */
export const PERIOD_5_HANDCRAFTED_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // QUATUOR 9 — Mondes Jumeaux & Plancher Vivant (Z = 37..40)
  // ---------------------------------------------------------------------------
  37: buildPeriod5Level(37, {
    width: 2500,
    height: 760,
    roomCameraMode: 'follow',
    archetype: 'twin_sprint',
    discoveryBox: {
      enabled: true,
      mechanic: 'Twin Worlds (Alpha ↔ Beta)',
      hintSteps: [
        'Beta lives upside-down on the ceiling and mirrors every move you make',
        'Narrow decks, long gaps: watch BOTH landings, the Alpha spike patch included'
      ]
    },
    explanations: [
      'Ki — A mirrored twin walks the ceiling: every jump you make, Beta makes too.',
      'Six 230px voids over narrow decks: land short of the spikes and keep your speed!'
    ],
    player: { position: { x: 105, y: 568 } },
    door: { x: 2350, y: 530 },
    entanglement: {
      mode: 'inverted_gravity',
      portalMode: 'dual',
      allowHeroCollision: true,
      betaSpawn: { x: 105, y: 192 },
      betaDoor: { x: 2350, y: 230 }
    },
    platforms: [
      { x: 40, y: 600, width: 200, height: 26 },
      { x: 470, y: 570, width: 130, height: 26 },
      { x: 830, y: 540, width: 120, height: 26, matterState: 'cryo' },
      { x: 1180, y: 590, width: 130, height: 26, decayMs: 1600 },
      { x: 1540, y: 550, width: 170, height: 26 },
      { x: 1850, y: 600, width: 120, height: 26, matterState: 'cryo' },
      { x: 2200, y: 560, width: 200, height: 26 },
      { x: 40, y: 134, width: 200, height: 26 },
      { x: 470, y: 164, width: 130, height: 26 },
      { x: 830, y: 194, width: 120, height: 26, matterState: 'cryo' },
      { x: 1180, y: 144, width: 130, height: 26, decayMs: 1600 },
      { x: 1540, y: 184, width: 170, height: 26 },
      { x: 1850, y: 134, width: 120, height: 26, matterState: 'cryo' },
      { x: 2200, y: 174, width: 200, height: 26 }
    ],
    spikes: [
      { x: 1590, y: 532, width: 36, height: 18 },
      { x: 0, y: 744, width: 2500, height: 16 },
      { x: 0, y: 0, width: 2500, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Reunite both twins in 8 jumps or fewer',
      labelFr: 'Réunis les deux jumeaux en 8 sauts ou moins'
    },
    parTimeMs: 9200,
    parJumps: 6
  }),

  38: buildPeriod5Level(38, {
    width: 2400,
    height: 760,
    roomCameraMode: 'follow',
    archetype: 'dual_lanes',
    discoveryBox: {
      enabled: true,
      mechanic: 'Mirrored Lanes (mirror_x)',
      hintSteps: [
        'Moving right pulls Beta LEFT along its own upper lane',
        'Two roads, one rhythm: both decks line up only in a short landing window'
      ]
    },
    explanations: [
      'Shō — Alpha runs the lower lane rightward while Beta runs the upper lane leftward.',
      'Each hop must land on BOTH decks: aim for the overlap, release early and brake in mid-air!'
    ],
    player: { position: { x: 105, y: 588 } },
    door: { x: 2150, y: 590 },
    entanglement: {
      mode: 'mirror_x',
      portalMode: 'dual',
      tetherPhysical: false,
      betaSpawn: { x: 2295, y: 268 },
      betaDoor: { x: 180, y: 270 }
    },
    platforms: [
      { x: 40, y: 620, width: 150, height: 26 },
      { x: 370, y: 590, width: 150, height: 26 },
      { x: 700, y: 620, width: 150, height: 26 },
      { x: 1030, y: 570, width: 150, height: 26 },
      { x: 1360, y: 620, width: 150, height: 26 },
      { x: 1690, y: 590, width: 150, height: 26 },
      { x: 2020, y: 620, width: 260, height: 26 },
      { x: 2140, y: 300, width: 220, height: 26 },
      { x: 1810, y: 330, width: 150, height: 26 },
      { x: 1480, y: 300, width: 150, height: 26 },
      { x: 1150, y: 350, width: 150, height: 26 },
      { x: 820, y: 300, width: 150, height: 26 },
      { x: 490, y: 330, width: 150, height: 26 },
      { x: 50, y: 300, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 744, width: 2400, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 9,
      labelEn: 'Land both lanes in 9 jumps or fewer',
      labelFr: 'Pose les deux voies en 9 sauts ou moins'
    },
    parTimeMs: 9800,
    parJumps: 7
  }),

  39: buildPeriod5Level(39, {
    width: 2300,
    height: 760,
    roomCameraMode: 'follow',
    archetype: 'pulse_corridor',
    discoveryBox: {
      enabled: true,
      mechanic: 'Twin Pulse Lasers',
      hintSteps: [
        'Floor lasers block Alpha, ceiling lasers block Beta — on opposite beats',
        'Both twins reach each x at the same time: find the shared window'
      ]
    },
    explanations: [
      'Ten — Lasers pulse to the beat: Alpha and Beta never have the same safe moment.',
      'Stop before a beam, count the beat, then dash through — the last pair sits only 60px apart!'
    ],
    player: { position: { x: 105, y: 568 } },
    door: { x: 2100, y: 570 },
    entanglement: {
      mode: 'inverted_gravity',
      portalMode: 'dual',
      allowHeroCollision: true,
      betaSpawn: { x: 105, y: 192 },
      betaDoor: { x: 2100, y: 190 }
    },
    platforms: [
      { x: 40, y: 600, width: 820, height: 26 },
      { x: 1010, y: 600, width: 700, height: 26 },
      { x: 1860, y: 600, width: 300, height: 26 },
      { x: 40, y: 134, width: 820, height: 26 },
      { x: 1010, y: 134, width: 700, height: 26 },
      { x: 1860, y: 134, width: 300, height: 26 }
    ],
    rhythmLasers: [
      { id: 'pc_a1', x: 400, y: 470, width: 14, height: 130, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'pc_b1', x: 620, y: 160, width: 14, height: 130, periodBeats: 4, activeBeats: [2, 3] },
      { id: 'pc_a2', x: 1250, y: 470, width: 14, height: 130, periodBeats: 4, activeBeats: [2, 3] },
      { id: 'pc_b2', x: 1470, y: 160, width: 14, height: 130, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'pc_a3', x: 1980, y: 470, width: 14, height: 130, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'pc_b3', x: 2040, y: 160, width: 14, height: 130, periodBeats: 4, activeBeats: [2, 3] }
    ],
    spikes: [
      { x: 0, y: 744, width: 2300, height: 16 },
      { x: 0, y: 0, width: 2300, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Slip through the pulse corridor in 4 jumps or fewer',
      labelFr: 'Glisse dans le couloir pulsé en 4 sauts ou moins'
    },
    parTimeMs: 11000,
    parJumps: 2
  }),

  40: anchor(40, {
    discoveryBox: {
      enabled: true,
      mechanic: 'Entangled Living Floor',
      hintSteps: [
        'Nine mirrored peaks and valleys: Alpha (+g) and Beta (-g) move as one',
        'Keep both twins synchronized across Cryo slides into the dual portals'
      ]
    },
    explanations: [
      'Ketsu — Everything you learned in Rubidium, Strontium and Yttrium, at full sprint.',
      'Nine mirrored peaks: land both twins on Cryo slides and glide into the dual portals.'
    ]
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 10 — Alchimie de Phase (Z = 41..44)
  // ---------------------------------------------------------------------------
  41: buildPeriod5Level(41, {
    width: 2500,
    height: 760,
    roomCameraMode: 'follow',
    archetype: 'phase_hop_stairs',
    discoveryBox: {
      enabled: true,
      mechanic: 'Phase Flip on Jump',
      hintSteps: [
        'Every jump flips the world between Cyan and Magenta',
        'Land on the ledge whose color matches the phase you jump into'
      ]
    },
    explanations: [
      'Ki — Each jump swaps Cyan ↔ Magenta: only ledges of the new color are solid.',
      'Eight hops over narrow 110px ledges: no pausing mid-air, the stairs rise and fall!'
    ],
    player: { position: { x: 105, y: 568 } },
    door: { x: 2350, y: 570 },
    platforms: [
      { x: 40, y: 600, width: 200, height: 26 },
      { x: 400, y: 560, width: 110, height: 22, phase: 'magenta' },
      { x: 660, y: 510, width: 110, height: 22, phase: 'cyan' },
      { x: 920, y: 560, width: 110, height: 22, phase: 'magenta' },
      { x: 1180, y: 610, width: 110, height: 22, phase: 'cyan' },
      { x: 1440, y: 560, width: 110, height: 22, phase: 'magenta' },
      { x: 1700, y: 500, width: 110, height: 22, phase: 'cyan' },
      { x: 1960, y: 550, width: 110, height: 22, phase: 'magenta' },
      { x: 2230, y: 600, width: 230, height: 26 }
    ],
    spikes: [{ x: 0, y: 744, width: 2500, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 9,
      labelEn: 'Hop the phase stairs in 9 jumps or fewer',
      labelFr: 'Gravis l’escalier de phase en 9 sauts ou moins'
    },
    parTimeMs: 9400,
    parJumps: 8
  }),

  42: anchor(42, {
    discoveryBox: {
      enabled: true,
      mechanic: 'Duplicate Clone & Phase Remote',
      hintSteps: [
        'Grab the Duplicate orb, climb the alternating Cyan ↔ Magenta peak',
        'Lock the pressure plate to unlock the Molybdenum gate'
      ]
    },
    explanations: [
      'Shō — Duplicate your particle, ride the phased ledges and lock the plate on the terrace.',
      'Blaze across the final phased spans straight through the unlocked gate.'
    ]
  }),

  43: buildPeriod5Level(43, {
    width: 2300,
    height: 720,
    roomCameraMode: 'follow',
    archetype: 'hop_in_place',
    discoveryBox: {
      enabled: true,
      mechanic: 'Hop in Place',
      hintSteps: [
        'The bridge ahead is missing — it is the other color!',
        'Hop on the grey platform to flip phase, then walk (never jump) across'
      ]
    },
    explanations: [
      'Ten — Flip the world while standing on grey ground, then walk the bridge.',
      'Grey islands crumble 1.7s after you land: hop at once and move on!'
    ],
    player: { position: { x: 105, y: 568 } },
    door: { x: 2090, y: 570 },
    platforms: [
      { x: 40, y: 600, width: 260, height: 26 },
      { x: 300, y: 600, width: 300, height: 22, phase: 'magenta' },
      { x: 600, y: 600, width: 150, height: 26, decayMs: 1700 },
      { x: 750, y: 600, width: 300, height: 22, phase: 'cyan' },
      { x: 1050, y: 600, width: 150, height: 26, decayMs: 1700 },
      { x: 1200, y: 600, width: 300, height: 22, phase: 'magenta' },
      { x: 1500, y: 600, width: 150, height: 26, decayMs: 1700 },
      { x: 1650, y: 600, width: 300, height: 22, phase: 'cyan' },
      { x: 1950, y: 600, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 704, width: 2300, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Flip phase on grey ground in 5 jumps or fewer',
      labelFr: 'Bascule la phase sur le sol gris en 5 sauts ou moins'
    },
    parTimeMs: 9000,
    parJumps: 4
  }),

  44: buildPeriod5Level(44, {
    width: 4100,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'ruthenium_gauntlet',
    discoveryBox: {
      enabled: true,
      mechanic: 'Phase + Speed Chasm',
      hintSteps: [
        'Hop the phase stairs, flip on grey ground, then grab the Speed orb',
        'Sprint across the 470px void — the landing color matches your last jump!'
      ]
    },
    explanations: [
      'Ketsu — Every phase trick of Niobium, Molybdenum and Technetium in one sprint.',
      'Take the Speed orb at the checkpoint and fly across the great void.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 3840, y: 530 },
    checkpoints: [
      { x: 1440, y: 488 },
      { x: 2640, y: 508 }
    ],
    platforms: [
      { x: 40, y: 640, width: 240, height: 26 },
      { x: 380, y: 600, width: 150, height: 22, phase: 'magenta' },
      { x: 630, y: 560, width: 150, height: 22, phase: 'cyan' },
      { x: 880, y: 520, width: 220, height: 26 },
      { x: 1100, y: 520, width: 300, height: 22, phase: 'cyan' },
      { x: 1400, y: 520, width: 160, height: 26 },
      { x: 2030, y: 480, width: 160, height: 26 },
      { x: 2300, y: 520, width: 150, height: 22, phase: 'cyan', decayMs: 650 },
      { x: 2560, y: 540, width: 160, height: 26 },
      { x: 3200, y: 500, width: 160, height: 26 },
      { x: 3470, y: 540, width: 150, height: 22, phase: 'cyan', decayMs: 650 },
      { x: 3730, y: 560, width: 220, height: 26 }
    ],
    spikes: [{ x: 0, y: 844, width: 4100, height: 16 }],
    particles: [
      { x: 1500, y: 488, type: 'speed' },
      { x: 2660, y: 508, type: 'speed' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Conquer the Ruthenium gauntlet in HYPER coherence',
      labelFr: 'Domine le défi du Ruthénium en cohérence HYPER'
    },
    parTimeMs: 15000,
    parJumps: 10
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 11 — La Poursuite d’Antimatière (Z = 45..48)
  // ---------------------------------------------------------------------------
  45: buildPeriod5Level(45, {
    width: 2700,
    height: 800,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 2200, startAfterMs: 1000 },
    archetype: 'antimatter_intro',
    discoveryBox: {
      enabled: true,
      mechanic: 'Antimatter Cosmic Clone',
      hintSteps: [
        'An antimatter clone replays your exact path, 3 seconds behind',
        'It is lethal on contact — never stop for long!'
      ]
    },
    explanations: [
      'Ki — Your antimatter twin starts chasing you shortly after you move.',
      'Keep a steady rhythm across the platforms and reach the portal before it catches up.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 2560, y: 500 },
    platforms: [
      { x: 40, y: 640, width: 240, height: 26 },
      { x: 430, y: 620, width: 150, height: 22 },
      { x: 760, y: 590, width: 140, height: 22, decayMs: 700 },
      { x: 1080, y: 560, width: 150, height: 22, matterState: 'cryo' },
      { x: 1400, y: 590, width: 140, height: 22, decayMs: 650 },
      { x: 1720, y: 560, width: 150, height: 22 },
      { x: 2040, y: 540, width: 140, height: 22, decayMs: 650 },
      { x: 2380, y: 530, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 784, width: 2700, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 10,
      labelEn: 'Outrun the antimatter clone in 10 jumps or fewer',
      labelFr: 'Sème ton clone d’antimatière en 10 sauts ou moins'
    },
    parTimeMs: 9800,
    parJumps: 8
  }),

  46: buildPeriod5Level(46, {
    width: 2700,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1400, startAfterMs: 600 },
    archetype: 'antimatter_climb',
    discoveryBox: {
      enabled: true,
      mechanic: 'Climbing Chase',
      hintSteps: [
        'The clone replays every step, including the climb!',
        'Chain the rising steps without hesitation'
      ]
    },
    explanations: [
      'Shō — The pursuit turns vertical: a staircase of icy and decaying ledges.',
      'Never stall mid-climb, the clone is only two seconds behind.'
    ],
    player: { position: { x: 105, y: 728 } },
    door: { x: 2540, y: 270 },
    platforms: [
      { x: 40, y: 760, width: 200, height: 26 },
      { x: 380, y: 690, width: 140, height: 22 },
      { x: 680, y: 610, width: 140, height: 22, matterState: 'cryo' },
      { x: 980, y: 530, width: 140, height: 22, decayMs: 600 },
      { x: 1280, y: 450, width: 140, height: 22 },
      { x: 1580, y: 380, width: 140, height: 22, decayMs: 600 },
      { x: 1880, y: 320, width: 140, height: 22, matterState: 'cryo' },
      { x: 2180, y: 310, width: 130, height: 22, decayMs: 600 },
      { x: 2440, y: 300, width: 240, height: 26 }
    ],
    spikes: [{ x: 0, y: 844, width: 2700, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 10,
      labelEn: 'Climb out of the clone’s reach in 10 jumps or fewer',
      labelFr: 'Gravis hors de portée du clone en 10 sauts ou moins'
    },
    parTimeMs: 10400,
    parJumps: 8
  }),

  47: anchor(47, {
    explanations: [
      'Ten — The clone returns at full chase: stopping is fatal, speed is your only friend.',
      'Grab both Speed orbs, clear the 475px chasm and vault the decaying bridges!'
    ]
  }),

  48: buildPeriod5Level(48, {
    width: 3400,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1500, startAfterMs: 700 },
    archetype: 'cadmium_coaster',
    discoveryBox: {
      enabled: true,
      mechanic: 'Coaster Chase',
      hintSteps: [
        'Ride Cryo slides and Plasma springs without ever braking',
        'Land the springboard on the high ledge, then keep sliding!'
      ]
    },
    explanations: [
      'Ketsu — Cryo, Plasma and decaying decks with the antimatter clone on your heels.',
      'Hold right on the Plasma pad: the bounce carries you up to the high ledge.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 3260, y: 390 },
    platforms: [
      { x: 40, y: 640, width: 260, height: 26 },
      { x: 420, y: 600, width: 170, height: 22, matterState: 'cryo' },
      { x: 720, y: 540, width: 160, height: 22, decayMs: 600 },
      { x: 1010, y: 600, width: 170, height: 24, matterState: 'plasma' },
      { x: 1330, y: 360, width: 170, height: 22 },
      { x: 1620, y: 420, width: 170, height: 22, matterState: 'cryo' },
      { x: 1920, y: 480, width: 150, height: 22, decayMs: 560 },
      { x: 2230, y: 500, width: 150, height: 22, matterState: 'cryo' },
      { x: 2520, y: 520, width: 150, height: 24, matterState: 'plasma' },
      { x: 2840, y: 300, width: 170, height: 22 },
      { x: 3140, y: 420, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 844, width: 3400, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun the clone on the Cadmium coaster in HYPER',
      labelFr: 'Sème le clone sur les montagnes russes en HYPER'
    },
    parTimeMs: 12500,
    parJumps: 9
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 12 — Ondes & Ricochets (Z = 49..52)
  // ---------------------------------------------------------------------------
  49: buildPeriod5Level(49, {
    width: 2500,
    height: 800,
    roomCameraMode: 'follow',
    archetype: 'first_wave_bridge',
    discoveryBox: {
      enabled: true,
      mechanic: 'De Broglie Wave Bridge',
      hintSteps: [
        'Grab the Condense orb before the giant void',
        'Tap [⚡] mid-air to crystallize a bridge'
      ]
    },
    explanations: [
      'Ki — Condense orbs let you freeze your own trail into a mid-air wave bridge.',
      'Take the orb, run off the edge and trigger [⚡] to cross the 485px void.'
    ],
    player: { position: { x: 105, y: 628 } },
    door: { x: 2380, y: 480 },
    platforms: [
      { x: 40, y: 660, width: 250, height: 26 },
      { x: 775, y: 620, width: 150, height: 22, matterState: 'cryo' },
      { x: 1080, y: 570, width: 110, height: 22, decayMs: 700 },
      { x: 1350, y: 600, width: 110, height: 22, decayMs: 650 },
      { x: 1620, y: 560, width: 110, height: 22, matterState: 'cryo' },
      { x: 1900, y: 540, width: 110, height: 22, decayMs: 650 },
      { x: 2200, y: 510, width: 260, height: 26 }
    ],
    spikes: [
      { x: 1390, y: 582, width: 30, height: 18 },
      { x: 0, y: 784, width: 2500, height: 16 }
    ],
    particles: [{ x: 215, y: 626, type: 'condense' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 10,
      labelEn: 'Cross the wave void in 10 jumps or fewer',
      labelFr: 'Franchis le gouffre d’onde en 10 sauts ou moins'
    },
    parTimeMs: 9400,
    parJumps: 8
  }),

  50: anchor(50, {
    explanations: [
      'Shō — Two massive 485px chasms: collect a Condense orb before each one.',
      'Chain the bridges, the Cryo ledges and the final decay hop at full speed.'
    ]
  }),

  51: buildPeriod5Level(51, {
    width: 3300,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'antimony_ricochet',
    discoveryBox: {
      enabled: true,
      mechanic: 'Directional Bumpers',
      hintSteps: [
        'Jump into the glowing bumper to be fired along its arrow',
        'Aim your leap so the cannon sends you to the next ledge'
      ]
    },
    explanations: [
      'Ten — Bumpers float in the middle of the voids: the only bridge is the ricochet.',
      'Trust the arrow: leave the edge, touch the bumper and steer in flight.'
    ],
    player: { position: { x: 105, y: 668 } },
    door: { x: 3060, y: 270 },
    platforms: [
      { x: 40, y: 700, width: 230, height: 26 },
      { x: 660, y: 620, width: 170, height: 22 },
      { x: 1220, y: 540, width: 170, height: 22 },
      { x: 1780, y: 460, width: 170, height: 22 },
      { x: 2340, y: 380, width: 170, height: 22 },
      { x: 2900, y: 300, width: 300, height: 26 }
    ],
    directionalBumpers: [
      { x: 365, y: 640, radius: 24, angleDeg: -38, speed: 600 },
      { x: 925, y: 560, radius: 24, angleDeg: -38, speed: 600 },
      { x: 1485, y: 480, radius: 24, angleDeg: -38, speed: 600 },
      { x: 2045, y: 400, radius: 24, angleDeg: -38, speed: 600 },
      { x: 2605, y: 320, radius: 24, angleDeg: -38, speed: 600 }
    ],
    spikes: [{ x: 0, y: 844, width: 3300, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Ricochet across the voids in 8 jumps or fewer',
      labelFr: 'Ricoche à travers les gouffres en 8 sauts ou moins'
    },
    parTimeMs: 11000,
    parJumps: 6
  }),

  52: buildPeriod5Level(52, {
    width: 2900,
    height: 960,
    roomCameraMode: 'follow',
    archetype: 'tellurium_skyway',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wave Bridge + Plasma Skyway',
      hintSteps: [
        'Condense a bridge to the first Plasma pad',
        'Each pad springs you onto a higher deck — hold right!'
      ]
    },
    explanations: [
      'Ketsu — Wave bridge, Plasma springs and a long skyline sprint to the portal.',
      'The Condense orb is only at the start: spend it on the very first void.'
    ],
    player: { position: { x: 105, y: 768 } },
    door: { x: 2750, y: 270 },
    platforms: [
      { x: 40, y: 800, width: 240, height: 26 },
      { x: 780, y: 800, width: 160, height: 24, matterState: 'plasma' },
      { x: 1160, y: 560, width: 180, height: 22 },
      { x: 1500, y: 560, width: 150, height: 24, matterState: 'plasma' },
      { x: 1880, y: 320, width: 190, height: 22 },
      { x: 2230, y: 320, width: 180, height: 22, decayMs: 650 },
      { x: 2520, y: 300, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 944, width: 2900, height: 16 }],
    rhythmLasers: [
      { id: 'ts_a', x: 1010, y: 440, width: 14, height: 160, periodBeats: 4, activeBeats: [0, 1] },
      { id: 'ts_b', x: 1740, y: 200, width: 14, height: 160, periodBeats: 4, activeBeats: [2, 3] }
    ],
    particles: [{ x: 215, y: 766, type: 'condense' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Reach the Tellurium skyline in 8 jumps or fewer',
      labelFr: 'Atteins la voie céleste du Tellure en 8 sauts ou moins'
    },
    parTimeMs: 9800,
    parJumps: 6
  }),

  // ---------------------------------------------------------------------------
  // FINALE DE LA PÉRIODE 5 — Iode & Symphonie du Xénon (Z = 53..54)
  // ---------------------------------------------------------------------------
  53: buildPeriod5Level(53, {
    width: 2700,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1500, startAfterMs: 600 },
    archetype: 'iodine_last_chase',
    discoveryBox: {
      enabled: true,
      mechanic: 'Clone Chase + Wave Bridge',
      hintSteps: [
        'The antimatter clone is back — keep moving',
        'Condense a bridge mid-air without stopping!'
      ]
    },
    explanations: [
      'Ki — The finale begins: the clone chases you across a wave-bridged void.',
      'Trigger [⚡] while running: stopping to think is what the clone wants.'
    ],
    player: { position: { x: 105, y: 628 } },
    door: { x: 2530, y: 450 },
    checkpoints: [{ x: 1460, y: 508 }],
    platforms: [
      { x: 40, y: 660, width: 250, height: 26 },
      { x: 775, y: 620, width: 180, height: 22, matterState: 'cryo' },
      { x: 1095, y: 545, width: 160, height: 22 },
      { x: 1380, y: 540, width: 250, height: 24 },
      { x: 1745, y: 520, width: 170, height: 22, decayMs: 620 },
      { x: 2050, y: 500, width: 160, height: 22 },
      { x: 2350, y: 480, width: 260, height: 26 }
    ],
    spikes: [
      { x: 1580, y: 522, width: 36, height: 18 },
      { x: 2150, y: 482, width: 36, height: 18 },
      { x: 0, y: 844, width: 2700, height: 16 }
    ],
    particles: [{ x: 215, y: 626, type: 'condense' }],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun the clone over the wave bridge in HYPER',
      labelFr: 'Sème le clone sur le pont d’onde en HYPER'
    },
    parTimeMs: 9800,
    parJumps: 7
  }),

  54: anchor(54, {
    discoveryBox: {
      enabled: true,
      mechanic: 'Noble Playground: Xenon Symphony',
      hintSteps: [
        'Zero spikes — ride Plasma trampolines, bumpers and Gravity Wells',
        'Let the neon skyway carry you to the portal in one breath'
      ]
    },
    explanations: [
      'Ketsu — Xenon Noble Playground: zero hazards, every mechanic of Period 5 is a toy.',
      'Ride the neon skyway rollercoaster in one breathless high-speed symphony.'
    ]
  })
};
