import type { LevelData } from '../../types';
import { getElementSpectroscopy } from '../spectroscopy';
import type { KishotenketsuArc } from './periods1to3';

type HandcraftedLevelInput = Omit<
  LevelData,
  'id' | 'symbol' | 'atom' | 'period' | 'hue' | 'antiHue'
>;

export const PERIOD_4_KISHOTENKETSU_ARCS: readonly KishotenketsuArc[] = [
  {
    id: 'quatuor-5',
    periodLabel: 'Période 4 · Quatuor 5 (K – Ti)',
    titleEn: 'Inverted Gravity & Dive Phase',
    titleFr: 'Gravité Inversée & Plongée de Phase',
    beats: [
      { z: 19, role: 'ki', titleEn: 'The Ceiling Walk', titleFr: 'Le Plafond Inversé' },
      { z: 20, role: 'sho', titleEn: 'Gravity Slalom', titleFr: 'Slalom Gravitationnel' },
      { z: 21, role: 'ten', titleEn: 'Zero-Jump Elevator', titleFr: 'L’Ascenseur Sans Saut' },
      { z: 22, role: 'ketsu', titleEn: 'Dive Phase Shift', titleFr: 'Plongée de Phase' }
    ]
  },
  {
    id: 'quatuor-6',
    periodLabel: 'Période 4 · Quatuor 6 (V – Fe)',
    titleEn: 'Entanglement & The Iron Core',
    titleFr: 'L’Intrication & Le Cœur de Fer',
    beats: [
      { z: 23, role: 'ki', titleEn: 'Mirror Symbiosis', titleFr: 'Symbiose Miroir' },
      { z: 24, role: 'sho', titleEn: 'Tether Lasso Leap', titleFr: 'Le Lasso d’Intrication' },
      { z: 25, role: 'ten', titleEn: 'Magnetic Pulley Swing', titleFr: 'La Poulie Magnétique' },
      { z: 26, role: 'ketsu', titleEn: 'Iron Core Vault', titleFr: 'Le Coffre du Cœur de Fer' }
    ]
  },
  {
    id: 'quatuor-7',
    periodLabel: 'Période 4 · Quatuor 7 (Co – Zn)',
    titleEn: 'Orbital Wells & de Broglie Waves',
    titleFr: 'Puits Orbitaux & Ondes de Broglie',
    beats: [
      { z: 27, role: 'ki', titleEn: 'Ghost Bridge', titleFr: 'Le Pont Fantôme' },
      { z: 28, role: 'sho', titleEn: 'Orbital Slingshot', titleFr: 'Fronde Orbitale' },
      { z: 29, role: 'ten', titleEn: 'Backwards Skyrocket', titleFr: 'Catapulte Binaire' },
      { z: 30, role: 'ketsu', titleEn: 'Orbital Crystal Relay', titleFr: 'Relais Cristallin' }
    ]
  },
  {
    id: 'quatuor-8',
    periodLabel: 'Période 4 · Quatuor 8 (Ga – Se)',
    titleEn: 'Fluid Alchemy',
    titleFr: 'L’Alchimie des Fluides',
    beats: [
      { z: 31, role: 'ki', titleEn: 'The Dolphin Leap', titleFr: 'Le Saut du Dauphin' },
      { z: 32, role: 'sho', titleEn: 'Hydro-Plasma Rush', titleFr: 'Sprint Hydro-Plasma' },
      { z: 33, role: 'ten', titleEn: 'Under the Surface', titleFr: 'Sous la Cloison' },
      { z: 34, role: 'ketsu', titleEn: 'Buoyancy Geyser Tower', titleFr: 'Tour des Geysers' }
    ]
  },
  {
    id: 'finale-p4',
    periodLabel: 'Période 4 · Finale (Br – Kr)',
    titleEn: 'Bromine Rapids & Krypton Ballet',
    titleFr: 'Rapides de Brome & Ballet de Krypton',
    beats: [
      { z: 35, role: 'ki', titleEn: 'Bromine River Gauntlet', titleFr: 'Les Rapides de Brome' },
      {
        z: 36,
        role: 'ketsu',
        titleEn: 'Krypton Mirror Ballet',
        titleFr: 'Ballet Miroir de Krypton'
      }
    ]
  }
];

function buildPeriod4Level(z: number, spec: HandcraftedLevelInput): LevelData {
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
 * 18 handcrafted campaign levels covering Period 4 (Z = 19..36, K to Kr),
 * developing Local Inverted Gravity, Dive-triggered Phase, Quantum Entanglement
 * (single/dual portals, tether lasso, magnetic pulley, Iron Core climax),
 * de Broglie wave crystallization, Gravity Wells, and Liquid buoyancy alchemy.
 */
export const PERIOD_4_HANDCRAFTED_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // QUATUOR 5 — Gravité Inversée & Plongée de Phase (Z = 19..22)
  // ---------------------------------------------------------------------------
  19: buildPeriod4Level(19, {
    width: 660,
    height: 680,
    roomCameraMode: 'fit',
    archetype: 'anti_gravity_ceiling',
    discoveryBox: {
      enabled: true,
      mechanic: 'Local Inverted Gravity',
      hintSteps: [
        'Walk into the purple anti-gravity column to flip onto the ceiling',
        'Cross above the spikes and drop back down into the portal!'
      ]
    },
    explanations: [
      'Ki — Entering a glowing violet gravity field reverses your weight toward the ceiling.',
      'Stroll right into the anti-gravity column and float smoothly over the spikes in zero jumps!'
    ],
    player: { position: { x: 80, y: 508 } },
    door: { x: 615, y: 584 },
    platforms: [
      { x: 20, y: 540, width: 620, height: 26 },
      { x: 20, y: 100, width: 620, height: 24, matterState: 'cryo' },
      { x: 618, y: 124, width: 22, height: 416 }
    ],
    localGravityZones: [
      { x: 120, y: 100, width: 395, height: 440, gravitySign: -1, gravityScale: 1 }
    ],
    spikes: [{ x: 225, y: 522, width: 205, height: 18 }],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Cross on the inverted ceiling with ZERO jumps',
      labelFr: 'Traverse par le plafond inversé avec ZÉRO saut'
    },
    parTimeMs: 3200,
    parJumps: 0
  }),

  20: buildPeriod4Level(20, {
    width: 2380,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'gravity_slalom',
    discoveryBox: {
      enabled: true,
      mechanic: 'Gravity Flip Slalom',
      hintSteps: [
        'Chain Cryo ceiling runs through alternating gravity zones',
        'Drop out cleanly onto the Plasma spring at the end!'
      ]
    },
    explanations: [
      'Shō — Ride the inverted gravity shafts along icy Cryo ceiling tracks.',
      'Time each exit drop toward the checkpoint and Plasma launch deck!'
    ],
    player: { position: { x: 95, y: 618 } },
    door: { x: 2295, y: 524 },
    checkpoints: [{ x: 1185, y: 508 }],
    platforms: [
      { x: 35, y: 650, width: 320, height: 26 },
      // Solid Cryo ceiling above Zone 1 (wider than zone so hero never hits scene ceiling)
      { x: 330, y: 180, width: 530, height: 24, matterState: 'cryo' },
      // Mid checkpoint terrace + transition run into Zone 2
      { x: 1050, y: 540, width: 535, height: 24, matterState: 'cryo' },
      // Solid Cryo ceiling above Zone 2
      { x: 1550, y: 190, width: 470, height: 24, matterState: 'cryo' },
      // Helpful Plasma catch net before portal deck
      { x: 1950, y: 670, width: 210, height: 24, matterState: 'plasma' },
      // Final portal terrace
      { x: 2120, y: 480, width: 230, height: 26 }
    ],
    localGravityZones: [
      { x: 355, y: 180, width: 485, height: 500, gravitySign: -1, gravityScale: 1 },
      { x: 1580, y: 190, width: 410, height: 390, gravitySign: -1, gravityScale: 1 }
    ],
    spikes: [
      { x: 1380, y: 522, width: 42, height: 18 },
      { x: 0, y: 844, width: 2380, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Finish the gravity slalom in 4 jumps or fewer',
      labelFr: 'Termine le slalom gravitationnel en 4 sauts ou moins'
    },
    parTimeMs: 7400,
    parJumps: 2
  }),

  21: buildPeriod4Level(21, {
    width: 620,
    height: 1320,
    roomCameraMode: 'tower',
    archetype: 'zero_jump_elevator',
    discoveryBox: {
      enabled: true,
      mechanic: 'Anti-Gravity Shaft Tower',
      hintSteps: [
        'Ride each violet elevator column up to the solid ceiling',
        'Steer off the top edge — zero jumps needed to summit!'
      ]
    },
    explanations: [
      'Ten — Climb the entire 1320px tower purely by steering between alternating gravity elevators.',
      'Exiting an anti-gravity column restores normal weight so you land softly on the next deck!'
    ],
    player: { position: { x: 85, y: 1168 } },
    door: { x: 175, y: 309 },
    checkpoints: [{ x: 295, y: 858 }],
    platforms: [
      // Floor + Plasma safety cushion at very bottom
      { x: 20, y: 1200, width: 580, height: 26 },
      { x: 0, y: 1294, width: 620, height: 26, matterState: 'plasma' },
      // Shaft 1 Ceiling (covers x=240..620)
      { x: 240, y: 750, width: 380, height: 24 },
      // Mid Checkpoint Terrace (lands left of Shaft 1 exit at x=370)
      { x: 20, y: 890, width: 340, height: 24 },
      // Shaft 2 Ceiling (covers x=0..390)
      { x: 0, y: 380, width: 390, height: 24 },
      // Right Bridge (lands right of Shaft 2 exit at x=250)
      { x: 270, y: 530, width: 330, height: 24 },
      // Shaft 3 Summit Ceiling (covers x=200..620)
      { x: 200, y: 140, width: 420, height: 24 },
      // Summit Portal Deck (lands left of Shaft 3 exit at x=420)
      { x: 60, y: 265, width: 310, height: 24 }
    ],
    localGravityZones: [
      { x: 370, y: 750, width: 220, height: 450, gravitySign: -1, gravityScale: 1 },
      { x: 30, y: 380, width: 220, height: 510, gravitySign: -1, gravityScale: 1 },
      { x: 420, y: 140, width: 170, height: 390, gravitySign: -1, gravityScale: 1 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Ascend all 3 gravity shafts with ZERO jumps',
      labelFr: 'Gravis les 3 colonnes gravitationnelles avec ZÉRO saut'
    },
    parTimeMs: 7800,
    parJumps: 0
  }),

  22: buildPeriod4Level(22, {
    width: 2480,
    height: 880,
    roomCameraMode: 'follow',
    phaseTrigger: 'dive',
    archetype: 'dive_phase_shift',
    discoveryBox: {
      enabled: true,
      mechanic: 'Dive Phase Trigger (↓)',
      hintSteps: [
        'Jumping keeps phase — press DOWN (↓) mid-air to flip Cyan ↔ Magenta!',
        'Dive to phase onto each color ledge before landing!'
      ]
    },
    explanations: [
      'Ketsu — Titanium locks Jump phase and binds Cyan ↔ Magenta shifts to your Dive (↓) dash!',
      'Leap freely, then snap Down (↓) before touchdown to materialize the matching color bridge.'
    ],
    player: { position: { x: 95, y: 588 } },
    door: { x: 2350, y: 494 },
    checkpoints: [{ x: 1210, y: 508 }],
    platforms: [
      { x: 35, y: 620, width: 310, height: 26, phase: 'cyan' },
      { x: 475, y: 545, width: 305, height: 22, phase: 'magenta', matterState: 'cryo' },
      // Neutral Checkpoint deck (starts Magenta after first Dive!)
      { x: 910, y: 540, width: 450, height: 24 },
      // Inverted Ceiling run in Magenta (wider than zone so hero never hits scene ceiling)
      { x: 1380, y: 190, width: 500, height: 24, phase: 'magenta', matterState: 'cryo' },
      // Drop zone back to Cyan
      { x: 1920, y: 505, width: 205, height: 22, phase: 'cyan' },
      { x: 2210, y: 450, width: 240, height: 26 }
    ],
    localGravityZones: [
      { x: 1405, y: 190, width: 445, height: 390, gravitySign: -1, gravityScale: 1 }
    ],
    spikes: [
      { x: 210, y: 602, width: 44, height: 18, phase: 'magenta' },
      { x: 1030, y: 522, width: 46, height: 18, phase: 'cyan' },
      { x: 0, y: 864, width: 2480, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Master Dive-Phase flight in HYPER coherence',
      labelFr: 'Maîtrise les plongées de phase en cohérence HYPER'
    },
    parTimeMs: 7600,
    parJumps: 5
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 6 — L'Intrication & Le Cœur de Fer (Z = 23..26)
  // ---------------------------------------------------------------------------
  23: buildPeriod4Level(23, {
    width: 660,
    height: 660,
    roomCameraMode: 'fit',
    archetype: 'mirror_symbiosis',
    discoveryBox: {
      enabled: true,
      mechanic: 'Quantum Entanglement (Alpha ↔ Beta)',
      hintSteps: [
        'Alpha & mirror Beta share one mind — moving Right draws both inward!',
        'Ascend the symmetric steps so both enter the central portal together'
      ]
    },
    explanations: [
      'Ki — When two particles are quantum-entangled in mirror_x, moving right pulls both inward.',
      'Scale the crystal stairs in unison and dock Alpha + Beta into the single Vanadium portal!'
    ],
    entanglement: {
      mode: 'mirror_x',
      portalMode: 'single',
      tetherPhysical: false,
      betaSpawn: { x: 565, y: 528 }
    },
    player: { position: { x: 95, y: 528 } },
    door: { x: 378, y: 289 },
    platforms: [
      { x: 20, y: 560, width: 620, height: 26 },
      { x: 155, y: 455, width: 125, height: 22 },
      { x: 380, y: 455, width: 125, height: 22 },
      { x: 20, y: 350, width: 130, height: 22 },
      { x: 510, y: 350, width: 130, height: 22 },
      { x: 265, y: 245, width: 130, height: 24 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Reunite Alpha & Beta in 3 jumps or fewer',
      labelFr: 'Réunis Alpha et Bêta en 3 sauts ou moins'
    },
    parTimeMs: 4200,
    parJumps: 3
  }),

  24: buildPeriod4Level(24, {
    width: 660,
    height: 680,
    roomCameraMode: 'fit',
    archetype: 'tether_lasso_speed',
    discoveryBox: {
      enabled: true,
      mechanic: 'Entanglement Laser Lasso',
      hintSteps: [
        'Your connecting laser beam sweeps mid-air orbs you cannot touch alone!',
        'Sweep the >> Speed orb across the middle to clear the 420px dual chasm'
      ]
    },
    explanations: [
      'Shō — Beta walks upside-down on the ceiling while an energy lasso links you both.',
      'Sweep the center Speed orb with your tether beam so both twins soar into their portals!'
    ],
    entanglement: {
      mode: 'inverted_gravity',
      portalMode: 'dual',
      tetherPhysical: true,
      betaSpawn: { x: 75, y: 116 },
      betaDoor: { x: 632, y: 140 }
    },
    player: { position: { x: 75, y: 528 } },
    door: { x: 632, y: 544 },
    platforms: [
      // Bottom decks (Alpha normal gravity) — 420px rising chasm requires Speed!
      { x: 20, y: 560, width: 105, height: 24 },
      { x: 545, y: 500, width: 100, height: 24 },
      // Top decks (Beta inverted gravity, underside 84 -> 144)
      { x: 20, y: 60, width: 105, height: 24 },
      { x: 545, y: 120, width: 100, height: 24 }
    ],
    spikes: [{ x: 0, y: 664, width: 660, height: 16 }],
    particles: [{ x: 110, y: 310, type: 'speed' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 1,
      labelEn: 'Sweep Speed and clear the dual chasm in 1 jump',
      labelFr: 'Capture Vitesse au lasso et franchis le gouffre en 1 saut'
    },
    parTimeMs: 2800,
    parJumps: 1
  }),

  25: buildPeriod4Level(25, {
    width: 660,
    height: 680,
    roomCameraMode: 'fit',
    archetype: 'magnetic_pulley_swing',
    discoveryBox: {
      enabled: true,
      mechanic: 'Magnetic Tether Pulley',
      hintSteps: [
        'Your entanglement tether hooks onto central magnetic pylons',
        'Run across the top bridge to swing mirror Beta over the lower gap!'
      ]
    },
    explanations: [
      'Ten — When your beam brushes a magnetic pylon, Beta swings in a tight pendulum arc.',
      'Hold Right across the upper skybridge to guide Beta into the bottom-left Manganese portal!'
    ],
    entanglement: {
      mode: 'mirror_x',
      portalMode: 'dual',
      tetherPhysical: true,
      tetherMaxLength: 520,
      betaSpawn: { x: 565, y: 478 },
      betaDoor: { x: 145, y: 554 }
    },
    tetherPylons: [{ x: 330, y: 385, radius: 20, maxLength: 520 }],
    player: { position: { x: 95, y: 218 } },
    door: { x: 615, y: 294 },
    platforms: [
      // Alpha upper skybridge (x=20..640)
      { x: 20, y: 250, width: 620, height: 24 },
      // Beta bottom right start & bottom left exit separated by abyss
      { x: 470, y: 510, width: 170, height: 24 },
      { x: 20, y: 510, width: 170, height: 24 }
    ],
    spikes: [{ x: 0, y: 664, width: 660, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 2,
      labelEn: 'Swing Beta across the pulley gap in 2 jumps or fewer',
      labelFr: 'Fais basculer Bêta autour du pylône en 2 sauts ou moins'
    },
    parTimeMs: 3600,
    parJumps: 1
  }),

  26: buildPeriod4Level(26, {
    width: 2560,
    height: 880,
    roomCameraMode: 'follow',
    allowCloneFusion: false,
    archetype: 'iron_core_vault',
    discoveryBox: {
      enabled: true,
      mechanic: 'Iron Core Fission Vault',
      hintSteps: [
        'Grab Clone + Pauli to blast over the 420px stellar forge chasm',
        'Hold the upper gold plate with a clone and slip past the Iron gate!'
      ]
    },
    explanations: [
      'Ketsu — The Iron Core Climax: combine Pauli recoil launch and Clone Alibi lock.',
      'Unlock the sealed Iron Core gate, time the BPM forge laser, and trigger core collapse!'
    ],
    player: { position: { x: 95, y: 608 } },
    door: { x: 2430, y: 644 },
    checkpoints: [{ x: 1295, y: 508 }],
    platforms: [
      // Act 1: Spawn deck + Pauli launch across 420px chasm
      { x: 35, y: 640, width: 390, height: 26 },
      { x: 845, y: 540, width: 220, height: 24 },
      // Mid Checkpoint Terrace
      { x: 1185, y: 540, width: 280, height: 24 },
      // Act 2: Iron Core Vault & Balcony Plate
      { x: 1560, y: 600, width: 950, height: 26 },
      { x: 1730, y: 500, width: 110, height: 22 },
      { x: 1850, y: 395, width: 200, height: 22 },
      // Vault roof & rear steel wall
      { x: 2060, y: 440, width: 450, height: 24 },
      { x: 2486, y: 464, width: 24, height: 136 }
    ],
    gates: [{ id: 'fe_gate', x: 2060, y: 464, width: 24, height: 136 }],
    pressurePlates: [
      {
        id: 'fe_plate',
        x: 1920,
        y: 385,
        width: 64,
        height: 10,
        targetGateId: 'fe_gate',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    rhythmLasers: [
      {
        id: 'fe_laser_1',
        x: 2245,
        y: 464,
        width: 14,
        height: 136,
        periodBeats: 4,
        activeBeats: [0, 1]
      }
    ],
    spikes: [{ x: 0, y: 864, width: 2560, height: 16 }],
    particles: [
      { x: 175, y: 604, type: 'duplicate' },
      { x: 325, y: 604, type: 'pauli' },
      { x: 1630, y: 564, type: 'duplicate' }
    ],
    quantumChallenge: {
      kind: 'max_switches',
      target: 1,
      labelEn: 'Unlock the Iron gate using 1 focus switch or fewer',
      labelFr: 'Ouvre la porte Fer en 1 bascule de focus ou moins'
    },
    parTimeMs: 9200,
    parJumps: 6
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 7 — Champs Orbitaux & Ondes de Broglie (Z = 27..30)
  // ---------------------------------------------------------------------------
  27: buildPeriod4Level(27, {
    width: 660,
    height: 680,
    roomCameraMode: 'fit',
    archetype: 'broglie_ghost_bridge',
    discoveryBox: {
      enabled: true,
      mechanic: 'de Broglie Condense ([⚡])',
      hintSteps: [
        'Grab 〰 Condense and leap out over the wide 365px supernova abyss',
        'Tap [⚡] (E / Double-Tap) mid-air to freeze your wave trail into solid ice!'
      ]
    },
    explanations: [
      'Ki — The Cobalt Supernova splits the world across an unjumpable 365px chasm.',
      'Activate Condense mid-flight to solidify your glowing wave trail into a bridge under your boots!'
    ],
    player: { position: { x: 75, y: 458 } },
    door: { x: 605, y: 454 },
    platforms: [
      { x: 15, y: 490, width: 145, height: 24 },
      { x: 525, y: 410, width: 120, height: 24 },
      { x: 625, y: 200, width: 22, height: 210, kind: 'wall' }
    ],
    spikes: [{ x: 0, y: 664, width: 660, height: 16 }],
    particles: [{ x: 115, y: 454, type: 'condense' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Bridge the Cobalt abyss in 3 jumps or fewer',
      labelFr: 'Franchis le pont Cobalt en 3 sauts ou moins'
    },
    parTimeMs: 3800,
    parJumps: 2
  }),

  28: buildPeriod4Level(28, {
    width: 2320,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'orbital_well_intro',
    discoveryBox: {
      enabled: true,
      mechanic: 'Orbital Gravity Wells',
      hintSteps: [
        'Cyan Attract wells lift your jump arc high across wide voids',
        'Pink Repel wells slingshot you up and forward!'
      ]
    },
    explanations: [
      'Shō — Ride magnetic Gravity Wells to bend your flight path cleanly over Nickel voids.',
      'Hold forward through every orbital ring and touch down gently on the checkpoint!'
    ],
    player: { position: { x: 95, y: 588 } },
    door: { x: 2200, y: 524 },
    checkpoints: [{ x: 1140, y: 518 }],
    platforms: [
      { x: 35, y: 620, width: 240, height: 26 },
      { x: 520, y: 550, width: 195, height: 22, matterState: 'cryo' },
      { x: 1015, y: 550, width: 270, height: 24 },
      { x: 1550, y: 590, width: 190, height: 22, matterState: 'cryo' },
      { x: 1980, y: 480, width: 300, height: 26 }
    ],
    gravityWells: [
      { x: 400, y: 445, radius: 165, strength: 880, polarity: 'attract' },
      { x: 865, y: 590, radius: 165, strength: 920, polarity: 'repel' },
      { x: 1415, y: 450, radius: 170, strength: 890, polarity: 'attract' },
      { x: 1860, y: 575, radius: 165, strength: 920, polarity: 'repel' }
    ],
    spikes: [{ x: 0, y: 844, width: 2320, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Surf the Nickel gravity wells in HYPER coherence',
      labelFr: 'Surfe les puits orbitaux Nickel en cohérence HYPER'
    },
    parTimeMs: 7400,
    parJumps: 4
  }),

  29: buildPeriod4Level(29, {
    width: 660,
    height: 700,
    roomCameraMode: 'fit',
    archetype: 'binary_orbit_catapult',
    discoveryBox: {
      enabled: true,
      mechanic: 'Binary Slingshot Puzzle',
      hintSteps: [
        'The Copper exit is right above you — unreachable from the ground!',
        'Hit the right Plasma + Repel well, then steer LEFT through the top Attract well!'
      ]
    },
    explanations: [
      'Ten — Sometimes forward flight must curve backward: launch off the right corner catapult!',
      'Hold LEFT mid-air as the upper Attract well captures your arc onto the Copper balcony!'
    ],
    player: { position: { x: 90, y: 538 } },
    door: { x: 145, y: 244 },
    platforms: [
      { x: 20, y: 570, width: 450, height: 26 },
      { x: 470, y: 570, width: 130, height: 26, matterState: 'plasma' },
      { x: 20, y: 200, width: 210, height: 24 },
      { x: 618, y: 120, width: 22, height: 476, kind: 'wall' }
    ],
    gravityWells: [
      { x: 555, y: 515, radius: 175, strength: 1050, polarity: 'repel' },
      { x: 295, y: 215, radius: 220, strength: 980, polarity: 'attract' }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Curve back onto the upper balcony with ZERO jumps',
      labelFr: 'Remonte par fronde binaire avec ZÉRO saut'
    },
    parTimeMs: 3600,
    parJumps: 0
  }),

  30: buildPeriod4Level(30, {
    width: 2480,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'orbital_crystal_relay',
    discoveryBox: {
      enabled: true,
      mechanic: 'Orbital + de Broglie Relay',
      hintSteps: [
        'Slingshot to the checkpoint and grab 〰 Condense',
        'Solidify a mid-air crystal bridge across the 450px central void!'
      ]
    },
    explanations: [
      'Ketsu — Chain Gravity Wells, de Broglie crystallization, and a directional bumper finale.',
      'Crystallize your foothold halfway across the 450px chasm, then ride the bumper home!'
    ],
    player: { position: { x: 95, y: 588 } },
    door: { x: 2350, y: 474 },
    checkpoints: [{ x: 1185, y: 478 }],
    platforms: [
      { x: 35, y: 620, width: 240, height: 26 },
      { x: 525, y: 545, width: 195, height: 22, matterState: 'cryo' },
      // Checkpoint platform ending at x=1380 -> 460px void to 1840 (requires Condense!)
      { x: 1090, y: 510, width: 290, height: 24 },
      { x: 1840, y: 465, width: 180, height: 22, matterState: 'cryo' },
      { x: 2195, y: 430, width: 250, height: 26 }
    ],
    gravityWells: [
      { x: 400, y: 455, radius: 165, strength: 880, polarity: 'attract' },
      { x: 890, y: 570, radius: 170, strength: 920, polarity: 'repel' }
    ],
    directionalBumpers: [{ x: 2085, y: 445, radius: 24, angleDeg: -30, speed: 560 }],
    spikes: [{ x: 0, y: 864, width: 2480, height: 16 }],
    particles: [{ x: 1275, y: 474, type: 'condense' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Cross the Zinc relay in 6 jumps or fewer',
      labelFr: 'Franchis le relais Zinc en 6 sauts ou moins'
    },
    parTimeMs: 8200,
    parJumps: 4
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 8 — L'Alchimie des Fluides (Z = 31..34)
  // ---------------------------------------------------------------------------
  31: buildPeriod4Level(31, {
    width: 660,
    height: 680,
    roomCameraMode: 'fit',
    archetype: 'liquid_dolphin_leap',
    discoveryBox: {
      enabled: true,
      mechanic: 'Liquid Buoyancy (↓)',
      hintSteps: [
        'Drop off the ledge into the shimmering Liquid pool — it swallows you instantly',
        'Archimedes buoyancy fires you in a giant dolphin leap up the 245px cliff!'
      ]
    },
    explanations: [
      'Ki — Fall or press Down (↓) into a Liquid pool to sink below its surface.',
      'Archimedes upward thrust then fires you far higher than any ordinary jump — steer toward the cliff!'
    ],
    player: { position: { x: 80, y: 463 } },
    door: { x: 585, y: 354 },
    platforms: [
      { x: 20, y: 495, width: 150, height: 115 },
      // Sunken pool (60px below the ledge): walking off the edge plunges you straight in
      { x: 170, y: 555, width: 255, height: 100, matterState: 'liquid' },
      // 185px cliff above the ledge: an ordinary jump reaches only ~144px, the dolphin leap ~280px
      { x: 425, y: 310, width: 215, height: 345 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Scale the Gallium cliff with ZERO jumps',
      labelFr: 'Franchis la falaise Gallium en ZÉRO saut'
    },
    parTimeMs: 3600,
    parJumps: 0
  }),

  32: buildPeriod4Level(32, {
    width: 2460,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'hydro_plasma_ricochet',
    discoveryBox: {
      enabled: true,
      mechanic: 'Liquid ↔ Plasma Rush',
      hintSteps: [
        'Drop into Liquid basins: the dolphin leap is the only way up to the high Plasma pads',
        'Keep holding right through Cryo decks for pure hydro speed!'
      ]
    },
    explanations: [
      'Shō — Alternates deep Liquid buoyancy pools, Cryo slides, and Plasma springs.',
      'Every dive out of the fluid converts into effortless forward airtime!'
    ],
    player: { position: { x: 95, y: 588 } },
    door: { x: 2340, y: 474 },
    checkpoints: [{ x: 1210, y: 498 }],
    platforms: [
      { x: 35, y: 620, width: 220, height: 26 },
      { x: 360, y: 590, width: 200, height: 105, matterState: 'liquid' },
      { x: 675, y: 380, width: 165, height: 24, matterState: 'plasma' },
      { x: 980, y: 460, width: 150, height: 22, matterState: 'cryo' },
      { x: 1130, y: 530, width: 260, height: 24 },
      { x: 1500, y: 590, width: 205, height: 105, matterState: 'liquid' },
      { x: 1835, y: 380, width: 165, height: 24, matterState: 'plasma' },
      { x: 2150, y: 430, width: 270, height: 26 }
    ],
    spikes: [{ x: 0, y: 864, width: 2460, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain liquid dives and plasma launches in HYPER',
      labelFr: 'Enchaîne plongeons liquides et plasmas en HYPER'
    },
    parTimeMs: 7900,
    parJumps: 5
  }),

  33: buildPeriod4Level(33, {
    width: 660,
    height: 700,
    roomCameraMode: 'fit',
    archetype: 'under_the_surface',
    discoveryBox: {
      enabled: true,
      mechanic: 'Swim Beneath the Bulkhead',
      hintSteps: [
        'Walking on the surface hits the solid hanging wall!',
        'Dive in just before the bulkhead and keep holding → to swim cleanly underneath!'
      ]
    },
    explanations: [
      'Ten — Liquid is both a trampoline AND a submerged tunnel!',
      'Drop into the pool close to the bulkhead so your dive carries you beneath it.'
    ],
    player: { position: { x: 75, y: 433 } },
    door: { x: 595, y: 509 },
    platforms: [
      { x: 20, y: 465, width: 130, height: 135 },
      // Sunken pool: step off the ledge and you are already underwater
      { x: 150, y: 525, width: 350, height: 135, matterState: 'liquid' },
      { x: 500, y: 465, width: 140, height: 235 },
      // Sealed overhead ceiling & hanging bulkhead (y=144..500) blocking surface walkers
      { x: 150, y: 120, width: 350, height: 24 },
      { x: 373, y: 144, width: 14, height: 356 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Dive beneath the bulkhead with ZERO jumps',
      labelFr: 'Passe sous la cloison immergée avec ZÉRO saut'
    },
    parTimeMs: 3600,
    parJumps: 0
  }),

  34: buildPeriod4Level(34, {
    width: 620,
    height: 1260,
    roomCameraMode: 'tower',
    archetype: 'buoyancy_geyser_tower',
    discoveryBox: {
      enabled: true,
      mechanic: 'Hydro Geyser Ascent',
      hintSteps: [
        'Dive into each Liquid basin to dolphin-leap up to the next tier',
        'Watch the summit BPM laser rhythm before entering!'
      ]
    },
    explanations: [
      'Ketsu — Combine three vertical Liquid geysers, Gas updrafts, and a summit BPM laser.',
      'Reach the mid-tower checkpoint safely, then surf the violet gas plume skyward!'
    ],
    player: { position: { x: 95, y: 1118 } },
    door: { x: 185, y: 209 },
    checkpoints: [{ x: 100, y: 708 }],
    platforms: [
      { x: 20, y: 1150, width: 170, height: 24 },
      { x: 0, y: 1234, width: 620, height: 26, matterState: 'plasma' },
      { x: 190, y: 1120, width: 190, height: 95, matterState: 'liquid' },
      { x: 400, y: 950, width: 200, height: 24 },
      { x: 190, y: 920, width: 190, height: 95, matterState: 'liquid' },
      // Mid Checkpoint Terrace
      { x: 20, y: 740, width: 180, height: 24 },
      // Gas Updraft column + Mid-high perch
      { x: 30, y: 360, width: 120, height: 340, matterState: 'gas' },
      { x: 220, y: 350, width: 160, height: 22 },
      // Top Liquid Geyser & Summit Portal Terrace
      { x: 380, y: 325, width: 180, height: 90, matterState: 'liquid' },
      { x: 110, y: 165, width: 210, height: 24 }
    ],
    rhythmLasers: [
      {
        id: 'se_laser_1',
        x: 255,
        y: 35,
        width: 14,
        height: 130,
        periodBeats: 4,
        activeBeats: [2, 3]
      }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Ascend the geyser tower in 4 jumps or fewer',
      labelFr: 'Gravis la tour des geysers en 4 sauts ou moins'
    },
    parTimeMs: 8800,
    parJumps: 2
  }),

  // ---------------------------------------------------------------------------
  // FINALE DE LA PÉRIODE 4 — Brome & Ballet de Krypton (Z = 35..36)
  // ---------------------------------------------------------------------------
  35: buildPeriod4Level(35, {
    width: 2560,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'bromine_river_gauntlet',
    discoveryBox: {
      enabled: true,
      mechanic: 'Bromine Rapids & BPM Lasers',
      hintSteps: [
        'Chain Liquid dives and Plasma springs over spike valleys',
        'Time your dolphin emerges cleanly past the BPM lasers!'
      ]
    },
    explanations: [
      'Brace the crimson Bromine rapids: dive into basins, rebound on Plasma, and dodge BPM pulses.',
      'Keep your Cryo speed flowing past the mid-river checkpoint!'
    ],
    player: { position: { x: 95, y: 588 } },
    door: { x: 2430, y: 474 },
    checkpoints: [{ x: 1265, y: 498 }],
    platforms: [
      { x: 35, y: 620, width: 230, height: 26 },
      { x: 390, y: 590, width: 225, height: 105, matterState: 'liquid' },
      { x: 750, y: 380, width: 160, height: 24, matterState: 'plasma' },
      { x: 1030, y: 465, width: 135, height: 22, matterState: 'cryo' },
      { x: 1185, y: 530, width: 280, height: 24 },
      { x: 1585, y: 590, width: 225, height: 105, matterState: 'liquid' },
      { x: 1935, y: 380, width: 165, height: 24, matterState: 'plasma' },
      { x: 2245, y: 430, width: 270, height: 26 }
    ],
    rhythmLasers: [
      {
        id: 'br_laser_1',
        x: 680,
        y: 340,
        width: 14,
        height: 190,
        periodBeats: 4,
        activeBeats: [0, 1]
      },
      {
        id: 'br_laser_2',
        x: 1870,
        y: 330,
        width: 14,
        height: 190,
        periodBeats: 4,
        activeBeats: [2, 3]
      }
    ],
    spikes: [{ x: 0, y: 864, width: 2560, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Conquer the Bromine rapids in HYPER coherence',
      labelFr: 'Dompte les rapides Brome en cohérence HYPER'
    },
    parTimeMs: 8400,
    parJumps: 5
  }),

  36: buildPeriod4Level(36, {
    width: 660,
    height: 680,
    roomCameraMode: 'fit',
    noblePlayground: true,
    archetype: 'krypton_entangled_ballet',
    discoveryBox: {
      enabled: true,
      mechanic: 'Noble Playground: Entangled Ballet',
      hintSteps: [
        'Zero spikes — ride symmetric Gas plumes, Liquid pool & Plasma pad!',
        'Lift both entangled halves up into their mirrored Krypton portals!'
      ]
    },
    explanations: [
      'Ketsu — Krypton Noble Playground: zero hazards, pure entangled mirror choreography!',
      'Float through twin Gas plumes or plunge the central basin to reunite at the top!'
    ],
    entanglement: {
      mode: 'mirror_x',
      portalMode: 'dual',
      tetherPhysical: true,
      betaSpawn: { x: 565, y: 548 },
      betaDoor: { x: 145, y: 244 }
    },
    player: { position: { x: 95, y: 548 } },
    door: { x: 575, y: 244 },
    platforms: [
      // Bottom symmetric runway + central Liquid basin
      { x: 20, y: 580, width: 140, height: 26, matterState: 'cryo' },
      { x: 160, y: 630, width: 340, height: 50, matterState: 'liquid' },
      { x: 500, y: 580, width: 140, height: 26, matterState: 'cryo' },
      // Mid central Plasma trampoline + Twin Gas plumes
      { x: 265, y: 390, width: 130, height: 22, matterState: 'plasma' },
      { x: 30, y: 220, width: 120, height: 330, matterState: 'gas' },
      { x: 510, y: 220, width: 120, height: 330, matterState: 'gas' },
      // Top mirrored portal terraces (Beta left, Alpha right)
      { x: 20, y: 200, width: 160, height: 24 },
      { x: 480, y: 200, width: 160, height: 24 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Dance into both Krypton portals in 4 jumps or fewer',
      labelFr: 'Entre dans les deux portails Krypton en 4 sauts ou moins'
    },
    parTimeMs: 5200,
    parJumps: 3
  })
};
