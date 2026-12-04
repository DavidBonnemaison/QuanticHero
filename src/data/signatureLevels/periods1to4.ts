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
 * 20 handcrafted horizontal/diagonal momentum signature levels covering Periods 1 to 4 (Z = 1..36).
 */
export const PERIODS_1_TO_4_SIGNATURE_LEVELS: Record<number, LevelData> = {
  // ---------------------------------------------------------------------------
  // PERIOD 1 — Éveil Cinétique (Z = 1..2)
  // ---------------------------------------------------------------------------
  1: buildSignatureLevel(1, {
    width: 1900,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'kinetic_awakening',
    explanations: [
      'Act 1: Sprint forward and leap across the kinetic runway at full speed.',
      'Act 2: Grab the Speed orb, skim the Cryo terrace, and surge into the portal.'
    ],
    player: { position: { x: 110, y: 588 } },
    door: { x: 1750, y: 450 },
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      { x: 410, y: 575, width: 200, height: 22 },
      { x: 720, y: 525, width: 280, height: 24, matterState: 'cryo' },
      { x: 1120, y: 495, width: 200, height: 22 },
      { x: 1430, y: 480, width: 390, height: 26 },
      // Optional neon rebound backstop wall behind the portal
      { x: 1848, y: 260, width: 24, height: 240, kind: 'wall' }
    ],
    spikes: [{ x: 0, y: 804, width: 1900, height: 16 }],
    particles: [{ x: 840, y: 492, type: 'speed' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Reach the portal in 5 jumps or fewer',
      labelFr: 'Atteins le portail en 5 sauts ou moins'
    },
    parTimeMs: 6500,
    parJumps: 4
  }),

  2: buildSignatureLevel(2, {
    width: 2200,
    height: 860,
    roomCameraMode: 'follow',
    noblePlayground: true,
    archetype: 'noble_gas_ascent',
    explanations: [
      'Helium Noble Playground: zero spikes, pure horizontal momentum.',
      'Ride gas updrafts and 45° bumpers across the sky highway!'
    ],
    player: { position: { x: 110, y: 648 } },
    door: { x: 2040, y: 490 },
    platforms: [
      { x: 40, y: 680, width: 300, height: 28 },
      { x: 450, y: 620, width: 220, height: 24 },
      { x: 780, y: 560, width: 240, height: 24 },
      { x: 1140, y: 530, width: 240, height: 24 },
      { x: 1500, y: 510, width: 220, height: 24 },
      { x: 1840, y: 520, width: 300, height: 28 },
      // Gas updraft plumes floating over gaps for extra airtime
      { x: 675, y: 420, width: 100, height: 220, matterState: 'gas' },
      { x: 1385, y: 370, width: 110, height: 220, matterState: 'gas' },
      // Decorative neon side kicker behind portal
      { x: 2152, y: 300, width: 24, height: 240, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 390, y: 625, radius: 24, angleDeg: -40, speed: 540 },
      { x: 1080, y: 515, radius: 24, angleDeg: -38, speed: 560 },
      { x: 1775, y: 480, radius: 24, angleDeg: -35, speed: 540 }
    ],
    spikes: [],
    particles: [{ x: 560, y: 586, type: 'speed' }],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Cross the Helium highway in HYPER coherence',
      labelFr: 'Franchis l’autoroute Hélium en cohérence HYPER'
    },
    parTimeMs: 7200,
    parJumps: 5
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 2 — Superposition, Phases & Bumpers (Z = 3..10)
  // ---------------------------------------------------------------------------
  3: buildSignatureLevel(3, {
    width: 2200,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'neon_chimney',
    explanations: [
      'Chain high-speed leaps across neon ledges without breaking stride.',
      'Lock the mid-course checkpoint and vault over the final chasm!'
    ],
    player: { position: { x: 110, y: 608 } },
    door: { x: 2040, y: 450 },
    checkpoints: [{ x: 1140, y: 508 }],
    platforms: [
      { x: 40, y: 640, width: 240, height: 26 },
      { x: 390, y: 590, width: 190, height: 22 },
      { x: 690, y: 550, width: 190, height: 22 },
      // Mid checkpoint runway
      { x: 1010, y: 540, width: 260, height: 24 },
      { x: 1390, y: 505, width: 190, height: 22 },
      { x: 1690, y: 480, width: 440, height: 26 },
      // Neon bounce framing walls
      { x: 16, y: 380, width: 24, height: 260, kind: 'wall' },
      { x: 2150, y: 260, width: 24, height: 240, kind: 'wall' }
    ],
    spikes: [{ x: 0, y: 824, width: 2200, height: 16 }],
    particles: [{ x: 1140, y: 506, type: 'speed' }],
    quantumChallenge: {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Chain the neon leaps in one clean flow',
      labelFr: 'Enchaîne les sauts néon d’une seule traite'
    },
    parTimeMs: 7500,
    parJumps: 6
  }),

  4: buildSignatureLevel(4, {
    width: 2200,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'surgical_drop',
    explanations: [
      'Plunge down the Cryo diagonal runway using Dive (↓) and Wave-Dash!',
      'Keep sliding forward — gravity accelerates every drop.'
    ],
    player: { position: { x: 110, y: 208 } },
    door: { x: 2040, y: 670 },
    platforms: [
      { x: 40, y: 240, width: 260, height: 24, matterState: 'cryo' },
      { x: 420, y: 340, width: 260, height: 22, matterState: 'cryo' },
      { x: 800, y: 440, width: 260, height: 22, matterState: 'cryo' },
      { x: 1180, y: 540, width: 260, height: 22, matterState: 'cryo' },
      { x: 1560, y: 630, width: 220, height: 22, matterState: 'cryo' },
      { x: 1880, y: 700, width: 260, height: 26 }
    ],
    spikes: [{ x: 0, y: 864, width: 2200, height: 16 }],
    particles: [
      { x: 540, y: 306, type: 'speed' },
      { x: 1300, y: 506, type: 'speed' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Complete the Cryo descent in 3 jumps or fewer',
      labelFr: 'Termine la descente Cryo en 3 sauts ou moins'
    },
    parTimeMs: 6500,
    parJumps: 3
  }),

  6: buildSignatureLevel(6, {
    width: 2100,
    height: 820,
    roomCameraMode: 'follow',
    allowCloneFusion: true,
    archetype: 'super_quanta_rocket',
    explanations: [
      'Duplicate and fuse two clones into Super-Quanta for boosted jump velocity.',
      'Surge across the horizontal carbon bridge straight into the exit!'
    ],
    player: { position: { x: 110, y: 608 } },
    door: { x: 1940, y: 470 },
    platforms: [
      { x: 40, y: 640, width: 280, height: 26 },
      { x: 430, y: 600, width: 220, height: 22 },
      { x: 760, y: 560, width: 220, height: 22 },
      { x: 1090, y: 530, width: 240, height: 22 },
      { x: 1440, y: 500, width: 220, height: 22 },
      { x: 1770, y: 500, width: 270, height: 26 }
    ],
    spikes: [{ x: 0, y: 804, width: 2100, height: 16 }],
    particles: [
      { x: 220, y: 606, type: 'duplicate' },
      { x: 1200, y: 496, type: 'duplicate' }
    ],
    quantumChallenge: {
      kind: 'max_switches',
      target: 2,
      labelEn: 'Reach the portal with 2 clone switches or fewer',
      labelFr: 'Atteins le portail en 2 bascules de clone ou moins'
    },
    parTimeMs: 7500,
    parJumps: 5
  }),

  8: buildSignatureLevel(8, {
    width: 2200,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'phase_beat',
    explanations: [
      'Every jump flips global phase between Cyan and Magenta.',
      'Keep running forward — each leap materializes the next platform!'
    ],
    player: { position: { x: 110, y: 588 } },
    door: { x: 2040, y: 490 },
    platforms: [
      { x: 40, y: 620, width: 240, height: 26 },
      { x: 390, y: 590, width: 210, height: 22, phase: 'magenta' },
      { x: 710, y: 560, width: 210, height: 22, phase: 'cyan' },
      { x: 1030, y: 540, width: 210, height: 22, phase: 'magenta' },
      { x: 1350, y: 520, width: 210, height: 22, phase: 'cyan' },
      { x: 1670, y: 520, width: 170, height: 22, phase: 'magenta' },
      { x: 1920, y: 520, width: 220, height: 26 }
    ],
    spikes: [{ x: 0, y: 804, width: 2200, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the phase sprint in HYPER coherence',
      labelFr: 'Termine le sprint de phase en cohérence HYPER'
    },
    parTimeMs: 7500,
    parJumps: 6
  }),

  9: buildSignatureLevel(9, {
    width: 1900,
    height: 880,
    roomCameraMode: 'follow',
    archetype: 'no_jumping_allowed',
    explanations: [
      'Every Cryo floor is Cyan — jumping flips phase and erases the entire course!',
      'Slide off each edge at full speed to reach the portal with ZERO jumps.'
    ],
    player: { position: { x: 100, y: 168 } },
    door: { x: 1750, y: 710 },
    platforms: [
      { x: 40, y: 200, width: 280, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 370, y: 310, width: 280, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 700, y: 420, width: 280, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1030, y: 530, width: 280, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1360, y: 640, width: 250, height: 22, phase: 'cyan', matterState: 'cryo' },
      { x: 1620, y: 740, width: 240, height: 26, phase: 'cyan', matterState: 'cryo' }
    ],
    spikes: [{ x: 0, y: 864, width: 1900, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Clear the Cryo slide with ZERO jumps',
      labelFr: 'Termine la glissade Cryo avec ZÉRO saut'
    },
    parTimeMs: 6000,
    parJumps: 0
  }),

  10: buildSignatureLevel(10, {
    width: 2300,
    height: 840,
    roomCameraMode: 'follow',
    noblePlayground: true,
    phaseTrigger: 'wall',
    archetype: 'synthwave_pinball',
    explanations: [
      'Neon Noble Playground: zero spikes, wall-bounces toggle Cyan ↔ Magenta.',
      'Launch off 45° pinball bumpers and race the synthwave highway!'
    ],
    player: { position: { x: 110, y: 608 } },
    door: { x: 2140, y: 490 },
    platforms: [
      { x: 40, y: 640, width: 300, height: 28 },
      { x: 450, y: 590, width: 240, height: 22, phase: 'cyan' },
      { x: 800, y: 550, width: 260, height: 22, phase: 'cyan' },
      { x: 1180, y: 530, width: 240, height: 22, phase: 'cyan' },
      { x: 1540, y: 510, width: 260, height: 22, phase: 'cyan' },
      // Optional magenta upper bonus rails
      { x: 960, y: 310, width: 180, height: 20, phase: 'magenta' },
      { x: 1920, y: 520, width: 300, height: 28 },
      // Pinball framing neon walls
      { x: 16, y: 360, width: 22, height: 280, kind: 'wall' },
      { x: 2254, y: 280, width: 22, height: 260, kind: 'wall' }
    ],
    directionalBumpers: [
      { x: 395, y: 590, radius: 24, angleDeg: -40, speed: 560 },
      { x: 1115, y: 500, radius: 24, angleDeg: -38, speed: 580 },
      { x: 1855, y: 470, radius: 24, angleDeg: -35, speed: 560 }
    ],
    spikes: [],
    particles: [{ x: 560, y: 556, type: 'speed' }],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Finish the synthwave highway in HYPER coherence',
      labelFr: 'Termine le flipper synthwave en cohérence HYPER'
    },
    parTimeMs: 7500,
    parJumps: 5
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 3 — Tunnel, Tore, Lasers BPM & Gravité Locale (Z = 11..18)
  // ---------------------------------------------------------------------------
  11: buildSignatureLevel(11, {
    width: 2100,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'phantom_spikes',
    explanations: [
      'Phase-shifted spikes are intangible when out of phase!',
      'Sprint straight through Magenta spikes while Cyan, then jump at the edge!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1940, y: 520 },
    platforms: [
      { x: 40, y: 620, width: 380, height: 26 },
      { x: 530, y: 590, width: 380, height: 22 },
      { x: 1020, y: 565, width: 380, height: 22 },
      { x: 1510, y: 550, width: 520, height: 26 }
    ],
    spikes: [
      // Start in cyan -> sprint through magenta spikes on platform 0
      { x: 210, y: 602, width: 110, height: 18, phase: 'magenta' },
      // Jump 1 flips to magenta -> sprint through cyan spikes on platform 1
      { x: 660, y: 572, width: 110, height: 18, phase: 'cyan' },
      // Jump 2 flips to cyan -> sprint through magenta spikes on platform 2
      { x: 1150, y: 547, width: 110, height: 18, phase: 'magenta' },
      // Jump 3 flips to magenta -> sprint through cyan spikes on platform 3
      { x: 1640, y: 532, width: 110, height: 18, phase: 'cyan' },
      { x: 0, y: 804, width: 2100, height: 16 }
    ],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Sprint through the phantom spikes in 4 jumps or fewer',
      labelFr: 'Traverse les piques fantômes en 4 sauts ou moins'
    },
    parTimeMs: 7000,
    parJumps: 3
  }),

  12: buildSignatureLevel(12, {
    width: 1900,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'momentum_conservation',
    explanations: [
      'Build top speed on the Cryo ramp with the Speed orb.',
      'Grab the Tunnel orb and phase straight through the solid barrier at full momentum!'
    ],
    player: { position: { x: 100, y: 488 } },
    door: { x: 1760, y: 530 },
    platforms: [
      { x: 40, y: 520, width: 320, height: 24, matterState: 'cryo' },
      { x: 480, y: 560, width: 620, height: 24, matterState: 'cryo' },
      // Thin barrier wall on the Cryo runway to tunnel right through
      { x: 960, y: 400, width: 20, height: 160 },
      { x: 1240, y: 560, width: 240, height: 24, matterState: 'cryo' },
      { x: 1600, y: 560, width: 250, height: 26 }
    ],
    spikes: [{ x: 0, y: 804, width: 1900, height: 16 }],
    particles: [
      { x: 240, y: 486, type: 'speed' },
      { x: 870, y: 526, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 3,
      labelEn: 'Breach the barrier and finish in 3 jumps or fewer',
      labelFr: 'Traverse la paroi et finis en 3 sauts ou moins'
    },
    parTimeMs: 6000,
    parJumps: 3
  }),

  14: buildSignatureLevel(14, {
    width: 2400,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'double_wall_vertical_tunnel',
    explanations: [
      'Chain three Quantum Tunnel breaches at full horizontal speed!',
      'Grab each Tunnel orb right before the thin barrier and never slow down.'
    ],
    player: { position: { x: 100, y: 568 } },
    door: { x: 2240, y: 530 },
    checkpoints: [{ x: 1240, y: 528 }],
    platforms: [
      // Section 1: Double tunnel sprint
      { x: 40, y: 600, width: 880, height: 24 },
      { x: 420, y: 440, width: 20, height: 160 },
      { x: 740, y: 440, width: 20, height: 160 },
      // Mid checkpoint runway
      { x: 1060, y: 560, width: 380, height: 24 },
      // Section 2: Third tunnel breach + finish
      { x: 1560, y: 560, width: 780, height: 26 },
      { x: 1940, y: 400, width: 20, height: 160 }
    ],
    spikes: [{ x: 0, y: 824, width: 2400, height: 16 }],
    particles: [
      { x: 330, y: 566, type: 'tunnel' },
      { x: 640, y: 566, type: 'tunnel' },
      { x: 1240, y: 526, type: 'speed' },
      { x: 1840, y: 526, type: 'tunnel' }
    ],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain all tunnel breaches in HYPER coherence',
      labelFr: 'Enchaîne les tunnels en cohérence HYPER'
    },
    parTimeMs: 8000,
    parJumps: 3
  }),

  15: buildSignatureLevel(15, {
    width: 2300,
    height: 840,
    roomCameraMode: 'follow',
    archetype: 'rhythm_laser_tower',
    explanations: [
      'Rhythm Lasers pulse in exact sync with the soundtrack BPM.',
      'Sprint past each vertical laser gate on the off-beat!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2140, y: 510 },
    checkpoints: [{ x: 1180, y: 528 }],
    platforms: [
      { x: 40, y: 620, width: 320, height: 26 },
      { x: 470, y: 590, width: 260, height: 22 },
      { x: 840, y: 560, width: 460, height: 24 },
      { x: 1420, y: 540, width: 260, height: 22 },
      { x: 1790, y: 540, width: 440, height: 26 }
    ],
    rhythmLasers: [
      { id: 'laser-p-1', x: 580, y: 360, width: 14, height: 230, periodBeats: 2, activeBeats: [0] },
      {
        id: 'laser-p-2',
        x: 1020,
        y: 330,
        width: 14,
        height: 230,
        periodBeats: 2,
        activeBeats: [1]
      },
      {
        id: 'laser-p-3',
        x: 1540,
        y: 310,
        width: 14,
        height: 230,
        periodBeats: 4,
        activeBeats: [0, 2]
      },
      { id: 'laser-p-4', x: 1940, y: 310, width: 14, height: 230, periodBeats: 2, activeBeats: [1] }
    ],
    spikes: [{ x: 0, y: 824, width: 2300, height: 16 }],
    particles: [{ x: 1180, y: 526, type: 'speed' }],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Beat the BPM laser gates in HYPER coherence',
      labelFr: 'Surpasse les lasers BPM en cohérence HYPER'
    },
    parTimeMs: 8000,
    parJumps: 5
  }),

  17: buildSignatureLevel(17, {
    width: 1700,
    height: 780,
    roomCameraMode: 'follow',
    screenWrap: 'horizontal',
    archetype: 'door_behind_back',
    explanations: [
      'Horizontal Torus is active: screen edges loop seamlessly!',
      'Grab the Speed orb and blaze across the horizontal wrap runway!'
    ],
    player: { position: { x: 140, y: 548 } },
    door: { x: 1520, y: 510 },
    platforms: [
      { x: 40, y: 580, width: 320, height: 26 },
      { x: 480, y: 560, width: 260, height: 22 },
      { x: 860, y: 540, width: 260, height: 22 },
      { x: 1240, y: 540, width: 380, height: 26 },
      // Neon guard wall behind the exit portal so left-wrap cannot cheese from behind
      { x: 1650, y: 200, width: 24, height: 520, kind: 'wall' }
    ],
    spikes: [{ x: 0, y: 764, width: 1700, height: 16 }],
    particles: [{ x: 600, y: 526, type: 'speed' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 4,
      labelEn: 'Cross the torus runway in 4 jumps or fewer',
      labelFr: 'Franchis la piste torique en 4 sauts ou moins'
    },
    parTimeMs: 6000,
    parJumps: 3
  }),

  18: buildSignatureLevel(18, {
    width: 1800,
    height: 860,
    roomCameraMode: 'follow',
    screenWrap: 'vertical',
    noblePlayground: true,
    archetype: 'infinite_drop_icebreaker',
    explanations: [
      'Argon Vertical Torus Noble Playground: zero spikes, infinite vertical speed!',
      'Build velocity down the Cryo ramp and shatter the cracked icebreaker!'
    ],
    player: { position: { x: 100, y: 208 } },
    door: { x: 1640, y: 650 },
    platforms: [
      { x: 40, y: 240, width: 300, height: 24, matterState: 'cryo' },
      { x: 420, y: 350, width: 280, height: 22, matterState: 'cryo' },
      { x: 780, y: 460, width: 280, height: 22, matterState: 'cryo' },
      { x: 1140, y: 570, width: 240, height: 22, matterState: 'cryo' },
      // Cracked ice floor showcasing Argon icebreaker mechanic (optional dive-shatter route)
      {
        x: 1180,
        y: 320,
        width: 160,
        height: 22,
        cracked: true,
        crackedMinVy: 700,
        matterState: 'cryo'
      },
      { x: 1460, y: 680, width: 280, height: 26, matterState: 'cryo' }
    ],
    spikes: [],
    particles: [{ x: 560, y: 316, type: 'speed' }],
    quantumChallenge: {
      kind: 'zero_jumps',
      labelEn: 'Slide through Argon with ZERO jumps',
      labelFr: 'Glisse à travers l’Argon avec ZÉRO saut'
    },
    parTimeMs: 6200,
    parJumps: 0
  }),

  // ---------------------------------------------------------------------------
  // PERIOD 4 — Clones, Intrication, Gravité Locale & Fluides (Z = 19..36)
  // ---------------------------------------------------------------------------
  19: buildSignatureLevel(19, {
    width: 2200,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'gravity_mirror',
    explanations: [
      'Local Gravity Zones alter gravity inside their glowing fields!',
      'Soar across the low-gravity corridor and chain high-speed leaps to the exit.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2040, y: 510 },
    checkpoints: [{ x: 1120, y: 528 }],
    platforms: [
      { x: 40, y: 620, width: 280, height: 26 },
      { x: 440, y: 580, width: 240, height: 22 },
      { x: 960, y: 560, width: 320, height: 24 },
      { x: 1440, y: 540, width: 240, height: 22 },
      { x: 1820, y: 540, width: 320, height: 26 }
    ],
    localGravityZones: [
      { x: 660, y: 240, width: 320, height: 420, gravitySign: 1, gravityScale: 0.45 },
      { x: 1280, y: 120, width: 200, height: 200, gravitySign: -1, gravityScale: 1 }
    ],
    spikes: [{ x: 0, y: 844, width: 2200, height: 16 }],
    particles: [{ x: 1120, y: 526, type: 'speed' }],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Cross the gravity zones in 5 jumps or fewer',
      labelFr: 'Franchis les zones de gravité en 5 sauts ou moins'
    },
    parTimeMs: 7600,
    parJumps: 4
  }),

  22: buildSignatureLevel(22, {
    width: 2100,
    height: 820,
    roomCameraMode: 'follow',
    phaseTrigger: 'dive',
    archetype: 'dive_phase',
    explanations: [
      'Jumping does NOT change phase here — only Dive (↓) flips Cyan ↔ Magenta!',
      'Leap across each gap, then tap Dive mid-air to materialize the next platform.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1940, y: 510 },
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      { x: 410, y: 590, width: 220, height: 22, phase: 'magenta' },
      { x: 740, y: 565, width: 220, height: 22, phase: 'cyan' },
      { x: 1070, y: 550, width: 220, height: 22, phase: 'magenta' },
      { x: 1400, y: 540, width: 220, height: 22, phase: 'cyan' },
      { x: 1740, y: 540, width: 290, height: 26 }
    ],
    spikes: [{ x: 0, y: 804, width: 2100, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Master Dive-Phase in HYPER coherence',
      labelFr: 'Maîtrise la phase au plongeon en HYPER'
    },
    parTimeMs: 7400,
    parJumps: 5
  }),

  26: buildSignatureLevel(26, {
    width: 1950,
    height: 820,
    roomCameraMode: 'follow',
    archetype: 'pauli_billiards',
    explanations: [
      'Duplicate a clone, grab the Pauli shockwave orb, and trigger the pressure plate.',
      'Blast straight through the unlocked gate into the Iron portal!'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 1800, y: 530 },
    platforms: [
      { x: 40, y: 620, width: 380, height: 26 },
      { x: 540, y: 590, width: 340, height: 22 },
      { x: 1000, y: 560, width: 320, height: 22 },
      { x: 1440, y: 560, width: 450, height: 26 }
    ],
    gates: [{ id: 'gate-fe-1', x: 1620, y: 380, width: 22, height: 180 }],
    pressurePlates: [
      {
        id: 'plate-fe-1',
        x: 1120,
        y: 544,
        width: 84,
        height: 16,
        targetGateId: 'gate-fe-1',
        requireLock: true
      }
    ],
    spikes: [{ x: 0, y: 804, width: 1950, height: 16 }],
    particles: [
      { x: 240, y: 586, type: 'duplicate' },
      { x: 680, y: 556, type: 'pauli' }
    ],
    quantumChallenge: {
      kind: 'max_switches',
      target: 1,
      labelEn: 'Unlock the gate with 1 switch or fewer',
      labelFr: 'Déverrouille la porte en 1 bascule ou moins'
    },
    parTimeMs: 7000,
    parJumps: 3
  }),

  29: buildSignatureLevel(29, {
    width: 2300,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'orbital_slingshot',
    explanations: [
      'Attracting Gravity Wells pull your trajectory; Repelling Wells launch you forward!',
      'Slingshot across the orbital chasms at top speed.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2140, y: 510 },
    checkpoints: [{ x: 1160, y: 528 }],
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      { x: 440, y: 590, width: 240, height: 22 },
      { x: 840, y: 560, width: 440, height: 24 },
      { x: 1440, y: 540, width: 240, height: 22 },
      { x: 1840, y: 540, width: 390, height: 26 }
    ],
    gravityWells: [
      { x: 370, y: 460, radius: 150, strength: 800, polarity: 'attract' },
      { x: 760, y: 610, radius: 140, strength: 850, polarity: 'repel' },
      { x: 1360, y: 440, radius: 150, strength: 800, polarity: 'attract' },
      { x: 1760, y: 600, radius: 140, strength: 850, polarity: 'repel' }
    ],
    spikes: [{ x: 0, y: 844, width: 2300, height: 16 }],
    particles: [{ x: 1060, y: 526, type: 'speed' }],
    quantumChallenge: {
      kind: 'no_ground_after_first_jump',
      labelEn: 'Slingshot across the wells in clean momentum',
      labelFr: 'Enchaîne les orbites sans briser ton élan'
    },
    parTimeMs: 8000,
    parJumps: 4
  }),

  35: buildSignatureLevel(35, {
    width: 2300,
    height: 860,
    roomCameraMode: 'follow',
    archetype: 'liquid_plunge',
    explanations: [
      'Skim Liquid basins and launch off Plasma trampolines across wide chasms!',
      'Keep holding forward to ride every bounce straight to the portal.'
    ],
    player: { position: { x: 100, y: 588 } },
    door: { x: 2140, y: 490 },
    checkpoints: [{ x: 1180, y: 528 }],
    platforms: [
      { x: 40, y: 620, width: 260, height: 26 },
      { x: 420, y: 600, width: 220, height: 48, matterState: 'liquid' },
      { x: 760, y: 580, width: 180, height: 24, matterState: 'plasma' },
      { x: 1060, y: 560, width: 260, height: 24 },
      { x: 1440, y: 550, width: 220, height: 48, matterState: 'liquid' },
      { x: 1770, y: 540, width: 170, height: 24, matterState: 'plasma' },
      { x: 2020, y: 520, width: 220, height: 26 }
    ],
    spikes: [{ x: 0, y: 844, width: 2300, height: 16 }],
    particles: [],
    quantumChallenge: {
      kind: 'hyper_finish',
      labelEn: 'Chain liquid and plasma launches in HYPER',
      labelFr: 'Enchaîne fluides et plasmas en cohérence HYPER'
    },
    parTimeMs: 7800,
    parJumps: 5
  }),

  36: buildSignatureLevel(36, {
    width: 2000,
    height: 920,
    roomCameraMode: 'follow',
    noblePlayground: true,
    archetype: 'entangled_ballet',
    explanations: [
      'Krypton Noble Playground: zero spikes, inverted-gravity entanglement.',
      'Guide Alpha and Beta simultaneously across mirrored runways to both portals!'
    ],
    player: { position: { x: 120, y: 728 } },
    door: { x: 1840, y: 730 },
    entanglement: {
      mode: 'inverted_gravity',
      betaSpawn: { x: 120, y: 192 },
      portalMode: 'dual',
      betaDoor: { x: 1840, y: 190 }
    },
    platforms: [
      // Lower floor for Alpha (+g)
      { x: 40, y: 760, width: 320, height: 26 },
      { x: 480, y: 740, width: 280, height: 46, matterState: 'liquid' },
      { x: 880, y: 760, width: 280, height: 26 },
      { x: 1280, y: 740, width: 240, height: 46, matterState: 'liquid' },
      { x: 1640, y: 760, width: 320, height: 26 },
      // Upper mirrored ceiling for Beta (-g): y' = 920 - y - h
      { x: 40, y: 134, width: 320, height: 26 },
      { x: 480, y: 134, width: 280, height: 46, matterState: 'liquid' },
      { x: 880, y: 134, width: 280, height: 26 },
      { x: 1280, y: 134, width: 240, height: 46, matterState: 'liquid' },
      { x: 1640, y: 134, width: 320, height: 26 }
    ],
    spikes: [],
    particles: [],
    quantumChallenge: {
      kind: 'max_jumps',
      target: 5,
      labelEn: 'Synchronize both twins in 5 jumps or fewer',
      labelFr: 'Synchronise les jumeaux en 5 sauts ou moins'
    },
    parTimeMs: 7200,
    parJumps: 4
  })
};
