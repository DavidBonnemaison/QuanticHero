import type { LevelData, Platform } from '../../types';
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

/** Beta (inverted gravity) mirror of Alpha platforms: y' = H - y - h. */
function mirrorBeta(platforms: Platform[], height: number): Platform[] {
  return platforms.map((p) => ({ ...p, y: height - p.y - p.height }));
}

/** Re-frames a validated signature level as a Kishōtenketsu beat (geometry untouched). */
function anchor(z: number, spec: Partial<LevelData>): LevelData {
  const base = PERIODS_5_TO_7_SIGNATURE_LEVELS[z];
  if (!base) {
    throw new Error(`Missing signature level anchor for Z=${z}`);
  }
  return { ...base, ...spec };
}

// Twin Stroll (Z=37) — Alpha floor, Beta is its vertical mirror
const Z37_ALPHA: Platform[] = [
  { x: 40, y: 560, width: 240, height: 26 },
  { x: 410, y: 540, width: 200, height: 26 },
  { x: 760, y: 520, width: 200, height: 26 },
  { x: 1110, y: 540, width: 200, height: 26 },
  { x: 1440, y: 560, width: 260, height: 26 }
];

// Cryo Waves (Z=38)
const Z38_ALPHA: Platform[] = [
  { x: 40, y: 640, width: 220, height: 26 },
  { x: 380, y: 590, width: 170, height: 26 },
  { x: 680, y: 540, width: 170, height: 26, matterState: 'cryo' },
  { x: 980, y: 610, width: 170, height: 26 },
  { x: 1280, y: 680, width: 170, height: 26, matterState: 'cryo' },
  { x: 1580, y: 610, width: 170, height: 26 },
  { x: 1880, y: 560, width: 260, height: 26 }
];

// One Jump, Two Threats (Z=39) — Beta gaps sit exactly under Alpha spike patches
const Z39_BETA: Platform[] = [
  { x: 40, y: 134, width: 340, height: 26 },
  { x: 480, y: 134, width: 400, height: 26 },
  { x: 980, y: 134, width: 400, height: 26 },
  { x: 1480, y: 134, width: 360, height: 26 }
];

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
    width: 1800,
    height: 720,
    roomCameraMode: 'follow',
    archetype: 'twin_stroll',
    discoveryBox: {
      enabled: true,
      mechanic: 'Twin Worlds (Alpha ↔ Beta)',
      hintSteps: [
        'Beta lives upside-down on the ceiling and mirrors every move you make',
        'Jump the gaps together — both twins must reach their portals!'
      ]
    },
    explanations: [
      'Ki — A mirrored twin walks the ceiling: every jump you make, Beta makes too.',
      'Hop the four short gaps and dock Alpha (floor) and Beta (ceiling) into their portals.'
    ],
    player: { position: { x: 105, y: 528 } },
    door: { x: 1620, y: 530 },
    entanglement: {
      mode: 'inverted_gravity',
      portalMode: 'dual',
      allowHeroCollision: true,
      betaSpawn: { x: 105, y: 192 },
      betaDoor: { x: 1620, y: 190 }
    },
    platforms: [...Z37_ALPHA, ...mirrorBeta(Z37_ALPHA, 720)],
    spikes: [
      { x: 0, y: 704, width: 1800, height: 16 },
      { x: 0, y: 0, width: 1800, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Reunite both twins in 6 jumps or fewer',
      labelFr: 'Réunis les deux jumeaux en 6 sauts ou moins'
    },
    parTimeMs: 7200,
    parJumps: 4
  }),

  38: buildPeriod5Level(38, {
    width: 2200,
    height: 800,
    roomCameraMode: 'follow',
    archetype: 'twin_cryo_waves',
    discoveryBox: {
      enabled: true,
      mechanic: 'Mirrored Cryo Slides',
      hintSteps: [
        'The twins slide together on icy Cryo ledges — release early, jump on time',
        'Terrain rises for Alpha exactly as it falls for Beta'
      ]
    },
    explanations: [
      'Shō — Rolling hills and icy ledges: what is a climb for Alpha is a drop for Beta.',
      'Keep your momentum on the Cryo slides and sync both landings on the far peak.'
    ],
    player: { position: { x: 105, y: 608 } },
    door: { x: 2040, y: 530 },
    entanglement: {
      mode: 'inverted_gravity',
      portalMode: 'dual',
      allowHeroCollision: true,
      betaSpawn: { x: 105, y: 192 },
      betaDoor: { x: 2040, y: 270 }
    },
    platforms: [...Z38_ALPHA, ...mirrorBeta(Z38_ALPHA, 800)],
    spikes: [
      { x: 0, y: 784, width: 2200, height: 16 },
      { x: 0, y: 0, width: 2200, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Cross the twin waves in 8 jumps or fewer',
      labelFr: 'Traverse les vagues jumelles en 8 sauts ou moins'
    },
    parTimeMs: 8400,
    parJumps: 6
  }),

  39: buildPeriod5Level(39, {
    width: 2000,
    height: 720,
    roomCameraMode: 'follow',
    archetype: 'one_jump_two_threats',
    discoveryBox: {
      enabled: true,
      mechanic: 'Asymmetric Twin Hazards',
      hintSteps: [
        'Alpha faces spikes on a solid floor — Beta faces gaps on a broken ceiling',
        'One single jump must clear BOTH threats at once'
      ]
    },
    explanations: [
      'Ten — The twins do not share the same danger: spikes below, voids above.',
      'Take off together right before each void so Alpha also hops its spike patch.'
    ],
    player: { position: { x: 105, y: 528 } },
    door: { x: 1760, y: 530 },
    entanglement: {
      mode: 'inverted_gravity',
      portalMode: 'dual',
      allowHeroCollision: true,
      betaSpawn: { x: 105, y: 192 },
      betaDoor: { x: 1760, y: 190 }
    },
    platforms: [{ x: 40, y: 560, width: 1800, height: 26 }, ...Z39_BETA],
    spikes: [
      { x: 400, y: 542, width: 60, height: 18 },
      { x: 900, y: 542, width: 60, height: 18 },
      { x: 1400, y: 542, width: 60, height: 18 },
      { x: 0, y: 704, width: 2000, height: 16 },
      { x: 0, y: 0, width: 2000, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Clear both worlds in 5 jumps or fewer',
      labelFr: 'Franchis les deux mondes en 5 sauts ou moins'
    },
    parTimeMs: 7600,
    parJumps: 3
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
    width: 1800,
    height: 720,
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
      'Alternating ledges are no accident: just keep hopping from one to the next!'
    ],
    player: { position: { x: 105, y: 568 } },
    door: { x: 1620, y: 530 },
    platforms: [
      { x: 40, y: 600, width: 240, height: 26 },
      { x: 380, y: 560, width: 150, height: 22, phase: 'magenta' },
      { x: 640, y: 520, width: 150, height: 22, phase: 'cyan' },
      { x: 900, y: 480, width: 150, height: 22, phase: 'magenta' },
      { x: 1160, y: 520, width: 150, height: 22, phase: 'cyan' },
      { x: 1440, y: 560, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 704, width: 1800, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Hop the phase stairs in 6 jumps or fewer',
      labelFr: 'Gravis l’escalier de phase en 6 sauts ou moins'
    },
    parTimeMs: 6800,
    parJumps: 5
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
    width: 1900,
    height: 720,
    roomCameraMode: 'follow',
    archetype: 'hop_in_place',
    discoveryBox: {
      enabled: true,
      mechanic: 'Hop in Place',
      hintSteps: [
        'The bridge ahead is missing — it is the other color!',
        'Hop on the solid grey platform to flip phase, then walk (never jump) across'
      ]
    },
    explanations: [
      'Ten — You never need to cross the gap: flip the world while standing on grey ground.',
      'Never jump on a bridge: it would vanish beneath your feet!'
    ],
    player: { position: { x: 105, y: 568 } },
    door: { x: 1780, y: 570 },
    platforms: [
      { x: 40, y: 600, width: 260, height: 26 },
      { x: 300, y: 600, width: 340, height: 22, phase: 'magenta' },
      { x: 640, y: 600, width: 200, height: 26 },
      { x: 840, y: 600, width: 320, height: 22, phase: 'cyan' },
      { x: 1160, y: 600, width: 200, height: 26 },
      { x: 1360, y: 600, width: 320, height: 22, phase: 'magenta' },
      { x: 1680, y: 600, width: 180, height: 26 }
    ],
    spikes: [{ x: 0, y: 704, width: 1900, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Flip phase on grey ground in 4 jumps or fewer',
      labelFr: 'Bascule la phase sur le sol gris en 4 sauts ou moins'
    },
    parTimeMs: 7000,
    parJumps: 3
  }),

  44: buildPeriod5Level(44, {
    width: 3000,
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
    door: { x: 2720, y: 510 },
    checkpoints: [{ x: 1440, y: 488 }],
    platforms: [
      { x: 40, y: 640, width: 240, height: 26 },
      { x: 380, y: 600, width: 150, height: 22, phase: 'magenta' },
      { x: 630, y: 560, width: 150, height: 22, phase: 'cyan' },
      { x: 880, y: 520, width: 220, height: 26 },
      { x: 1100, y: 520, width: 300, height: 22, phase: 'cyan' },
      { x: 1400, y: 520, width: 160, height: 26 },
      { x: 2030, y: 480, width: 160, height: 26 },
      { x: 2300, y: 520, width: 150, height: 22, phase: 'cyan', decayMs: 650 },
      { x: 2560, y: 540, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 844, width: 3000, height: 16 }],
    particles: [{ x: 1500, y: 488, type: 'speed' }],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Conquer the Ruthenium gauntlet in HYPER coherence',
      labelFr: 'Domine le défi du Ruthénium en cohérence HYPER'
    },
    parTimeMs: 10200,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 11 — La Poursuite d’Antimatière (Z = 45..48)
  // ---------------------------------------------------------------------------
  45: buildPeriod5Level(45, {
    width: 2000,
    height: 800,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 3200, startAfterMs: 1500 },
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
    door: { x: 1880, y: 510 },
    platforms: [
      { x: 40, y: 640, width: 260, height: 26 },
      { x: 430, y: 620, width: 200, height: 22 },
      { x: 760, y: 590, width: 200, height: 22 },
      { x: 1090, y: 560, width: 200, height: 22, decayMs: 900 },
      { x: 1420, y: 590, width: 200, height: 22 },
      { x: 1750, y: 540, width: 220, height: 26 }
    ],
    spikes: [{ x: 0, y: 784, width: 2000, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 7,
      labelEn: 'Outrun the antimatter clone in 7 jumps or fewer',
      labelFr: 'Sème ton clone d’antimatière en 7 sauts ou moins'
    },
    parTimeMs: 7600,
    parJumps: 5
  }),

  46: buildPeriod5Level(46, {
    width: 2300,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 2000, startAfterMs: 800 },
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
    door: { x: 2180, y: 330 },
    platforms: [
      { x: 40, y: 760, width: 220, height: 26 },
      { x: 400, y: 680, width: 170, height: 22 },
      { x: 710, y: 600, width: 170, height: 22, matterState: 'cryo' },
      { x: 1020, y: 520, width: 170, height: 22, decayMs: 700 },
      { x: 1330, y: 440, width: 170, height: 22 },
      { x: 1640, y: 360, width: 170, height: 22, decayMs: 700 },
      { x: 1950, y: 360, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 844, width: 2300, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Climb out of the clone’s reach in 8 jumps or fewer',
      labelFr: 'Gravis hors de portée du clone en 8 sauts ou moins'
    },
    parTimeMs: 8600,
    parJumps: 6
  }),

  47: anchor(47, {
    explanations: [
      'Ten — The clone returns at full chase: stopping is fatal, speed is your only friend.',
      'Grab both Speed orbs, clear the 475px chasm and vault the decaying bridges!'
    ]
  }),

  48: buildPeriod5Level(48, {
    width: 2600,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 2200, startAfterMs: 800 },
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
    door: { x: 2450, y: 470 },
    platforms: [
      { x: 40, y: 640, width: 260, height: 26 },
      { x: 420, y: 600, width: 170, height: 22, matterState: 'cryo' },
      { x: 720, y: 540, width: 160, height: 22, decayMs: 600 },
      { x: 1010, y: 600, width: 170, height: 24, matterState: 'plasma' },
      { x: 1330, y: 360, width: 170, height: 22 },
      { x: 1620, y: 420, width: 170, height: 22, matterState: 'cryo' },
      { x: 1920, y: 480, width: 150, height: 22, decayMs: 560 },
      { x: 2230, y: 500, width: 300, height: 26 }
    ],
    spikes: [{ x: 0, y: 844, width: 2600, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun the clone on the Cadmium coaster in HYPER',
      labelFr: 'Sème le clone sur les montagnes russes en HYPER'
    },
    parTimeMs: 9000,
    parJumps: 6
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 12 — Ondes & Ricochets (Z = 49..52)
  // ---------------------------------------------------------------------------
  49: buildPeriod5Level(49, {
    width: 2000,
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
    door: { x: 1880, y: 510 },
    platforms: [
      { x: 40, y: 660, width: 250, height: 26 },
      { x: 775, y: 620, width: 200, height: 22, matterState: 'cryo' },
      { x: 1100, y: 560, width: 180, height: 22 },
      { x: 1400, y: 590, width: 180, height: 22, decayMs: 700 },
      { x: 1700, y: 540, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 784, width: 2000, height: 16 }],
    particles: [{ x: 215, y: 626, type: 'condense' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 7,
      labelEn: 'Cross the wave void in 7 jumps or fewer',
      labelFr: 'Franchis le gouffre d’onde en 7 sauts ou moins'
    },
    parTimeMs: 7600,
    parJumps: 5
  }),

  50: anchor(50, {
    explanations: [
      'Shō — Two massive 485px chasms: collect a Condense orb before each one.',
      'Chain the bridges, the Cryo ledges and the final decay hop at full speed.'
    ]
  }),

  51: buildPeriod5Level(51, {
    width: 2300,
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
    door: { x: 1960, y: 430 },
    platforms: [
      { x: 40, y: 700, width: 230, height: 26 },
      { x: 660, y: 620, width: 170, height: 22 },
      { x: 1220, y: 540, width: 170, height: 22 },
      { x: 1780, y: 460, width: 300, height: 26 }
    ],
    directionalBumpers: [
      { x: 365, y: 640, radius: 24, angleDeg: -38, speed: 600 },
      { x: 925, y: 560, radius: 24, angleDeg: -38, speed: 600 },
      { x: 1485, y: 480, radius: 24, angleDeg: -38, speed: 600 }
    ],
    spikes: [{ x: 0, y: 844, width: 2300, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Ricochet across the voids in 6 jumps or fewer',
      labelFr: 'Ricoche à travers les gouffres en 6 sauts ou moins'
    },
    parTimeMs: 8200,
    parJumps: 4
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
    cosmicClone: { delayMs: 1900, startAfterMs: 700 },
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
    spikes: [{ x: 0, y: 844, width: 2700, height: 16 }],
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
