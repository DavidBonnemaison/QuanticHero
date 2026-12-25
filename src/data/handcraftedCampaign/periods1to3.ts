import type { LevelData } from '../../types';
import { getElementSpectroscopy } from '../spectroscopy';

type HandcraftedLevelInput = Omit<
  LevelData,
  'id' | 'symbol' | 'atom' | 'period' | 'hue' | 'antiHue'
>;

export type KishotenketsuRole = 'prologue' | 'ki' | 'sho' | 'ten' | 'ketsu';

export interface KishotenketsuBeat {
  z: number;
  role: KishotenketsuRole;
  titleEn: string;
  titleFr: string;
}

export interface KishotenketsuArc {
  id: string;
  periodLabel: string;
  titleEn: string;
  titleFr: string;
  beats: KishotenketsuBeat[];
}

export const KISHOTENKETSU_ARCS: readonly KishotenketsuArc[] = [
  {
    id: 'prologue-p1',
    periodLabel: 'Période 1 (H – He)',
    titleEn: 'Kinetic Awakening',
    titleFr: 'Éveil Cinétique',
    beats: [
      { z: 1, role: 'prologue', titleEn: 'First Spark', titleFr: 'Première Étincelle' },
      {
        z: 2,
        role: 'prologue',
        titleEn: 'Gaseous Rollercoaster',
        titleFr: 'Montagnes Russes Gazeuses'
      }
    ]
  },
  {
    id: 'quatuor-1',
    periodLabel: 'Période 2 · Quatuor 1 (Li – C)',
    titleEn: 'Momentum, Ice & Fission',
    titleFr: 'Élan, Glace & Fission',
    beats: [
      { z: 3, role: 'ki', titleEn: 'The Neon Chimney', titleFr: 'La Cheminée Néon' },
      { z: 4, role: 'sho', titleEn: 'Cryo Mega-Leap', titleFr: 'Le Grand Saut Cryo' },
      { z: 5, role: 'ten', titleEn: 'Clone Alibi', titleFr: "L'Alibi du Clone" },
      {
        z: 6,
        role: 'ketsu',
        titleEn: 'Super-Quanta: Fusion & Fission',
        titleFr: 'Super-Quanta : Fusion & Fission'
      }
    ]
  },
  {
    id: 'quatuor-2',
    periodLabel: 'Période 2 · Quatuor 2 (N – Ne)',
    titleEn: 'The Rule of Phases',
    titleFr: 'La Règle des Phases',
    beats: [
      { z: 7, role: 'ki', titleEn: 'Alternating Beat', titleFr: 'Le Battement Alterné' },
      { z: 8, role: 'sho', titleEn: 'Rhythmic Breathing', titleFr: 'Respiration Rythmée' },
      { z: 9, role: 'ten', titleEn: 'No Jumping Allowed!', titleFr: 'Interdit de Sauter !' },
      { z: 10, role: 'ketsu', titleEn: 'Synthwave Pinball', titleFr: 'Flipper Synthwave' }
    ]
  },
  {
    id: 'quatuor-3',
    periodLabel: 'Période 3 · Quatuor 3 (Na – Si)',
    titleEn: 'Quantum Tunneling',
    titleFr: 'Effet Tunnel',
    beats: [
      { z: 11, role: 'ki', titleEn: 'Wall Walker', titleFr: 'Le Passe-Muraille' },
      { z: 12, role: 'sho', titleEn: 'Supersonic Breach', titleFr: 'Percée Supersonique' },
      {
        z: 13,
        role: 'ten',
        titleEn: 'Dive Through the Floor!',
        titleFr: 'Plongeon Sous le Plancher !'
      },
      { z: 14, role: 'ketsu', titleEn: 'Silicon Circuit', titleFr: 'Le Labyrinthe de Puce' }
    ]
  },
  {
    id: 'quatuor-4',
    periodLabel: 'Période 3 · Quatuor 4 (P – Ar)',
    titleEn: 'Torus World & BPM Lasers',
    titleFr: 'Le Monde en Tore & Lasers BPM',
    beats: [
      { z: 15, role: 'ki', titleEn: 'Laser Metronome', titleFr: 'Le Métronome Laser' },
      { z: 16, role: 'sho', titleEn: 'Horizontal Torus Loop', titleFr: 'Boucle Horizontale' },
      {
        z: 17,
        role: 'ten',
        titleEn: 'The Door Is Behind You!',
        titleFr: 'La Porte Est Derrière Toi !'
      },
      {
        z: 18,
        role: 'ketsu',
        titleEn: 'Endless Drop & Icebreaker',
        titleFr: 'Chute Libre Infinie & Brise-Glace'
      }
    ]
  }
];

function buildHandcraftedLevel(z: number, spec: HandcraftedLevelInput): LevelData {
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
 * 18 handcrafted campaign levels covering Periods 1 to 3 (Z = 1..18),
 * structured into a Prologue (Z=1..2) + 4 four-level Kishōtenketsu arcs (Z=3..18),
 * freely mixing 1-screen 'fit' puzzle boxes (width <= 660 for mobile portrait),
 * vertical 'tower' climbs/drops, and horizontal 'follow' momentum sprints.
 */
export const PERIODS_1_TO_3_HANDCRAFTED_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // PROLOGUE — Période 1 : Éveil Cinétique (Z = 1..2)
  // ---------------------------------------------------------------------------
  1: buildHandcraftedLevel(1, {
    width: 2180,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'kinetic_awakening',
    discoveryBox: {
      enabled: true,
      mechanic: 'Kinetic Momentum',
      hintSteps: ['Sprint & leap across neon ledges', 'Skim Cryo ice to carry full speed']
    },
    explanations: [
      'Sprint and leap into the glowing neon flow across Cryo terraces.',
      'Vault the final steps and dive straight into the Hydrogen singularity!'
    ],
    player: { position: { x: 100, y: 608 } },
    door: { x: 2030, y: 464 },
    platforms: [
      { x: 30, y: 640, width: 230, height: 26 },
      { x: 390, y: 560, width: 170, height: 22 },
      { x: 690, y: 480, width: 220, height: 24, matterState: 'cryo' },
      { x: 1050, y: 565, width: 290, height: 22 },
      { x: 1470, y: 490, width: 175, height: 22 },
      { x: 1775, y: 420, width: 340, height: 26 },
      { x: 6, y: 380, width: 24, height: 286, kind: 'wall' },
      { x: 1365, y: 180, width: 22, height: 150, kind: 'wall' },
      { x: 2115, y: 180, width: 24, height: 266, kind: 'wall' }
    ],
    spikes: [
      { x: 1058, y: 547, width: 34, height: 18 },
      { x: 0, y: 804, width: 2180, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Reach the portal in 8 jumps or fewer',
      labelFr: 'Atteins le portail en 8 sauts ou moins'
    },
    parTimeMs: 7200,
    parJumps: 6
  }),

  2: buildHandcraftedLevel(2, {
    width: 2650,
    height: 900,
    roomCameraMode: 'follow',
    noblePlayground: true,
    archetype: 'noble_gas_ascent',
    explanations: [
      'Helium Noble Playground: zero spikes, pure rollercoaster skyway momentum!',
      'Ride gas updrafts, bumpers, and the full Plasma safety net across the clouds.'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2515, y: 454 },
    platforms: [
      { x: 30, y: 680, width: 220, height: 26 },
      { x: 470, y: 580, width: 165, height: 22 },
      { x: 785, y: 480, width: 170, height: 22, matterState: 'cryo' },
      { x: 1290, y: 560, width: 175, height: 24, matterState: 'plasma' },
      { x: 1630, y: 440, width: 180, height: 22, matterState: 'cryo' },
      { x: 1995, y: 560, width: 160, height: 24, matterState: 'plasma' },
      { x: 2310, y: 410, width: 280, height: 26 },
      // Rising gas updraft plumes
      { x: 650, y: 340, width: 115, height: 240, matterState: 'gas' },
      { x: 1150, y: 290, width: 110, height: 240, matterState: 'gas' },
      { x: 2175, y: 270, width: 110, height: 260, matterState: 'gas' },
      // Continuous Plasma safety catch net
      { x: 0, y: 862, width: 2650, height: 28, matterState: 'plasma' },
      // Framing neon walls
      { x: 6, y: 400, width: 24, height: 300, kind: 'wall' },
      { x: 2590, y: 150, width: 24, height: 286, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 350, y: 615, radius: 24, angleDeg: -38, speed: 580 },
      { x: 1030, y: 435, radius: 24, angleDeg: -36, speed: 580 },
      { x: 1875, y: 405, radius: 24, angleDeg: -34, speed: 570 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Cross the Helium skyway in HYPER coherence',
      labelFr: 'Franchis les nuages Hélium en cohérence HYPER'
    },
    parTimeMs: 8200,
    parJumps: 6
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 1 — Élan, Glace & Fission (Z = 3..6)
  // ---------------------------------------------------------------------------
  3: buildHandcraftedLevel(3, {
    width: 600,
    height: 1440,
    roomCameraMode: 'tower',
    archetype: 'neon_chimney',
    discoveryBox: {
      enabled: true,
      mechanic: 'Neon Wall Chimney',
      hintSteps: ['Jump into a neon wall to auto-kick', 'Zig-zag up both chimneys to the summit']
    },
    explanations: [
      'Ki — Step into the glowing vertical chimney and let neon wall-kicks launch you skyward.',
      'Reach the mid-tower checkpoint, then chain kicks up the offset summit shaft!'
    ],
    player: { position: { x: 105, y: 1308 } },
    door: { x: 545, y: 314 },
    checkpoints: [{ x: 96, y: 728 }],
    platforms: [
      // Ground floor — unobstructed 108px tall doorway directly into the lower chimney
      { x: 0, y: 1340, width: 600, height: 26 },
      // Flush 14px launch dais seated directly on the ground inside the shaft (no floating gap)
      { x: 248, y: 1326, width: 120, height: 14 },
      // Lower Neon Chimney (172px inner gap: x=222..394), 108px tall doorway (y=1232..1340)
      { x: 200, y: 784, width: 22, height: 448, kind: 'wall' },
      { x: 394, y: 740, width: 22, height: 600, kind: 'wall' },
      // Mid Checkpoint Terrace flush with lower left wall (zero overhanging lip)
      { x: 0, y: 760, width: 222, height: 24 },
      // Upper Offset Chimney (172px inner gap: x=192..364), generous 140px entry clearance
      { x: 170, y: 150, width: 22, height: 470, kind: 'wall' },
      { x: 364, y: 270, width: 22, height: 410, kind: 'wall' },
      // Summit Portal Deck + backstop wall
      { x: 386, y: 270, width: 190, height: 24 },
      { x: 576, y: 120, width: 24, height: 174 }
    ],
    spikes: [{ x: 0, y: 1424, width: 600, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Climb both neon chimneys in 6 jumps or fewer',
      labelFr: 'Gravis les deux cheminées néon en 6 sauts ou moins'
    },
    parTimeMs: 8500,
    parJumps: 4
  }),

  4: buildHandcraftedLevel(4, {
    width: 2720,
    height: 920,
    roomCameraMode: 'follow',
    archetype: 'surgical_drop',
    discoveryBox: {
      enabled: true,
      mechanic: 'Cryo Momentum + Speed',
      hintSteps: ['Ski down the Cryo ice without braking', 'Grab >> Speed to clear the 505px chasm']
    },
    explanations: [
      'Shō — Build blinding momentum down the Cryo ski slope and grab the Speed orb.',
      'Soar across the 505px mega-chasm to the checkpoint and ride the icy finish!'
    ],
    player: { position: { x: 95, y: 168 } },
    door: { x: 2600, y: 624 },
    checkpoints: [{ x: 1525, y: 333 }],
    platforms: [
      { x: 35, y: 200, width: 220, height: 24, matterState: 'cryo' },
      { x: 345, y: 295, width: 195, height: 22, matterState: 'cryo' },
      { x: 630, y: 390, width: 260, height: 24, matterState: 'cryo' },
      // 505px slight-rise chasm: requires Speed orb velocity boost
      { x: 1395, y: 365, width: 260, height: 24, matterState: 'cryo' },
      { x: 1815, y: 460, width: 170, height: 22, matterState: 'cryo' },
      { x: 2135, y: 515, width: 150, height: 22, decayMs: 650, matterState: 'cryo' },
      { x: 2425, y: 580, width: 250, height: 26 }
    ],
    spikes: [
      { x: 1882, y: 442, width: 38, height: 18 },
      { x: 0, y: 904, width: 2720, height: 16 }
    ],
    particles: [{ x: 805, y: 356, type: 'speed' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Conquer the Cryo ski chasm in 6 jumps or fewer',
      labelFr: 'Franchis le gouffre Cryo en 6 sauts ou moins'
    },
    parTimeMs: 7800,
    parJumps: 5
  }),

  5: buildHandcraftedLevel(5, {
    width: 660,
    height: 640,
    roomCameraMode: 'fit',
    allowCloneFusion: false,
    archetype: 'clone_alibi_puzzle',
    discoveryBox: {
      enabled: true,
      mechanic: 'Clone Alibi Puzzle',
      hintSteps: [
        'Grab ◎ Clone and hop onto the gold plate',
        'Your second body auto-focuses into the open vault!'
      ]
    },
    explanations: [
      'Ten — One body cannot stand on the lock plate and cross the gate at the same time.',
      'Spawn your quantum clone, hold the balcony plate, and walk your clone into the vault!'
    ],
    player: { position: { x: 75, y: 468 } },
    door: { x: 598, y: 544 },
    platforms: [
      { x: 20, y: 500, width: 620, height: 26 },
      { x: 180, y: 400, width: 110, height: 22 },
      { x: 260, y: 295, width: 220, height: 22 },
      // Sealed portal vault at bottom-right
      { x: 455, y: 375, width: 185, height: 24 },
      { x: 618, y: 375, width: 22, height: 125 }
    ],
    gates: [{ id: 'b_gate', x: 455, y: 399, width: 22, height: 101 }],
    pressurePlates: [
      {
        id: 'b_plate',
        x: 340,
        y: 285,
        width: 64,
        height: 10,
        targetGateId: 'b_gate',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    spikes: [],
    particles: [{ x: 150, y: 466, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Unlock the Boron vault in 3 jumps or fewer',
      labelFr: 'Ouvre le coffre Bore en 3 sauts ou moins'
    },
    parTimeMs: 6500,
    parJumps: 2
  }),

  6: buildHandcraftedLevel(6, {
    width: 2220,
    height: 900,
    roomCameraMode: 'follow',
    allowCloneFusion: true,
    archetype: 'super_quanta_rocket',
    discoveryBox: {
      enabled: true,
      mechanic: 'Super-Quanta Fusion',
      hintSteps: [
        'Merge with your clone to awaken Super-Quanta',
        'Leap 205px walls & smash cracked floors into Plasma!'
      ]
    },
    explanations: [
      'Ketsu — Flip the clone rule: merge into golden Super-Quanta instead of splitting!',
      'Clear 205px barriers, crush cracked glass onto Plasma springs, and rocket home!'
    ],
    player: { position: { x: 95, y: 648 } },
    door: { x: 2100, y: 464 },
    checkpoints: [{ x: 1015, y: 438 }],
    platforms: [
      { x: 35, y: 680, width: 305, height: 26 },
      // 205px solid fortress wall + ledge -> requires Super-Quanta fusion high jump!
      { x: 340, y: 475, width: 240, height: 24 },
      { x: 340, y: 499, width: 26, height: 401 },
      // Super-Quanta cracked ceiling sealing Plasma pit #1
      { x: 580, y: 499, width: 60, height: 401 },
      { x: 640, y: 475, width: 185, height: 22, cracked: true },
      { x: 640, y: 710, width: 185, height: 24, matterState: 'plasma' },
      { x: 825, y: 580, width: 28, height: 320 },
      // Checkpoint terrace flush against fortress #2 + backup duplicate orb
      { x: 930, y: 470, width: 365, height: 24 },
      // Second 205px solid Super-Quanta fortress + cracked chamber #2
      { x: 1295, y: 265, width: 205, height: 22 },
      { x: 1295, y: 287, width: 26, height: 613 },
      { x: 1500, y: 375, width: 55, height: 525 },
      { x: 1555, y: 375, width: 175, height: 22, cracked: true },
      { x: 1555, y: 665, width: 175, height: 24, matterState: 'plasma' },
      { x: 1730, y: 475, width: 26, height: 425 },
      { x: 1930, y: 420, width: 250, height: 26 }
    ],
    directionalBumpers: [{ x: 1815, y: 410, radius: 24, angleDeg: -28, speed: 560 }],
    spikes: [{ x: 0, y: 884, width: 2220, height: 16 }],
    particles: [
      { x: 200, y: 646, type: 'duplicate' },
      { x: 1125, y: 436, type: 'duplicate' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 7,
      labelEn: 'Master Super-Quanta flight in 7 jumps or fewer',
      labelFr: 'Maîtrise le vol Super-Quanta en 7 sauts ou moins'
    },
    parTimeMs: 9500,
    parJumps: 5
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 2 — La Règle des Phases (Z = 7..10)
  // ---------------------------------------------------------------------------
  7: buildHandcraftedLevel(7, {
    width: 660,
    height: 700,
    roomCameraMode: 'fit',
    archetype: 'phase_helix',
    discoveryBox: {
      enabled: true,
      mechanic: 'Phase Shift (Cyan ↔ Magenta)',
      hintSteps: [
        'Every jump flips the world Cyan ↔ Magenta',
        'Spiral up the S-curve, one crisp jump per ledge'
      ]
    },
    explanations: [
      'Ki — The world breathes between Cyan and Magenta on every single jump.',
      'Climb the 1-screen S-spiral cleanly to awaken Nitrogen.'
    ],
    player: { position: { x: 95, y: 573 } },
    door: { x: 598, y: 224 },
    platforms: [
      { x: 30, y: 605, width: 180, height: 24, phase: 'cyan' },
      { x: 380, y: 515, width: 220, height: 22, phase: 'magenta' },
      { x: 205, y: 420, width: 175, height: 22, phase: 'cyan' },
      { x: 35, y: 325, width: 175, height: 22, phase: 'magenta' },
      { x: 240, y: 235, width: 165, height: 22, phase: 'cyan' },
      { x: 435, y: 180, width: 195, height: 24, phase: 'magenta' }
    ],
    spikes: [{ x: 0, y: 684, width: 660, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Ascend the phase helix in 6 jumps or fewer',
      labelFr: 'Gravis la spirale de phase en 6 sauts ou moins'
    },
    parTimeMs: 5500,
    parJumps: 5
  }),

  8: buildHandcraftedLevel(8, {
    width: 2480,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'phase_breathing',
    discoveryBox: {
      enabled: true,
      mechanic: 'Phantom Phase Spikes',
      hintSteps: [
        'Out-of-phase spikes are harmless ghosts',
        'Keep a single crisp jump per platform!'
      ]
    },
    explanations: [
      'Shō — Spikes also shift phase: out-of-phase hazards cannot scratch your suit!',
      'Run straight through phantom spikes and time your leaps across the moving finale.'
    ],
    player: { position: { x: 95, y: 608 } },
    door: { x: 2355, y: 494 },
    checkpoints: [{ x: 1280, y: 458 }],
    platforms: [
      // Jump 0: Cyan (Magenta spikes phantom)
      { x: 35, y: 640, width: 260, height: 26, phase: 'cyan' },
      // Jump 1: Magenta (Cyan spikes phantom)
      { x: 425, y: 565, width: 245, height: 22, phase: 'magenta' },
      // Jump 2: Cyan
      { x: 800, y: 485, width: 245, height: 22, phase: 'cyan' },
      // Jump 3: Magenta checkpoint neutral bridge
      { x: 1170, y: 490, width: 260, height: 24 },
      // Jump 4: Magenta after first post-checkpoint jump (or neutral if arriving Cyan -> wait: arrives Magenta from Jump 3! Jump off checkpoint switches to Cyan! Let's keep P5 neutral & P6 Magenta)
      // Wait: Jump 3 lands on neutral P4 in Magenta! Jump off P4 shifts to Cyan! So P5 = cyan, P6 = magenta, P7 = cyan, P8 = neutral.
      { x: 1555, y: 570, width: 230, height: 22, phase: 'cyan' },
      {
        x: 1900,
        y: 515,
        width: 170,
        height: 22,
        phase: 'magenta',
        movesTo: { y: 475, time: 1700 }
      },
      { x: 2180, y: 450, width: 260, height: 26 }
    ],
    spikes: [
      { x: 165, y: 622, width: 65, height: 18, phase: 'magenta' },
      { x: 510, y: 547, width: 65, height: 18, phase: 'cyan' },
      { x: 890, y: 467, width: 65, height: 18, phase: 'magenta' },
      { x: 1635, y: 552, width: 60, height: 18, phase: 'magenta' },
      { x: 0, y: 864, width: 2480, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Flow through the phantom spikes in HYPER coherence',
      labelFr: 'Traverse les piques fantômes en cohérence HYPER'
    },
    parTimeMs: 8200,
    parJumps: 6
  }),

  9: buildHandcraftedLevel(9, {
    width: 2600,
    height: 920,
    roomCameraMode: 'follow',
    archetype: 'no_jumping_allowed',
    discoveryBox: {
      enabled: true,
      mechanic: 'Zero-Jump Cryo & Bumper',
      hintSteps: [
        'Jumping flips phase and erases every Cyan floor!',
        'Slide smoothly off ledges — the bumper flies you over the chasm!'
      ]
    },
    explanations: [
      'Ten — Every platform is Cyan Cryo ice: pressing JUMP erases the entire course!',
      'Ski off the steps and hit the mid-air bumper with ZERO jumps to rocket into the exit.'
    ],
    player: { position: { x: 100, y: 128 } },
    door: { x: 2480, y: 784 },
    platforms: [
      // Cascade 1: 5 icy Cyan steps (85px horizontal gap, 75px drop -> effortless 0-jump glide at 350px/s)
      { x: 40, y: 160, width: 220, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 345, y: 235, width: 195, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 625, y: 310, width: 195, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 905, y: 385, width: 195, height: 22, phase: 'cyan', matterState: 'cryo' },
      // Launch lip right before bumper at x=1255
      { x: 1125, y: 460, width: 95, height: 22, phase: 'cyan', matterState: 'cryo' },
      // Cascade 2 across the 290px chasm via directional bumper (bumpers do NOT toggle phase!)
      { x: 1510, y: 500, width: 230, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1825, y: 585, width: 185, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 2040, y: 665, width: 145, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 2210, y: 740, width: 340, height: 26, phase: 'cyan', matterState: 'cryo' }
    ],
    directionalBumpers: [{ x: 1255, y: 432, radius: 26, angleDeg: -32, speed: 580 }],
    spikes: [
      { x: 380, y: 50, width: 120, height: 18 },
      { x: 940, y: 200, width: 120, height: 18 },
      { x: 1550, y: 290, width: 130, height: 18 },
      { x: 0, y: 904, width: 2600, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Glide and bumper-soar to the exit with ZERO jumps',
      labelFr: 'Glisse et envole-toi au bumper avec ZÉRO saut'
    },
    parTimeMs: 7000,
    parJumps: 0
  }),

  10: buildHandcraftedLevel(10, {
    width: 2660,
    height: 900,
    roomCameraMode: 'follow',
    noblePlayground: true,
    phaseTrigger: 'wall',
    archetype: 'synthwave_pinball',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wall-Phase Pinball',
      hintSteps: [
        'Jumping keeps phase — neon walls flip Cyan ↔ Magenta!',
        'Ride Plasma nets & bumpers freely with zero spikes'
      ]
    },
    explanations: [
      'Ketsu — Neon Noble Playground: jumping no longer shifts phase — walls flip the synthwave grid!',
      'Richochet off bumpers and Plasma pads in total freedom across Period 2.'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2530, y: 464 },
    platforms: [
      { x: 35, y: 680, width: 220, height: 26 },
      { x: 460, y: 585, width: 175, height: 22, phase: 'cyan' },
      { x: 800, y: 485, width: 175, height: 22, phase: 'cyan', matterState: 'cryo' },
      // Central pinball bounce tower -> bounces hero to Magenta upper track or skips cleanly
      { x: 1085, y: 230, width: 24, height: 230, kind: 'wall' },
      { x: 1140, y: 310, width: 185, height: 22, phase: 'magenta', matterState: 'cryo' },
      // Lower Plasma bounce path (if skipping high route or falling onto Plasma)
      { x: 1140, y: 575, width: 180, height: 24, phase: 'cyan', matterState: 'plasma' },
      { x: 1475, y: 455, width: 180, height: 22 },
      { x: 1825, y: 565, width: 180, height: 24, matterState: 'plasma' },
      { x: 2150, y: 455, width: 170, height: 22, matterState: 'cryo' },
      { x: 2360, y: 420, width: 260, height: 26 },
      // Continuous Plasma safety catch net
      { x: 0, y: 862, width: 2660, height: 28, matterState: 'plasma' },
      // Outer neon framing walls
      { x: 8, y: 380, width: 22, height: 300, kind: 'wall' },
      { x: 2605, y: 180, width: 24, height: 266, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 355, y: 615, radius: 24, angleDeg: -38, speed: 590 },
      { x: 700, y: 525, radius: 24, angleDeg: -38, speed: 580 },
      { x: 1030, y: 460, radius: 24, angleDeg: -34, speed: 570 },
      { x: 1730, y: 470, radius: 24, angleDeg: -36, speed: 580 },
      { x: 2400, y: 425, radius: 24, angleDeg: -34, speed: 560 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the synthwave pinball in HYPER coherence',
      labelFr: 'Termine le flipper synthwave en cohérence HYPER'
    },
    parTimeMs: 8400,
    parJumps: 6
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 3 — Effet Tunnel (Z = 11..14)
  // ---------------------------------------------------------------------------
  11: buildHandcraftedLevel(11, {
    width: 660,
    height: 640,
    roomCameraMode: 'fit',
    archetype: 'tunnel_chamber',
    discoveryBox: {
      enabled: true,
      mechanic: 'Quantum Tunneling (~|~)',
      hintSteps: [
        'Grab a ~|~ Tunnel orb and sprint into thin walls',
        'Phase straight through both opaque barriers!'
      ]
    },
    explanations: [
      'Ki — Opaque barriers cannot stop a quantized wavepacket carrying a Tunnel orb.',
      'Phase straight through two sealed laboratory chambers and past the phantom spike!'
    ],
    player: { position: { x: 75, y: 448 } },
    door: { x: 608, y: 524 },
    platforms: [
      // Sealed 3-chamber laboratory
      { x: 20, y: 480, width: 620, height: 26 },
      { x: 20, y: 200, width: 620, height: 24 },
      { x: 220, y: 224, width: 26, height: 256 },
      { x: 430, y: 224, width: 26, height: 256 }
    ],
    spikes: [{ x: 295, y: 462, width: 38, height: 18, phase: 'magenta' }],
    particles: [
      { x: 165, y: 446, type: 'tunnel' },
      { x: 375, y: 446, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 1,
      labelEn: 'Tunnel through both chambers in 1 jump or fewer',
      labelFr: 'Traverse les deux cloisons en 1 saut ou moins'
    },
    parTimeMs: 3600,
    parJumps: 0
  }),

  12: buildHandcraftedLevel(12, {
    width: 2520,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'momentum_conservation',
    discoveryBox: {
      enabled: true,
      mechanic: 'Tunnel + Supersonic Flow',
      hintSteps: [
        'Tunnel through walls without losing speed',
        'Hit the checkpoint bumper to breach mid-air!'
      ]
    },
    explanations: [
      'Shō — Quantum tunneling preserves 100% of your kinetic velocity vector on exit!',
      'Blast through Wall 1 at boosted speed, then ride the bumper to breach Wall 2 in flight!'
    ],
    player: { position: { x: 95, y: 428 } },
    door: { x: 2340, y: 524 },
    checkpoints: [{ x: 1430, y: 498 }],
    platforms: [
      { x: 35, y: 460, width: 260, height: 24, matterState: 'cryo' },
      { x: 410, y: 550, width: 510, height: 24, matterState: 'cryo' },
      // Barrier 1
      { x: 860, y: 0, width: 24, height: 550 },
      // Checkpoint terrace after 400px boosted jump
      { x: 1320, y: 530, width: 310, height: 24, matterState: 'cryo' },
      // Barrier 2 (mid-air breach off directional bumper!)
      { x: 1900, y: 140, width: 26, height: 460 },
      // Finale landing deck
      { x: 2100, y: 480, width: 350, height: 26 }
    ],
    directionalBumpers: [{ x: 1715, y: 495, radius: 24, angleDeg: -26, speed: 560 }],
    spikes: [{ x: 0, y: 844, width: 2520, height: 16 }],
    particles: [
      { x: 520, y: 514, type: 'speed' },
      { x: 740, y: 514, type: 'tunnel' },
      { x: 1580, y: 494, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Maintain momentum through both barriers in HYPER',
      labelFr: 'Garde ton élan à travers les deux murs en HYPER'
    },
    parTimeMs: 7600,
    parJumps: 4
  }),

  13: buildHandcraftedLevel(13, {
    width: 640,
    height: 1080,
    roomCameraMode: 'tower',
    archetype: 'vertical_dive_tunnel',
    discoveryBox: {
      enabled: true,
      mechanic: 'Vertical Dive-Tunnel (↓)',
      hintSteps: [
        'Grab ~|~ Tunnel, jump & press DOWN (↓) over thin ice',
        'Dive straight downward through both sealed floors!'
      ]
    },
    explanations: [
      'Ten — Horizontal passages are armored, but floors <= 40px yield to a vertical Dive!',
      'Jump above each icy hatch, press DOWN (↓) with a Tunnel charge, and drop into the core!'
    ],
    player: { position: { x: 155, y: 228 } },
    door: { x: 513, y: 984 },
    checkpoints: [{ x: 455, y: 568 }],
    platforms: [
      // Armored outer shaft walls (width 84 > 80 so horizontal tunnel never wastes a charge)
      { x: 0, y: 0, width: 84, height: 1080 },
      { x: 556, y: 0, width: 84, height: 1080 },
      // Deck 1 (y=260): impervious left (48px thick) + Dive-Tunnel Cryo hatch right (24px thin)
      { x: 84, y: 260, width: 226, height: 48 },
      { x: 310, y: 260, width: 246, height: 24, matterState: 'cryo' },
      // Deck 2 (y=600): impervious right (48px) + Dive-Tunnel Cryo hatch left (24px)
      { x: 310, y: 600, width: 246, height: 48 },
      { x: 84, y: 600, width: 226, height: 24, matterState: 'cryo' },
      // Deck 3 (y=940): solid bedrock + final horizontal tunnel gate
      { x: 84, y: 940, width: 472, height: 48 },
      { x: 330, y: 648, width: 26, height: 292 }
    ],
    spikes: [{ x: 325, y: 582, width: 34, height: 18 }],
    particles: [
      { x: 430, y: 224, type: 'tunnel' },
      { x: 195, y: 564, type: 'tunnel' },
      { x: 220, y: 904, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Dive through both decks in 4 jumps or fewer',
      labelFr: 'Traverse les deux étages en 4 sauts ou moins'
    },
    parTimeMs: 6800,
    parJumps: 3
  }),

  14: buildHandcraftedLevel(14, {
    width: 2480,
    height: 900,
    roomCameraMode: 'follow',
    archetype: 'silicon_circuit_tunnel',
    discoveryBox: {
      enabled: true,
      mechanic: 'Horizontal + Vertical Tunnel',
      hintSteps: [
        'Thick > 80px walls deflect horizontal tunneling',
        'Dive-Tunnel (↓) through the Cryo hatch at the dead-end!'
      ]
    },
    explanations: [
      'Ketsu — Combine horizontal breaches and vertical Dive-Tunnels in one silicon microchip!',
      'When the thick 100px wall blocks your path, dive downward onto the decay bus below!'
    ],
    player: { position: { x: 90, y: 228 } },
    door: { x: 2350, y: 524 },
    checkpoints: [{ x: 1000, y: 548 }],
    platforms: [
      // Upper Silicon Bus (impervious 48px floor except the 24px Cryo Dive-Tunnel hatch)
      { x: 30, y: 260, width: 830, height: 48 },
      { x: 20, y: 20, width: 1200, height: 24 },
      { x: 380, y: 44, width: 24, height: 216 },
      { x: 700, y: 44, width: 24, height: 216 },
      // Cryo Dive-Tunnel hatch before thick 100px dead-end wall
      { x: 860, y: 260, width: 260, height: 24, matterState: 'cryo' },
      { x: 1120, y: 44, width: 100, height: 240 },
      // Lower Silicon Bus + decay bridge + 2 final breaches
      { x: 860, y: 580, width: 320, height: 26 },
      { x: 1290, y: 560, width: 170, height: 22, decayMs: 650 },
      { x: 1550, y: 530, width: 240, height: 24 },
      { x: 1790, y: 260, width: 24, height: 294 },
      { x: 1820, y: 500, width: 290, height: 24 },
      { x: 2110, y: 220, width: 24, height: 304 },
      { x: 2140, y: 480, width: 300, height: 26 }
    ],
    spikes: [{ x: 0, y: 884, width: 2480, height: 16 }],
    particles: [
      { x: 250, y: 224, type: 'tunnel' },
      { x: 575, y: 224, type: 'tunnel' },
      { x: 985, y: 224, type: 'tunnel' },
      { x: 1665, y: 494, type: 'tunnel' },
      { x: 1970, y: 464, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Route the silicon circuit in 6 jumps or fewer',
      labelFr: 'Parcours la puce Silicium en 6 sauts ou moins'
    },
    parTimeMs: 9200,
    parJumps: 4
  }),

  // ---------------------------------------------------------------------------
  // QUATUOR 4 — Le Monde en Tore & Lasers BPM (Z = 15..18)
  // ---------------------------------------------------------------------------
  15: buildHandcraftedLevel(15, {
    width: 2260,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'rhythm_lasers',
    discoveryBox: {
      enabled: true,
      mechanic: 'BPM Rhythm Lasers',
      hintSteps: [
        'Lasers pulse on the synth beat (2 off, 2 on)',
        'Watch the bright telegraph flash and dash cleanly!'
      ]
    },
    explanations: [
      'Ki — Vertical energy beams synchronize cleanly with the soundtrack pulse.',
      'Read the 2-beat cadence, hit the bumper at mid-course, and surf past the finale beam!'
    ],
    player: { position: { x: 95, y: 568 } },
    door: { x: 2135, y: 484 },
    checkpoints: [{ x: 1120, y: 488 }],
    platforms: [
      { x: 35, y: 600, width: 360, height: 26 },
      { x: 525, y: 540, width: 410, height: 24 },
      { x: 1050, y: 520, width: 390, height: 24 },
      { x: 1595, y: 490, width: 210, height: 22, decayMs: 650 },
      { x: 1920, y: 440, width: 300, height: 26 }
    ],
    rhythmLasers: [
      {
        id: 'p_laser_1',
        x: 260,
        y: 420,
        width: 14,
        height: 180,
        periodBeats: 4,
        activeBeats: [0, 1]
      },
      {
        id: 'p_laser_2',
        x: 730,
        y: 360,
        width: 14,
        height: 180,
        periodBeats: 4,
        activeBeats: [2, 3]
      },
      {
        id: 'p_laser_3',
        x: 1290,
        y: 340,
        width: 14,
        height: 180,
        periodBeats: 4,
        activeBeats: [0, 1]
      },
      {
        id: 'p_laser_4',
        x: 2010,
        y: 260,
        width: 14,
        height: 180,
        periodBeats: 4,
        activeBeats: [2, 3]
      }
    ],
    directionalBumpers: [{ x: 1495, y: 485, radius: 24, angleDeg: -34, speed: 560 }],
    spikes: [{ x: 0, y: 824, width: 2260, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Ride the BPM metronome in HYPER coherence',
      labelFr: 'Danse avec les lasers BPM en cohérence HYPER'
    },
    parTimeMs: 8200,
    parJumps: 6
  }),

  16: buildHandcraftedLevel(16, {
    width: 660,
    height: 680,
    roomCameraMode: 'fit',
    screenWrap: 'horizontal',
    archetype: 'horizontal_torus_spiral',
    discoveryBox: {
      enabled: true,
      mechanic: 'Horizontal Torus Wrap',
      hintSteps: [
        'Exiting the right edge wraps seamlessly to the left edge',
        'Climb higher on each loop and watch the BPM laser!'
      ]
    },
    explanations: [
      'Shō — Space loops around itself: leap off the right frame to appear high on the left!',
      'Spiral up three toroidal tiers past the timed BPM beam.'
    ],
    player: { position: { x: 85, y: 528 } },
    door: { x: 556, y: 209 },
    platforms: [
      // Tier 1
      { x: 20, y: 560, width: 260, height: 24 },
      { x: 430, y: 500, width: 230, height: 24, matterState: 'cryo' },
      // Tier 2 (wrapped from right x=660 -> x=0)
      { x: 0, y: 400, width: 210, height: 22 },
      { x: 370, y: 330, width: 290, height: 22, matterState: 'cryo' },
      // Tier 3 (wrapped from right x=660 -> x=0)
      { x: 0, y: 225, width: 220, height: 22 },
      { x: 350, y: 165, width: 250, height: 24 }
    ],
    rhythmLasers: [
      {
        id: 's_laser_1',
        x: 485,
        y: 205,
        width: 14,
        height: 125,
        periodBeats: 4,
        activeBeats: [2, 3]
      }
    ],
    spikes: [{ x: 0, y: 664, width: 660, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Loop up all 3 torus tiers in 6 jumps or fewer',
      labelFr: 'Boucle les 3 étages toriques en 6 sauts ou moins'
    },
    parTimeMs: 6500,
    parJumps: 5
  }),

  17: buildHandcraftedLevel(17, {
    width: 660,
    height: 640,
    roomCameraMode: 'fit',
    screenWrap: 'horizontal',
    archetype: 'torus_backdoor_twist',
    discoveryBox: {
      enabled: true,
      mechanic: 'Think Around the Torus',
      hintSteps: [
        'The right corridor hides a sealed vault behind lasers & spikes...',
        'Look behind you — which side of the room wraps wide open?'
      ]
    },
    explanations: [
      'Ten — Ahead lies a spiked BPM gauntlet ending in a solid, impenetrable steel vault.',
      'Turn LEFT off the edge of the screen to stroll through the back door in zero jumps!'
    ],
    player: { position: { x: 135, y: 468 } },
    door: { x: 623, y: 544 },
    platforms: [
      { x: 0, y: 500, width: 660, height: 26 },
      // Sealed front wall + roof of the vault (completely open on the right screen-wrap edge!)
      { x: 490, y: 270, width: 26, height: 230 },
      { x: 490, y: 270, width: 170, height: 24 }
    ],
    rhythmLasers: [
      {
        id: 'cl_laser_1',
        x: 290,
        y: 294,
        width: 14,
        height: 206,
        periodBeats: 2,
        activeBeats: [0]
      },
      { id: 'cl_laser_2', x: 410, y: 294, width: 14, height: 206, periodBeats: 2, activeBeats: [1] }
    ],
    spikes: [
      { x: 235, y: 482, width: 42, height: 18 },
      { x: 345, y: 482, width: 42, height: 18 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Slip through the backdoor torus in ZERO jumps',
      labelFr: 'Entre par la porte arrière du tore en ZÉRO saut'
    },
    parTimeMs: 2600,
    parJumps: 0
  }),

  18: buildHandcraftedLevel(18, {
    width: 660,
    height: 740,
    roomCameraMode: 'fit',
    screenWrap: 'vertical',
    noblePlayground: true,
    archetype: 'infinite_drop_icebreaker',
    discoveryBox: {
      enabled: true,
      mechanic: 'Vertical Torus & Icebreaker',
      hintSteps: [
        'Drop down the open central abyss to loop from bottom to top',
        'Build terminal fall speed or Dive (↓) to shatter all 3 Cryo slabs!'
      ]
    },
    explanations: [
      'Ketsu — Argon Vertical Torus Noble Playground: zero spikes, infinite terminal drop!',
      'Loop through the open sky abyss, then smash all 3 cracked icebreaker vaults in sequence!'
    ],
    player: { position: { x: 85, y: 118 } },
    door: { x: 588, y: 694 },
    platforms: [
      // Upper-left launch Cryo shelf
      { x: 20, y: 150, width: 170, height: 24, matterState: 'cryo' },
      // Left comfort Gas updraft column
      { x: 30, y: 210, width: 110, height: 340, matterState: 'gas' },
      // 3 Stacked Icebreaker slabs (crackedMinVy: 600 shatters both in vertical-wrap freefall AND via Dive!)
      {
        x: 410,
        y: 120,
        width: 215,
        height: 22,
        cracked: true,
        crackedMinVy: 600,
        matterState: 'cryo'
      },
      {
        x: 410,
        y: 295,
        width: 215,
        height: 22,
        cracked: true,
        crackedMinVy: 600,
        matterState: 'cryo'
      },
      {
        x: 410,
        y: 470,
        width: 215,
        height: 22,
        cracked: true,
        crackedMinVy: 600,
        matterState: 'cryo'
      },
      // Vault wall preventing horizontal entry into the bottom chamber without breaking Slab 3
      { x: 388, y: 470, width: 22, height: 206 },
      { x: 410, y: 650, width: 230, height: 26, matterState: 'cryo' }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Shatter the 3 ice vaults with ZERO jumps',
      labelFr: 'Brise les 3 dalles de glace avec ZÉRO saut'
    },
    parTimeMs: 5500,
    parJumps: 0
  })
};
