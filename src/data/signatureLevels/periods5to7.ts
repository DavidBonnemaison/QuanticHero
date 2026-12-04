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
 * 15 handcrafted high-speed 3-act horizontal/diagonal momentum signature levels
 * covering Periods 5 to 7 (Z = 37..118).
 */
export const PERIODS_5_TO_7_SIGNATURE_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // PERIOD 5 — Smart Archetypes & Anti-Particule (Z = 37..54)
  // ---------------------------------------------------------------------------
  40: buildSignatureLevel(40, {
    width: 2750,
    height: 920,
    roomCameraMode: 'follow',
    archetype: 'living_floor',
    discoveryBox: {
      enabled: true,
      mechanic: 'Entangled Living Floor',
      hintSteps: ['Alpha (+g) & Beta (-g) move synced', 'Guide both twins to dual portals']
    },
    explanations: [
      'Living Floor: Alpha (+g) and Beta (-g) sprint across 9 mirrored peaks & valleys!',
      'Keep both twins synchronized across Cryo slides and tight gaps into the dual portals.'
    ],
    player: { position: { x: 110, y: 728 } },
    door: { x: 2580, y: 730 },
    entanglement: {
      mode: 'inverted_gravity',
      betaSpawn: { x: 110, y: 192 },
      allowHeroCollision: true,
      portalMode: 'dual',
      betaDoor: { x: 2580, y: 190 }
    },
    platforms: [
      // Lower floor for Alpha (+g) — 9 undulating platforms
      { x: 40, y: 760, width: 220, height: 26 },
      { x: 390, y: 695, width: 165, height: 26 },
      { x: 690, y: 625, width: 170, height: 26, matterState: 'cryo' },
      { x: 995, y: 565, width: 165, height: 26 },
      { x: 1300, y: 650, width: 165, height: 26 },
      { x: 1605, y: 725, width: 175, height: 26, matterState: 'cryo' },
      { x: 1915, y: 645, width: 165, height: 26 },
      { x: 2215, y: 710, width: 160, height: 26 },
      { x: 2475, y: 760, width: 220, height: 26 },
      // Upper mirrored ceiling for Beta (-g): y' = 920 - y - h
      { x: 40, y: 134, width: 220, height: 26 },
      { x: 390, y: 199, width: 165, height: 26 },
      { x: 690, y: 269, width: 170, height: 26, matterState: 'cryo' },
      { x: 995, y: 329, width: 165, height: 26 },
      { x: 1300, y: 244, width: 165, height: 26 },
      { x: 1605, y: 169, width: 175, height: 26, matterState: 'cryo' },
      { x: 1915, y: 249, width: 165, height: 26 },
      { x: 2215, y: 184, width: 160, height: 26 },
      { x: 2475, y: 134, width: 220, height: 26 }
    ],
    spikes: [
      { x: 320, y: 904, width: 2100, height: 16 },
      { x: 320, y: 0, width: 2100, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 9,
      labelEn: 'Cross the living corridor in 9 jumps or fewer',
      labelFr: 'Traverse le couloir vivant en 9 sauts ou moins'
    },
    parTimeMs: 9100,
    parJumps: 8
  }),

  42: buildSignatureLevel(42, {
    width: 2750,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'phase_remote',
    explanations: [
      'Phase Remote: grab Duplicate, climb the alternating Cyan ↔ Magenta peak, and lock the plate!',
      'Blaze across the final phased spans straight through the unlocked Molybdenum gate.'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2580, y: 510 },
    platforms: [
      // Act 1: Clone pickup + rising phase sprint
      { x: 40, y: 680, width: 245, height: 26 },
      { x: 405, y: 605, width: 155, height: 22, phase: 'magenta' },
      { x: 685, y: 525, width: 155, height: 22, phase: 'cyan' },
      { x: 965, y: 445, width: 155, height: 22, phase: 'magenta' },
      // Act 2: Plunge onto solid lock terrace for plate-mo-1
      { x: 1255, y: 550, width: 230, height: 24 },
      { x: 1610, y: 500, width: 150, height: 22, phase: 'cyan' },
      { x: 1885, y: 540, width: 150, height: 22, phase: 'magenta' },
      // Act 3: Final gated runway
      { x: 2155, y: 540, width: 530, height: 26 },
      { x: 16, y: 420, width: 22, height: 260, kind: 'wall' },
      { x: 2704, y: 280, width: 22, height: 260, kind: 'wall' }
    ],
    gates: [{ id: 'gate-mo-1', x: 2350, y: 0, width: 24, height: 540 }],
    pressurePlates: [
      {
        id: 'plate-mo-1',
        x: 1330,
        y: 534,
        width: 84,
        height: 16,
        targetGateId: 'gate-mo-1',
        requireLock: true
      }
    ],
    spikes: [
      { x: 2215, y: 522, width: 44, height: 18 },
      { x: 0, y: 844, width: 2750, height: 16 }
    ],
    particles: [{ x: 205, y: 646, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 4,
      labelEn: 'Remote-switch through the gauntlet in 4 switches or fewer',
      labelFr: 'Télécommande la phase en 4 bascules ou moins'
    },
    parTimeMs: 9000,
    parJumps: 7
  }),

  47: buildSignatureLevel(47, {
    width: 3050,
    height: 860,
    roomCameraMode: 'follow',
    cosmicClone: { delayMs: 1500, startAfterMs: 600 },
    archetype: 'antimatter_pursuit',
    discoveryBox: {
      enabled: true,
      mechanic: 'Antimatter Cosmic Clone',
      hintSteps: ['Antimatter clone trails 1.5s back', 'Grab Speed & clear voids — run!']
    },
    explanations: [
      'Your Antimatter Cosmic Clone traces your exact path 1.5s behind — stopping is fatal!',
      'Grab Speed orbs, clear the 475px speed chasm, and vault decaying bridges at top speed!'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 2880, y: 450 },
    checkpoints: [{ x: 1620, y: 508 }],
    platforms: [
      // Act 1: Speed pickup + 475px slight-rise speed chasm (impossible without Speed!)
      { x: 40, y: 660, width: 250, height: 26 },
      { x: 765, y: 625, width: 175, height: 22, matterState: 'cryo' },
      { x: 1095, y: 545, width: 160, height: 22, decayMs: 580 },
      // Act 2: Mid checkpoint + Speed orb 2
      { x: 1410, y: 540, width: 320, height: 24 },
      { x: 1895, y: 465, width: 160, height: 22, decayMs: 560 },
      { x: 2210, y: 560, width: 165, height: 22, matterState: 'cryo' },
      // Act 3: Final sprint climb
      { x: 2515, y: 485, width: 150, height: 22 },
      { x: 2770, y: 480, width: 220, height: 26 },
      { x: 16, y: 400, width: 22, height: 260, kind: 'wall' },
      { x: 3006, y: 220, width: 22, height: 260, kind: 'wall' }
    ],
    spikes: [
      { x: 2265, y: 542, width: 42, height: 18 },
      { x: 0, y: 844, width: 3050, height: 16 }
    ],
    particles: [
      { x: 215, y: 626, type: 'speed' },
      { x: 1615, y: 506, type: 'speed' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Outrun the antimatter clone in HYPER coherence',
      labelFr: 'Sème ton clone d’antimatière en cohérence HYPER'
    },
    parTimeMs: 8800,
    parJumps: 7
  }),

  50: buildSignatureLevel(50, {
    width: 3200,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'broglie_wave_bridge',
    discoveryBox: {
      enabled: true,
      mechanic: 'De Broglie Wave Bridge',
      hintSteps: ['Grab Condense before giant voids', 'Tap [⚡] mid-air to build bridges']
    },
    explanations: [
      'Collect Condense orbs and trigger [⚡] (◈) to crystallize mid-air wave bridges!',
      'Clear TWO massive 485px Tin chasms and undulating Cryo stepping ledges at full speed.'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 3030, y: 470 },
    checkpoints: [{ x: 1460, y: 508 }],
    platforms: [
      // Act 1: Giant 485px chasm 1 (impossible without Condense!)
      { x: 40, y: 660, width: 250, height: 26 },
      { x: 775, y: 620, width: 180, height: 22, matterState: 'cryo' },
      { x: 1095, y: 545, width: 160, height: 22 },
      // Act 2: Mid checkpoint + Condense orb 2 -> Giant 485px chasm 2
      { x: 1380, y: 540, width: 250, height: 24 },
      { x: 2115, y: 520, width: 175, height: 22, matterState: 'cryo' },
      // Act 3: Decay hop + climb + portal sprint
      { x: 2425, y: 560, width: 150, height: 22, decayMs: 620 },
      { x: 2690, y: 505, width: 145, height: 22 },
      { x: 2930, y: 500, width: 210, height: 26 },
      { x: 16, y: 400, width: 22, height: 260, kind: 'wall' },
      { x: 3156, y: 240, width: 22, height: 260, kind: 'wall' }
    ],
    spikes: [{ x: 0, y: 844, width: 3200, height: 16 }],
    particles: [
      { x: 215, y: 626, type: 'condense' },
      { x: 1555, y: 506, type: 'condense' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 11,
      labelEn: 'Cross the wave chasms in 11 jumps or fewer',
      labelFr: 'Franchis les gouffres d’onde en 11 sauts ou moins'
    },
    parTimeMs: 10000,
    parJumps: 9
  }),

  54: buildSignatureLevel(54, {
    width: 3100,
    height: 900,
    roomCameraMode: 'follow',
    noblePlayground: true,
    archetype: 'plasma_bumper_symphony',
    explanations: [
      'Xenon Noble Playground: zero spikes, Plasma trampolines, 45° Bumpers & Gravity Wells!',
      'Ride the neon skyway rollercoaster in one breathless high-speed symphony.'
    ],
    player: { position: { x: 100, y: 668 } },
    door: { x: 2930, y: 440 },
    platforms: [
      { x: 40, y: 700, width: 230, height: 26 },
      { x: 465, y: 615, width: 165, height: 24, matterState: 'plasma' },
      { x: 845, y: 480, width: 175, height: 22, matterState: 'cryo' },
      { x: 1235, y: 600, width: 165, height: 24, matterState: 'plasma' },
      { x: 1630, y: 465, width: 175, height: 22 },
      { x: 2020, y: 580, width: 165, height: 24, matterState: 'plasma' },
      { x: 2415, y: 485, width: 170, height: 22, matterState: 'cryo' },
      { x: 2770, y: 470, width: 260, height: 26 },
      // Gas updraft columns
      { x: 1065, y: 310, width: 110, height: 250, matterState: 'gas' },
      { x: 1850, y: 290, width: 110, height: 250, matterState: 'gas' },
      { x: 3052, y: 210, width: 22, height: 270, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 365, y: 635, radius: 24, angleDeg: -38, speed: 580 },
      { x: 1140, y: 495, radius: 24, angleDeg: -34, speed: 580 },
      { x: 1930, y: 485, radius: 24, angleDeg: -36, speed: 590 },
      { x: 2685, y: 455, radius: 24, angleDeg: -35, speed: 580 }
    ],
    gravityWells: [
      { x: 745, y: 410, radius: 150, strength: 860, polarity: 'attract' },
      { x: 1525, y: 560, radius: 145, strength: 900, polarity: 'repel' },
      { x: 2310, y: 420, radius: 150, strength: 860, polarity: 'attract' }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Complete the Xenon symphony in HYPER coherence',
      labelFr: 'Termine la symphonie Xénon en cohérence HYPER'
    },
    parTimeMs: 9600,
    parJumps: 7
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 6 — Trous de Ver, Métronome & Mercure (Z = 55..86)
  // ---------------------------------------------------------------------------
  55: buildSignatureLevel(55, {
    width: 2800,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'perpetual_metronome',
    explanations: [
      'Perpetual Metronome: chain 650 ms decaying bridges at full sprint and lock the gate!',
      'Zero hesitation — every half-life platform crumbles right behind your heels.'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2630, y: 490 },
    platforms: [
      // Act 1: Clone pickup + rapid decay ascent
      { x: 40, y: 680, width: 240, height: 26 },
      { x: 410, y: 605, width: 155, height: 22, decayMs: 650 },
      { x: 695, y: 530, width: 155, height: 22, decayMs: 600 },
      { x: 980, y: 455, width: 155, height: 22, decayMs: 650 },
      // Act 2: Plunge onto Cesium plate terrace
      { x: 1275, y: 550, width: 230, height: 24 },
      { x: 1635, y: 515, width: 155, height: 22, decayMs: 650 },
      { x: 1920, y: 525, width: 155, height: 22, decayMs: 600 },
      // Act 3: Gated finish sprint
      { x: 2205, y: 520, width: 530, height: 26 },
      { x: 16, y: 420, width: 22, height: 260, kind: 'wall' },
      { x: 2754, y: 260, width: 22, height: 260, kind: 'wall' }
    ],
    gates: [{ id: 'gate-cs-1', x: 2420, y: 0, width: 24, height: 520 }],
    pressurePlates: [
      {
        id: 'plate-cs-1',
        x: 1350,
        y: 534,
        width: 84,
        height: 16,
        targetGateId: 'gate-cs-1',
        requireLock: true
      }
    ],
    spikes: [
      { x: 2265, y: 502, width: 44, height: 18 },
      { x: 0, y: 844, width: 2800, height: 16 }
    ],
    particles: [{ x: 205, y: 646, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_switches',
      target: 2,
      labelEn: 'Run the metronome with 2 clone switches or fewer',
      labelFr: 'Active le métronome en 2 bascules ou moins'
    },
    parTimeMs: 9000,
    parJumps: 7
  }),

  68: buildSignatureLevel(68, {
    width: 2950,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'midair_assist',
    explanations: [
      'Assist Pass: race across decaying & moving bridges and lock the auto-switch plate!',
      'Surge straight through the unlocked full-height gate over the Erbium spike hurdles.'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2780, y: 490 },
    platforms: [
      // Act 1: Clone pickup + elevated climb
      { x: 40, y: 680, width: 245, height: 26 },
      { x: 420, y: 600, width: 160, height: 22, decayMs: 620 },
      { x: 715, y: 520, width: 160, height: 22 },
      {
        x: 1010,
        y: 470,
        width: 150,
        height: 22,
        movesTo: { y: 440, time: 1700 }
      },
      // Act 2: Plunge onto auto-switch plate terrace
      { x: 1300, y: 550, width: 240, height: 24 },
      { x: 1675, y: 515, width: 155, height: 22, decayMs: 620 },
      { x: 1960, y: 480, width: 150, height: 22, matterState: 'cryo' },
      // Act 3: Gated sprint finish
      { x: 2240, y: 520, width: 640, height: 26 },
      { x: 16, y: 420, width: 22, height: 260, kind: 'wall' },
      { x: 2904, y: 260, width: 22, height: 260, kind: 'wall' }
    ],
    gates: [{ id: 'gate-er-1', x: 2530, y: 0, width: 24, height: 520 }],
    pressurePlates: [
      {
        id: 'plate-er-1',
        x: 1380,
        y: 534,
        width: 84,
        height: 16,
        targetGateId: 'gate-er-1',
        requireLock: true,
        autoSwitchOnTrigger: true
      }
    ],
    spikes: [{ x: 0, y: 844, width: 2950, height: 16 }],
    particles: [{ x: 205, y: 646, type: 'duplicate' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 8,
      labelEn: 'Complete the assist pass in 8 jumps or fewer',
      labelFr: 'Réussis la passe décisive en 8 sauts ou moins'
    },
    parTimeMs: 9200,
    parJumps: 7
  }),

  74: buildSignatureLevel(74, {
    width: 3350,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'gravitational_cannon',
    discoveryBox: {
      enabled: true,
      mechanic: 'Wormhole Cannons',
      hintSteps: ['Enter Wormholes to warp voids', 'Your momentum carries on exit']
    },
    explanations: [
      'Gravitational Cannon: warp through THREE paired Wormholes to conserve full velocity!',
      'Chain Cryo speedways, vertical drops, and 500px+ warp leaps into the Tungsten portal.'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 3180, y: 460 },
    platforms: [
      // Act 1: Cryo climb into Wormhole 1
      { x: 40, y: 660, width: 220, height: 26, matterState: 'cryo' },
      { x: 385, y: 580, width: 155, height: 22, matterState: 'cryo' },
      { x: 665, y: 505, width: 205, height: 22, matterState: 'cryo' },
      // Wormhole 1 warps across 520px chasm -> high plunge + decay hop
      { x: 1385, y: 440, width: 185, height: 24, matterState: 'cryo' },
      { x: 1690, y: 510, width: 145, height: 22, decayMs: 650 },
      { x: 1955, y: 575, width: 205, height: 22 },
      // Wormhole 2 warps across 350px+ chasm
      { x: 2510, y: 530, width: 190, height: 24, matterState: 'cryo' },
      // Wormhole 3 warps to final sprint summit
      { x: 2960, y: 490, width: 320, height: 26 },
      { x: 16, y: 400, width: 22, height: 260, kind: 'wall' },
      { x: 3302, y: 230, width: 22, height: 260, kind: 'wall' }
    ],
    wormholes: [
      {
        id: 'wh-w-1',
        inX: 860,
        inY: 460,
        inNormalAngleDeg: 180,
        outX: 1425,
        outY: 395,
        outNormalAngleDeg: 0,
        color: '#38bdf8'
      },
      {
        id: 'wh-w-2',
        inX: 2150,
        inY: 530,
        inNormalAngleDeg: 180,
        outX: 2545,
        outY: 485,
        outNormalAngleDeg: 0,
        color: '#f59e0b'
      },
      {
        id: 'wh-w-3',
        inX: 2690,
        inY: 485,
        inNormalAngleDeg: 180,
        outX: 2995,
        outY: 445,
        outNormalAngleDeg: 0,
        color: '#a855f7'
      }
    ],
    spikes: [{ x: 0, y: 864, width: 3350, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 6,
      labelEn: 'Fire all 3 wormhole cannons in 6 jumps or fewer',
      labelFr: 'Déclenche les 3 canons à trous de ver en 6 sauts'
    },
    parTimeMs: 8400,
    parJumps: 4
  }),

  79: buildSignatureLevel(79, {
    width: 2950,
    height: 860,
    roomCameraMode: 'follow',
    timeLoop: { cycleMs: 9000, maxEchoes: 2 },
    archetype: 'cooperative_echo',
    discoveryBox: {
      enabled: true,
      mechanic: 'Chrono-Loop Echo',
      hintSteps: ['Hit plate to open golden gate', 'Press [⚡] to loop a helper Echo']
    },
    explanations: [
      'Chrono-Loop: climb the golden ledges, hit the plate, and surge through the gate!',
      'Press [⚡] (⟲) anytime to loop an Echo that holds the route open for you.'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2780, y: 490 },
    platforms: [
      // Act 1: Golden ascent
      { x: 40, y: 680, width: 225, height: 26 },
      { x: 400, y: 600, width: 165, height: 22 },
      { x: 700, y: 520, width: 160, height: 22, decayMs: 650 },
      { x: 995, y: 445, width: 160, height: 22 },
      // Act 2: Plunge onto plate terrace
      { x: 1295, y: 550, width: 250, height: 24 },
      {
        x: 1680,
        y: 525,
        width: 150,
        height: 22,
        movesTo: { y: 495, time: 1800 }
      },
      { x: 1965, y: 485, width: 150, height: 22, decayMs: 650 },
      // Act 3: Gated sprint finish
      { x: 2245, y: 520, width: 640, height: 26 },
      { x: 16, y: 420, width: 22, height: 260, kind: 'wall' },
      { x: 2904, y: 260, width: 22, height: 260, kind: 'wall' }
    ],
    gates: [{ id: 'gate-au-1', x: 2530, y: 0, width: 24, height: 520 }],
    pressurePlates: [
      {
        id: 'plate-au-1',
        x: 1380,
        y: 534,
        width: 84,
        height: 16,
        targetGateId: 'gate-au-1'
      }
    ],
    spikes: [{ x: 0, y: 844, width: 2950, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Solve the cooperative echo in 1 loop or fewer',
      labelFr: 'Résous l’écho coopératif en 1 boucle ou moins'
    },
    parTimeMs: 9200,
    parJumps: 7
  }),

  80: buildSignatureLevel(80, {
    width: 3200,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'mercury_portals_tower',
    explanations: [
      'Skim 4 Liquid Mercury basins and warp through 4 linked Wormhole pairs!',
      'Grab Time Dilation orbs to thread every portal trajectory at blistering speed.'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 3030, y: 450 },
    checkpoints: [
      { x: 1060, y: 488 },
      { x: 2040, y: 518 }
    ],
    platforms: [
      // Act 1: Liquid -> Wormhole 1 -> High Checkpoint 1
      { x: 40, y: 660, width: 220, height: 26 },
      { x: 390, y: 615, width: 180, height: 48, matterState: 'liquid' },
      { x: 960, y: 520, width: 220, height: 24 },
      // Act 2: Plunge Liquid -> Wormhole 2 -> Checkpoint 2
      { x: 1315, y: 605, width: 180, height: 48, matterState: 'liquid' },
      { x: 1940, y: 550, width: 220, height: 24 },
      // Act 3: Liquid -> Wormhole 3 -> Liquid -> Wormhole 4 -> Portal
      { x: 2295, y: 510, width: 175, height: 48, matterState: 'liquid' },
      { x: 2645, y: 540, width: 175, height: 46, matterState: 'liquid' },
      { x: 2920, y: 480, width: 220, height: 26 },
      { x: 16, y: 400, width: 22, height: 260, kind: 'wall' },
      { x: 3156, y: 220, width: 22, height: 260, kind: 'wall' }
    ],
    wormholes: [
      {
        id: 'wh-hg-1',
        inX: 565,
        inY: 575,
        inNormalAngleDeg: 180,
        outX: 990,
        outY: 475,
        outNormalAngleDeg: 0,
        color: '#22d3ee'
      },
      {
        id: 'wh-hg-2',
        inX: 1490,
        inY: 565,
        inNormalAngleDeg: 180,
        outX: 1970,
        outY: 505,
        outNormalAngleDeg: 0,
        color: '#a855f7'
      },
      {
        id: 'wh-hg-3',
        inX: 2465,
        inY: 470,
        inNormalAngleDeg: 180,
        outX: 2675,
        outY: 495,
        outNormalAngleDeg: 0,
        color: '#34d399'
      },
      {
        id: 'wh-hg-4',
        inX: 2815,
        inY: 500,
        inNormalAngleDeg: 180,
        outX: 2950,
        outY: 435,
        outNormalAngleDeg: 0,
        color: '#f43f5e'
      }
    ],
    spikes: [{ x: 0, y: 864, width: 3200, height: 16 }],
    particles: [
      { x: 480, y: 581, type: 'timeDilation' },
      { x: 1405, y: 571, type: 'timeDilation' },
      { x: 2380, y: 476, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Conquer all 4 Mercury portals in HYPER coherence',
      labelFr: 'Dompte les 4 portails de Mercure en cohérence HYPER'
    },
    parTimeMs: 9200,
    parJumps: 6
  }),

  86: buildSignatureLevel(86, {
    width: 2950,
    height: 860,
    roomCameraMode: 'follow',
    noblePlayground: true,
    timeLoop: { cycleMs: 9500, maxEchoes: 2 },
    archetype: 'temporal_relay',
    explanations: [
      'Radon Noble Playground: zero spikes, Chrono-Loop + Time Dilation rollercoaster!',
      'Trigger Time Dilation and bumpers to blitz across 8 undulating 350 ms decay bridges!'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 2780, y: 470 },
    platforms: [
      { x: 40, y: 660, width: 240, height: 26 },
      { x: 410, y: 590, width: 150, height: 20, decayMs: 350 },
      { x: 690, y: 520, width: 150, height: 20, decayMs: 350 },
      { x: 970, y: 450, width: 150, height: 20, decayMs: 350 },
      { x: 1260, y: 545, width: 155, height: 20, decayMs: 350 },
      { x: 1550, y: 625, width: 155, height: 20, decayMs: 350 },
      { x: 1840, y: 540, width: 150, height: 20, decayMs: 350 },
      { x: 2125, y: 465, width: 150, height: 20, decayMs: 350 },
      { x: 2410, y: 510, width: 150, height: 20, decayMs: 350 },
      { x: 2670, y: 500, width: 220, height: 26 },
      { x: 2906, y: 240, width: 22, height: 260, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 1185, y: 460, radius: 22, angleDeg: -30, speed: 540 },
      { x: 1765, y: 560, radius: 22, angleDeg: -36, speed: 550 }
    ],
    spikes: [],
    particles: [
      { x: 215, y: 626, type: 'timeDilation' },
      { x: 1335, y: 511, type: 'timeDilation' },
      { x: 2195, y: 431, type: 'timeDilation' }
    ],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Cross the temporal relay in 1 loop or fewer',
      labelFr: 'Franchis le relais temporel en 1 boucle ou moins'
    },
    parTimeMs: 9200,
    parJumps: 9
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 7 — Schrödinger, Tentation Inversée & Apothéose (Z = 87..118)
  // ---------------------------------------------------------------------------
  88: buildSignatureLevel(88, {
    width: 2800,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'conservation_cage',
    discoveryBox: {
      enabled: true,
      mechanic: 'Conservation Cage',
      hintSteps: ['DO NOT touch overhead bait orbs!', 'Stay low to keep the cage open']
    },
    explanations: [
      'Conservation Cage: DO NOT touch the 5 tempting overhead bait orbs!',
      'Thread the low-arc undulating gauntlet to keep the golden portal cage open.'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 2630, y: 490 },
    platforms: [
      { x: 40, y: 660, width: 230, height: 26 },
      { x: 400, y: 600, width: 175, height: 22 },
      { x: 710, y: 540, width: 175, height: 22 },
      { x: 1025, y: 605, width: 175, height: 22, matterState: 'cryo' },
      { x: 1340, y: 540, width: 175, height: 22 },
      { x: 1655, y: 480, width: 175, height: 22 },
      { x: 1970, y: 550, width: 175, height: 22, decayMs: 650 },
      { x: 2275, y: 520, width: 460, height: 26 },
      // Ephemeral golden cage walls around portal
      { x: 2515, y: 390, width: 20, height: 130, ephemeral: true },
      { x: 2515, y: 390, width: 170, height: 20, ephemeral: true },
      { x: 2754, y: 260, width: 22, height: 260, kind: 'wall' }
    ],
    spikes: [{ x: 0, y: 844, width: 2800, height: 16 }],
    // Bait orbs placed high above the safe low-arc path
    particles: [
      { x: 485, y: 405, type: 'speed', restoresEphemeral: true },
      { x: 795, y: 345, type: 'lowGravity', restoresEphemeral: true },
      { x: 1110, y: 410, type: 'speed', restoresEphemeral: true },
      { x: 1425, y: 345, type: 'lowGravity', restoresEphemeral: true },
      { x: 1740, y: 285, type: 'speed', restoresEphemeral: true }
    ],
    quantumChallenge: {
      kind: 'no_particles',
      labelEn: 'Reach the portal without touching any bait orb',
      labelFr: 'Atteins le portail sans toucher aucun orbe'
    },
    parTimeMs: 9000,
    parJumps: 7
  }),

  92: buildSignatureLevel(92, {
    width: 2850,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'blind_lighthouse',
    discoveryBox: {
      enabled: true,
      mechanic: 'Observer & Superposition',
      hintSteps: ['Beam spikes kill when swept', 'Press [⚡] to lock exit bridges']
    },
    explanations: [
      'Twin Observer Beams sweep superposed spikes across an undulating Uranium gauntlet!',
      'Press [⚡] (◉) to observe and lock the superposed exit bridges before the portal.'
    ],
    player: { position: { x: 100, y: 628 } },
    door: { x: 2680, y: 500 },
    observerBeams: [
      { x: 840, y: 310, sweepAngleDeg: 180, speedDegPerSec: 46, range: 490 },
      { x: 1920, y: 300, sweepAngleDeg: 180, speedDegPerSec: -42, range: 500 }
    ],
    platforms: [
      { x: 40, y: 660, width: 240, height: 26 },
      { x: 410, y: 590, width: 250, height: 22 },
      { x: 790, y: 520, width: 250, height: 22 },
      { x: 1170, y: 585, width: 250, height: 22 },
      // Superposed bridge 1
      {
        x: 1550,
        y: 545,
        width: 175,
        height: 22,
        superposition: {
          altX: 1550,
          altY: 430,
          periodMs: 2800,
          lockDurationMs: 3200
        }
      },
      { x: 1855, y: 530, width: 240, height: 22 },
      // Superposed bridge 2 right before the goal
      {
        x: 2225,
        y: 530,
        width: 175,
        height: 22,
        superposition: {
          altX: 2225,
          altY: 420,
          periodMs: 2600,
          lockDurationMs: 3200
        }
      },
      { x: 2525, y: 530, width: 265, height: 26 },
      { x: 16, y: 400, width: 22, height: 260, kind: 'wall' },
      { x: 2804, y: 270, width: 22, height: 260, kind: 'wall' }
    ],
    spikes: [
      {
        x: 590,
        y: 572,
        width: 44,
        height: 18,
        superposition: { altX: 590, altY: 435, periodMs: 2600, lockDurationMs: 2800 }
      },
      {
        x: 970,
        y: 502,
        width: 44,
        height: 18,
        superposition: { altX: 970, altY: 375, periodMs: 2400, lockDurationMs: 2800 }
      },
      {
        x: 1350,
        y: 567,
        width: 44,
        height: 18,
        superposition: { altX: 1350, altY: 435, periodMs: 2500, lockDurationMs: 2800 }
      },
      {
        x: 1935,
        y: 512,
        width: 40,
        height: 18,
        superposition: { altX: 1935, altY: 385, periodMs: 2400, lockDurationMs: 2800 }
      },
      { x: 0, y: 844, width: 2850, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_observations',
      target: 2,
      labelEn: 'Freeze the bridges in 2 observations or fewer',
      labelFr: 'Fige les ponts en 2 observations ou moins'
    },
    parTimeMs: 9200,
    parJumps: 7
  }),

  100: buildSignatureLevel(100, {
    width: 2850,
    height: 880,
    roomCameraMode: 'follow',
    timeLoop: { cycleMs: 8500, maxEchoes: 2 },
    surfableGhost: true,
    archetype: 'temporal_surf',
    explanations: [
      'Temporal Surf: record a jump arc in Loop 1, then press [⚡] (⟲) to surf your own Echo!',
      'Or chain full-speed bumper launches, decaying ledges, and plunges across Fermium!'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 2680, y: 400 },
    platforms: [
      { x: 40, y: 680, width: 220, height: 26 },
      { x: 400, y: 600, width: 160, height: 22 },
      { x: 695, y: 515, width: 160, height: 22, decayMs: 620 },
      { x: 990, y: 430, width: 165, height: 22, matterState: 'cryo' },
      { x: 1315, y: 545, width: 165, height: 22 },
      { x: 1630, y: 625, width: 165, height: 22, decayMs: 600 },
      { x: 1965, y: 515, width: 165, height: 22 },
      { x: 2265, y: 445, width: 155, height: 22, matterState: 'cryo' },
      { x: 2540, y: 430, width: 250, height: 26 },
      { x: 2806, y: 170, width: 22, height: 260, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 1875, y: 565, radius: 22, angleDeg: -38, speed: 560 },
      { x: 2470, y: 405, radius: 22, angleDeg: -34, speed: 540 }
    ],
    spikes: [{ x: 0, y: 864, width: 2850, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'max_loops',
      target: 1,
      labelEn: 'Surf your echo to the portal in 1 loop or fewer',
      labelFr: 'Surfe ton écho jusqu’au portail en 1 boucle ou moins'
    },
    parTimeMs: 9200,
    parJumps: 8
  }),

  118: buildSignatureLevel(118, {
    width: 3400,
    height: 900,
    roomCameraMode: 'follow',
    surfableGhost: true,
    timeLoop: { cycleMs: 10000, maxEchoes: 2 },
    archetype: 'quantum_apotheosis',
    explanations: [
      'Act 1: Phase ledges & BPM Rhythm Lasers. Act 2: Gravity Wells, Bumper & Wormhole warp.',
      'Act 3: Cryo Speed + Tunnel breach, Decay sprint & Chrono-Echo into Oganesson!'
    ],
    player: { position: { x: 100, y: 648 } },
    door: { x: 3220, y: 440 },
    checkpoints: [
      { x: 1125, y: 468 },
      { x: 2205, y: 518 }
    ],
    platforms: [
      // ACT 1 — Phase Superposition Climb + 3 BPM Rhythm Lasers
      { x: 40, y: 680, width: 215, height: 26 },
      { x: 380, y: 605, width: 175, height: 22, phase: 'magenta' },
      { x: 690, y: 530, width: 175, height: 22, phase: 'cyan' },
      // Checkpoint 1 terrace
      { x: 1005, y: 500, width: 245, height: 24 },
      // ACT 2 — Gravity Well Slingshot + Bumper + Wormhole Cannon
      { x: 1415, y: 575, width: 175, height: 22, matterState: 'cryo' },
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
    rhythmLasers: [
      {
        id: 'laser-og-1',
        x: 465,
        y: 375,
        width: 14,
        height: 230,
        periodBeats: 2,
        activeBeats: [0]
      },
      {
        id: 'laser-og-2',
        x: 775,
        y: 300,
        width: 14,
        height: 230,
        periodBeats: 2,
        activeBeats: [1]
      },
      {
        id: 'laser-og-3',
        x: 1180,
        y: 270,
        width: 14,
        height: 230,
        periodBeats: 4,
        activeBeats: [0, 2]
      }
    ],
    gravityWells: [
      { x: 1335, y: 455, radius: 145, strength: 820, polarity: 'attract' },
      { x: 1690, y: 575, radius: 140, strength: 860, polarity: 'repel' },
      { x: 2980, y: 545, radius: 145, strength: 860, polarity: 'repel' }
    ],
    directionalBumpers: [{ x: 2975, y: 490, radius: 22, angleDeg: -36, speed: 560 }],
    wormholes: [
      {
        id: 'wh-og-1',
        inX: 1950,
        inY: 440,
        inNormalAngleDeg: 180,
        outX: 2160,
        outY: 505,
        outNormalAngleDeg: 0,
        color: '#f43f5e'
      }
    ],
    spikes: [{ x: 0, y: 884, width: 3400, height: 16 }],
    particles: [
      { x: 1125, y: 466, type: 'speed' },
      { x: 2310, y: 516, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Conquer Oganesson Apotheosis in HYPER coherence',
      labelFr: 'Termine l’Apothéose Oganesson en HYPER'
    },
    parTimeMs: 11200,
    parJumps: 9
  })
};
