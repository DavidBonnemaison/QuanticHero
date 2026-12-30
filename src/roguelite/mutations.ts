export type MutationRarity = 'Common' | 'Rare' | 'Exotic';

export interface MutationModifiers {
  speedMultiplier?: number;
  airControlMultiplier?: number;
  broglieWallWakeDurationMs?: number;
  phaseDashInvulnMs?: number;
  startingClones?: number;
  gravityMultiplier?: number;
  apexHangTimeMultiplier?: number;
  tunnelRegenIntervalMs?: number;
  reflexDilationRadiusPx?: number;
  reflexDilationScale?: number;
  reflexDilationDurationMs?: number;
  reflexDilationCooldownMs?: number;
  particleMagnetRadiusPx?: number;
  shieldChargesPerRoom?: number;
  coyoteBonusMs?: number;
  jumpBufferBonusMs?: number;
  jumpMultiplier?: number;
  coherenceGainMultiplier?: number;
  extraMaxLives?: number;
  healOnPick?: number;
  wallBounceBoostMultiplier?: number;
  waveDashSpeedMultiplier?: number;
  chaosDelta?: number;
  laserBpmBonus?: number;
  decaySpeedMultiplier?: number;
  forceCosmicClone?: boolean;
  forceCollapseOnEvenRooms?: boolean;
}

export interface AggregatedMutationModifiers {
  speedMultiplier: number;
  airControlMultiplier: number;
  broglieWallWakeDurationMs: number;
  phaseDashInvulnMs: number;
  startingClones: number;
  gravityMultiplier: number;
  apexHangTimeMultiplier: number;
  tunnelRegenIntervalMs: number;
  reflexDilationRadiusPx: number;
  reflexDilationScale: number;
  reflexDilationDurationMs: number;
  reflexDilationCooldownMs: number;
  particleMagnetRadiusPx: number;
  shieldChargesPerRoom: number;
  coyoteBonusMs: number;
  jumpBufferBonusMs: number;
  jumpMultiplier: number;
  coherenceGainMultiplier: number;
  extraMaxLives: number;
  wallBounceBoostMultiplier: number;
  waveDashSpeedMultiplier: number;
  chaosLevel: number;
  laserBpmBonus: number;
  decaySpeedMultiplier: number;
  forceCosmicClone: boolean;
  forceCollapseOnEvenRooms: boolean;
}

export interface QuantumMutation {
  id: string;
  nameEn: string;
  nameFr: string;
  descriptionEn: string;
  descriptionFr: string;
  icon: string;
  rarity: MutationRarity;
  stackable: boolean;
  maxStacks: number;
  synergies: string[];
  isOverclock?: boolean;
  requiredPureSpectrumZ?: number;
  modifiers: MutationModifiers;
}

export interface MutationSynergy {
  id: string;
  requires: [string, string];
  nameEn: string;
  nameFr: string;
  descriptionEn: string;
  descriptionFr: string;
  bonusModifiers: Partial<MutationModifiers>;
}

export interface PowerIndex {
  energyTeV: number;
  powerTier: number;
  chaosLevel: number;
}

export interface RollMutationOptions {
  guaranteedRareOrBetter?: boolean;
  beatPar?: boolean;
  pureSpectra?: Record<number, boolean>;
}

export const DEFAULT_MUTATION_MODIFIERS: AggregatedMutationModifiers = {
  speedMultiplier: 1,
  airControlMultiplier: 1,
  broglieWallWakeDurationMs: 0,
  phaseDashInvulnMs: 0,
  startingClones: 0,
  gravityMultiplier: 1,
  apexHangTimeMultiplier: 1,
  tunnelRegenIntervalMs: 0,
  reflexDilationRadiusPx: 0,
  reflexDilationScale: 1,
  reflexDilationDurationMs: 0,
  reflexDilationCooldownMs: 0,
  particleMagnetRadiusPx: 0,
  shieldChargesPerRoom: 0,
  coyoteBonusMs: 0,
  jumpBufferBonusMs: 0,
  jumpMultiplier: 1,
  coherenceGainMultiplier: 1,
  extraMaxLives: 0,
  wallBounceBoostMultiplier: 1,
  waveDashSpeedMultiplier: 1,
  chaosLevel: 0,
  laserBpmBonus: 0,
  decaySpeedMultiplier: 1,
  forceCosmicClone: false,
  forceCollapseOnEvenRooms: false
};

export const QUANTUM_MUTATIONS: readonly QuantumMutation[] = [
  {
    id: 'hyper_spin',
    nameEn: 'Hyper-Spin',
    nameFr: 'Hyper-Spin',
    descriptionEn: '+20% horizontal speed with reduced air inertia.',
    descriptionFr: '+20 % vitesse horizontale et inertie reduite en vol.',
    icon: '⟫',
    rarity: 'Common',
    stackable: true,
    maxStacks: 2,
    synergies: ['phase_dash'],
    modifiers: {
      speedMultiplier: 1.2,
      airControlMultiplier: 0.78
    }
  },
  {
    id: 'broglie_wake',
    nameEn: 'de Broglie Wake',
    nameFr: 'Sillage de Broglie',
    descriptionEn: 'Every wall-jump solidifies a micro-platform behind you for 2.0 s.',
    descriptionFr: 'Chaque wall-jump solidifie une micro-plateforme derriere toi pendant 2.0 s.',
    icon: '≡',
    rarity: 'Rare',
    stackable: true,
    maxStacks: 2,
    synergies: ['phonon_rebound'],
    modifiers: {
      broglieWallWakeDurationMs: 2000
    }
  },
  {
    id: 'phase_dash',
    nameEn: 'Phase Dash',
    nameFr: 'Phase Dash',
    descriptionEn: 'Wave-dash grants spike invulnerability for 0.35 s.',
    descriptionFr: 'Un wave-dash rend invulnerable aux piques pendant 0.35 s.',
    icon: '⊘',
    rarity: 'Rare',
    stackable: true,
    maxStacks: 2,
    synergies: ['hyper_spin', 'tachyon_dive'],
    modifiers: {
      phaseDashInvulnMs: 350
    }
  },
  {
    id: 'double_quantum',
    nameEn: 'Double Quantum',
    nameFr: 'Double Quantum',
    descriptionEn: 'Start every chamber with 1 active clone.',
    descriptionFr: 'Demarre chaque salle avec 1 clone deja actif.',
    icon: '×2',
    rarity: 'Exotic',
    stackable: false,
    maxStacks: 1,
    synergies: ['particle_magnet'],
    modifiers: {
      startingClones: 1
    }
  },
  {
    id: 'relative_gravity',
    nameEn: 'Relative Gravity',
    nameFr: 'Gravite Relative',
    descriptionEn: 'Apex Hang-Time x2 and gravity -15%.',
    descriptionFr: 'Apex Hang-Time double et gravite -15 %.',
    icon: '↓g',
    rarity: 'Rare',
    stackable: true,
    maxStacks: 2,
    synergies: ['coyote_overclock'],
    modifiers: {
      apexHangTimeMultiplier: 2,
      gravityMultiplier: 0.85
    }
  },
  {
    id: 'infinite_tunnel',
    nameEn: 'Infinite Tunnel',
    nameFr: 'Tunnel Infini',
    descriptionEn: 'Regenerate 1 tunneling charge every 4.0 s.',
    descriptionFr: '1 charge de tunneling regeneree toutes les 4.0 s.',
    icon: '⫴',
    rarity: 'Exotic',
    stackable: true,
    maxStacks: 2,
    synergies: ['reflex_dilation'],
    modifiers: {
      tunnelRegenIntervalMs: 4000
    }
  },
  {
    id: 'reflex_dilation',
    nameEn: 'Reflex Dilation',
    nameFr: 'Dilatation Reflexe',
    descriptionEn: 'Near spikes (< 40 px), time slows to 0.35x for 0.4 s (5 s cooldown).',
    descriptionFr: 'Pres d un pique (< 40 px), le temps ralentit a 0.35x pendant 0.4 s (CD 5 s).',
    icon: 'Δt',
    rarity: 'Exotic',
    stackable: false,
    maxStacks: 1,
    synergies: ['infinite_tunnel'],
    modifiers: {
      reflexDilationRadiusPx: 40,
      reflexDilationScale: 0.35,
      reflexDilationDurationMs: 400,
      reflexDilationCooldownMs: 5000
    }
  },
  {
    id: 'particle_magnet',
    nameEn: 'Particle Magnet',
    nameFr: 'Aimant a Particules',
    descriptionEn: '120 px attraction radius on all quantum power-ups.',
    descriptionFr: 'Rayon d attraction de 120 px sur tous les power-ups.',
    icon: '◎',
    rarity: 'Common',
    stackable: true,
    maxStacks: 2,
    synergies: ['double_quantum'],
    modifiers: {
      particleMagnetRadiusPx: 120
    }
  },
  {
    id: 'quantum_shield',
    nameEn: 'Quantum Shield',
    nameFr: 'Bouclier Quantique',
    descriptionEn: 'Absorbs the first spike impact in each chamber.',
    descriptionFr: 'Absorbe le premier impact sur pique dans chaque salle.',
    icon: '◈',
    rarity: 'Rare',
    stackable: false,
    maxStacks: 1,
    synergies: ['extra_quantum'],
    modifiers: {
      shieldChargesPerRoom: 1
    }
  },
  {
    id: 'coyote_overclock',
    nameEn: 'Coyote Overclock',
    nameFr: 'Overclock Coyote',
    descriptionEn: '+70 ms coyote & jump buffer windows and +8% jump impulse.',
    descriptionFr: '+70 ms coyote et jump buffer, et +8 % impulsion de saut.',
    icon: '+J',
    rarity: 'Common',
    stackable: true,
    maxStacks: 2,
    synergies: ['relative_gravity'],
    modifiers: {
      coyoteBonusMs: 70,
      jumpBufferBonusMs: 70,
      jumpMultiplier: 1.08
    }
  },
  {
    id: 'coherence_surge',
    nameEn: 'Coherence Surge',
    nameFr: 'Surtension Coherente',
    descriptionEn: '+50% coherence build rate and +8% run speed.',
    descriptionFr: '+50 % gain de coherence et +8 % vitesse de course.',
    icon: '▲',
    rarity: 'Common',
    stackable: true,
    maxStacks: 3,
    synergies: ['tachyon_dive'],
    modifiers: {
      coherenceGainMultiplier: 1.5,
      speedMultiplier: 1.08
    }
  },
  {
    id: 'extra_quantum',
    nameEn: 'Extra Quantum',
    nameFr: 'Quantum Bonus',
    descriptionEn: '+1 max Quantum of Life and immediate +1 heal (max 5).',
    descriptionFr: '+1 Quantum de Vie max et soin immediat de +1 (max 5).',
    icon: '+1',
    rarity: 'Rare',
    stackable: true,
    maxStacks: 2,
    synergies: ['quantum_shield'],
    modifiers: {
      extraMaxLives: 1,
      healOnPick: 1
    }
  },
  {
    id: 'phonon_rebound',
    nameEn: 'Phonon Rebound',
    nameFr: 'Rebond Phonon',
    descriptionEn: '+18% wall-jump recoil velocity for sharper vertical climbs.',
    descriptionFr: '+18 % vitesse de rebond mural pour des ascensions eclairs.',
    icon: '∿',
    rarity: 'Common',
    stackable: true,
    maxStacks: 2,
    synergies: ['broglie_wake'],
    modifiers: {
      wallBounceBoostMultiplier: 1.18
    }
  },
  {
    id: 'tachyon_dive',
    nameEn: 'Tachyon Dive',
    nameFr: 'Plongeon Tachyon',
    descriptionEn: '+15% wave-dash speed burst for chaining dive-jumps.',
    descriptionFr: '+15 % vitesse de wave-dash pour enchainer les plongeons.',
    icon: '↓!',
    rarity: 'Rare',
    stackable: true,
    maxStacks: 2,
    synergies: ['phase_dash', 'coherence_surge'],
    modifiers: {
      waveDashSpeedMultiplier: 1.15
    }
  },
  {
    id: 'tachyon_overdrive',
    nameEn: 'Tachyon Overdrive',
    nameFr: 'Surcharge Tachyon',
    descriptionEn: '+25% speed & +20% wave-dash. CHAOS +1: +18 BPM lasers, -20% decay time.',
    descriptionFr: '+25 % vitesse & +20 % wave-dash. CHAOS +1 : lasers +18 BPM, decay -20 %.',
    icon: '⟫!',
    rarity: 'Exotic',
    stackable: false,
    maxStacks: 1,
    isOverclock: true,
    synergies: ['antimatter_surge'],
    modifiers: {
      speedMultiplier: 1.25,
      waveDashSpeedMultiplier: 1.2,
      chaosDelta: 1,
      laserBpmBonus: 18,
      decaySpeedMultiplier: 0.8
    }
  },
  {
    id: 'antimatter_surge',
    nameEn: 'Antimatter Surge',
    nameFr: 'Surge d Antimatiere',
    descriptionEn: '+25% wall-bounce & +12% jump. CHAOS +1: spawns an Antimatter Clone every room.',
    descriptionFr: '+25 % rebond mural & +12 % saut. CHAOS +1 : un Clone d Antimatiere partout.',
    icon: '⊗!',
    rarity: 'Exotic',
    stackable: false,
    maxStacks: 1,
    isOverclock: true,
    synergies: ['tachyon_overdrive'],
    modifiers: {
      wallBounceBoostMultiplier: 1.25,
      jumpMultiplier: 1.12,
      chaosDelta: 1,
      forceCosmicClone: true
    }
  },
  {
    id: 'singularity_core',
    nameEn: 'Singularity Core',
    nameFr: 'Coeur de Singularite',
    descriptionEn: 'Tunnel regen every 2.5 s & +160 px magnet. CHAOS +2: Collapse on even rooms.',
    descriptionFr: 'Tunnel regen 2.5 s & aimant +160 px. CHAOS +2 : Collapse sur salles paires.',
    icon: '◉!',
    rarity: 'Exotic',
    stackable: false,
    maxStacks: 1,
    isOverclock: true,
    synergies: ['phase_dash'],
    modifiers: {
      tunnelRegenIntervalMs: 2500,
      particleMagnetRadiusPx: 160,
      chaosDelta: 2,
      forceCollapseOnEvenRooms: true
    }
  },
  {
    id: 'relativistic_overclock',
    nameEn: 'Relativistic Overclock',
    nameFr: 'Overclock Relativiste',
    descriptionEn: '+15% speed, +10% jump & -12% gravity. CHAOS +1: +12 BPM lasers.',
    descriptionFr: '+15 % vitesse, +10 % saut & -12 % gravite. CHAOS +1 : lasers +12 BPM.',
    icon: '⏱!',
    rarity: 'Rare',
    stackable: false,
    maxStacks: 1,
    isOverclock: true,
    synergies: ['hyper_spin'],
    modifiers: {
      speedMultiplier: 1.15,
      jumpMultiplier: 1.1,
      gravityMultiplier: 0.88,
      chaosDelta: 1,
      laserBpmBonus: 12
    }
  }
] as const;

export const MUTATION_SYNERGIES: readonly MutationSynergy[] = [
  {
    id: 'relativistic_blur',
    requires: ['hyper_spin', 'phase_dash'],
    nameEn: 'Relativistic Blur',
    nameFr: 'Flou Relativiste',
    descriptionEn: '+100 ms Phase Dash invulnerability and +6% speed.',
    descriptionFr: '+100 ms invulnerabilite Phase Dash et +6 % vitesse.',
    bonusModifiers: {
      phaseDashInvulnMs: 100,
      speedMultiplier: 1.06
    }
  },
  {
    id: 'crystal_lattice',
    requires: ['broglie_wake', 'phonon_rebound'],
    nameEn: 'Crystal Lattice',
    nameFr: 'Reseau Cristallin',
    descriptionEn: '+600 ms de Broglie wall-wake lifetime.',
    descriptionFr: '+600 ms duree du sillage de Broglie.',
    bonusModifiers: {
      broglieWallWakeDurationMs: 600
    }
  },
  {
    id: 'orbital_drift',
    requires: ['relative_gravity', 'coyote_overclock'],
    nameEn: 'Orbital Drift',
    nameFr: 'Derive Orbitale',
    descriptionEn: '+0.35x additional Apex Hang-Time window.',
    descriptionFr: '+0.35x fenetre Apex Hang-Time supplementaire.',
    bonusModifiers: {
      apexHangTimeMultiplier: 1.15
    }
  },
  {
    id: 'entangled_harvester',
    requires: ['double_quantum', 'particle_magnet'],
    nameEn: 'Entangled Harvester',
    nameFr: 'Collecteur Intrique',
    descriptionEn: '+60 px Particle Magnet attraction radius.',
    descriptionFr: '+60 px rayon d attraction Aimant a Particules.',
    bonusModifiers: {
      particleMagnetRadiusPx: 60
    }
  },
  {
    id: 'chrono_phaser',
    requires: ['infinite_tunnel', 'reflex_dilation'],
    nameEn: 'Chrono-Phaser',
    nameFr: 'Chrono-Phaseur',
    descriptionEn: 'Reflex Dilation cooldown reduced by 1.0 s.',
    descriptionFr: 'Cooldown de Dilatation Reflexe reduit de 1.0 s.',
    bonusModifiers: {
      reflexDilationCooldownMs: -1000
    }
  },
  {
    id: 'nucleon_fortress',
    requires: ['quantum_shield', 'extra_quantum'],
    nameEn: 'Nucleon Fortress',
    nameFr: 'Forteresse Nucleon',
    descriptionEn: '+1 extra Quantum Shield charge per chamber.',
    descriptionFr: '+1 charge de Bouclier Quantique par salle.',
    bonusModifiers: {
      shieldChargesPerRoom: 1
    }
  },
  {
    id: 'hyper_collider',
    requires: ['tachyon_overdrive', 'antimatter_surge'],
    nameEn: 'Hyper Collider',
    nameFr: 'Hyper Collisionneur',
    descriptionEn: '+10% speed & +10% jump. CHAOS +1.',
    descriptionFr: '+10 % vitesse & +10 % saut. CHAOS +1.',
    bonusModifiers: {
      speedMultiplier: 1.1,
      jumpMultiplier: 1.1,
      chaosDelta: 1
    }
  },
  {
    id: 'event_horizon',
    requires: ['singularity_core', 'phase_dash'],
    nameEn: 'Event Horizon',
    nameFr: 'Horizon des Evenements',
    descriptionEn: '+200 ms Phase Dash invulnerability.',
    descriptionFr: '+200 ms invulnerabilite Phase Dash.',
    bonusModifiers: {
      phaseDashInvulnMs: 200
    }
  }
] as const;

/**
 * Element Resonance mutations unlocked inside the Accelerator when the player
 * lights every Fraunhofer spectral line (`pureSpectra[z] === true`) in Campaign.
 */
export const ELEMENT_RESONANCE_MUTATIONS: readonly QuantumMutation[] = [
  {
    id: 'res_carbon',
    nameEn: 'Carbon Lattice (C)',
    nameFr: 'Réseau de Carbone (C)',
    descriptionEn: 'Wall-kick bounce impulse +25% (unlocked by Pure Spectrum Z=6).',
    descriptionFr: 'Impulsion de rebond mural +25 % (débloqué par Spectre Pur Z=6).',
    icon: 'C',
    rarity: 'Rare',
    stackable: false,
    maxStacks: 1,
    synergies: [],
    requiredPureSpectrumZ: 6,
    modifiers: {
      wallBounceBoostMultiplier: 1.25
    }
  },
  {
    id: 'res_iron',
    nameEn: 'Iron Core (Fe)',
    nameFr: 'Noyau de Fer (Fe)',
    descriptionEn: '+1 shield charge per room & +1 max life (Pure Spectrum Z=26).',
    descriptionFr: '+1 bouclier par salle & +1 vie max (Spectre Pur Z=26).',
    icon: 'Fe',
    rarity: 'Rare',
    stackable: false,
    maxStacks: 1,
    synergies: [],
    requiredPureSpectrumZ: 26,
    modifiers: {
      shieldChargesPerRoom: 1,
      extraMaxLives: 1
    }
  },
  {
    id: 'res_silver',
    nameEn: 'Silver Glide (Ag)',
    nameFr: 'Glisse d’Argent (Ag)',
    descriptionEn: 'Air control +22% & wave-dash speed +18% (Pure Spectrum Z=47).',
    descriptionFr: 'Contrôle aérien +22 % & vitesse wave-dash +18 % (Spectre Pur Z=47).',
    icon: 'Ag',
    rarity: 'Rare',
    stackable: false,
    maxStacks: 1,
    synergies: [],
    requiredPureSpectrumZ: 47,
    modifiers: {
      airControlMultiplier: 1.22,
      waveDashSpeedMultiplier: 1.18
    }
  },
  {
    id: 'res_gold',
    nameEn: 'Golden Grace (Au)',
    nameFr: 'Grâce d’Or (Au)',
    descriptionEn: 'Coyote & jump buffer windows +45 ms (Pure Spectrum Z=79).',
    descriptionFr: 'Fenêtres coyote & buffer de saut +45 ms (Spectre Pur Z=79).',
    icon: 'Au',
    rarity: 'Exotic',
    stackable: false,
    maxStacks: 1,
    synergies: [],
    requiredPureSpectrumZ: 79,
    modifiers: {
      coyoteBonusMs: 45,
      jumpBufferBonusMs: 45
    }
  },
  {
    id: 'res_mercury',
    nameEn: 'Mercury Surge (Hg)',
    nameFr: 'Élan de Mercure (Hg)',
    descriptionEn: 'Jump impulse +12% & sprint speed +10% (Pure Spectrum Z=80).',
    descriptionFr: 'Impulsion de saut +12 % & vitesse +10 % (Spectre Pur Z=80).',
    icon: 'Hg',
    rarity: 'Rare',
    stackable: false,
    maxStacks: 1,
    synergies: [],
    requiredPureSpectrumZ: 80,
    modifiers: {
      jumpMultiplier: 1.12,
      speedMultiplier: 1.1
    }
  },
  {
    id: 'res_uranium',
    nameEn: 'Uranium Criticality (U)',
    nameFr: 'Criticité Uranium (U)',
    descriptionEn: 'Jump +16% & coherence gain +35% (Pure Spectrum Z=92).',
    descriptionFr: 'Saut +16 % & gain de cohérence +35 % (Spectre Pur Z=92).',
    icon: 'U',
    rarity: 'Exotic',
    stackable: false,
    maxStacks: 1,
    synergies: [],
    requiredPureSpectrumZ: 92,
    modifiers: {
      jumpMultiplier: 1.16,
      coherenceGainMultiplier: 1.35
    }
  }
] as const;

export function getUnlockedResonanceMutations(
  pureSpectra?: Record<number, boolean>
): QuantumMutation[] {
  if (!pureSpectra) return [];
  return ELEMENT_RESONANCE_MUTATIONS.filter(
    (m) => m.requiredPureSpectrumZ !== undefined && Boolean(pureSpectra[m.requiredPureSpectrumZ])
  );
}

const MUTATION_BY_ID = new Map<string, QuantumMutation>([
  ...QUANTUM_MUTATIONS.map((mutation) => [mutation.id, mutation] as const),
  ...ELEMENT_RESONANCE_MUTATIONS.map((mutation) => [mutation.id, mutation] as const)
]);

export function getMutationById(id: string): QuantumMutation | undefined {
  return MUTATION_BY_ID.get(id);
}

export function detectActiveSynergies(mutationIds: readonly string[]): MutationSynergy[] {
  const owned = new Set(mutationIds);
  return MUTATION_SYNERGIES.filter(
    (synergy) => owned.has(synergy.requires[0]) && owned.has(synergy.requires[1])
  );
}

export function findPotentialSynergies(
  activeMutationIds: readonly string[],
  candidateMutationId: string
): MutationSynergy[] {
  const owned = new Set(activeMutationIds);
  if (owned.has(candidateMutationId)) {
    return [];
  }
  return MUTATION_SYNERGIES.filter((synergy) => {
    const [a, b] = synergy.requires;
    return (
      (a === candidateMutationId && owned.has(b)) || (b === candidateMutationId && owned.has(a))
    );
  });
}

function clampSafe(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function applyModifierChunk(target: AggregatedMutationModifiers, mod: MutationModifiers): void {
  if (mod.speedMultiplier !== undefined && Number.isFinite(mod.speedMultiplier)) {
    target.speedMultiplier *= mod.speedMultiplier;
  }
  if (mod.airControlMultiplier !== undefined && Number.isFinite(mod.airControlMultiplier)) {
    target.airControlMultiplier *= mod.airControlMultiplier;
  }
  if (
    mod.broglieWallWakeDurationMs !== undefined &&
    Number.isFinite(mod.broglieWallWakeDurationMs)
  ) {
    target.broglieWallWakeDurationMs += mod.broglieWallWakeDurationMs;
  }
  if (mod.phaseDashInvulnMs !== undefined && Number.isFinite(mod.phaseDashInvulnMs)) {
    target.phaseDashInvulnMs += mod.phaseDashInvulnMs;
  }
  if (mod.startingClones !== undefined && Number.isFinite(mod.startingClones)) {
    target.startingClones += mod.startingClones;
  }
  if (mod.gravityMultiplier !== undefined && Number.isFinite(mod.gravityMultiplier)) {
    target.gravityMultiplier *= mod.gravityMultiplier;
  }
  if (mod.apexHangTimeMultiplier !== undefined && Number.isFinite(mod.apexHangTimeMultiplier)) {
    target.apexHangTimeMultiplier *= mod.apexHangTimeMultiplier;
  }
  if (mod.tunnelRegenIntervalMs !== undefined && Number.isFinite(mod.tunnelRegenIntervalMs)) {
    if (target.tunnelRegenIntervalMs <= 0) {
      target.tunnelRegenIntervalMs = mod.tunnelRegenIntervalMs;
    } else {
      // Stacking Infinite Tunnel speeds up regeneration by 25% per additional stack
      target.tunnelRegenIntervalMs = Math.round(target.tunnelRegenIntervalMs * 0.75);
    }
  }
  if (mod.reflexDilationRadiusPx !== undefined && Number.isFinite(mod.reflexDilationRadiusPx)) {
    target.reflexDilationRadiusPx = Math.max(
      target.reflexDilationRadiusPx,
      mod.reflexDilationRadiusPx
    );
  }
  if (mod.reflexDilationScale !== undefined && Number.isFinite(mod.reflexDilationScale)) {
    target.reflexDilationScale = Math.min(target.reflexDilationScale, mod.reflexDilationScale);
  }
  if (mod.reflexDilationDurationMs !== undefined && Number.isFinite(mod.reflexDilationDurationMs)) {
    target.reflexDilationDurationMs = Math.max(
      target.reflexDilationDurationMs,
      mod.reflexDilationDurationMs
    );
  }
  if (mod.reflexDilationCooldownMs !== undefined && Number.isFinite(mod.reflexDilationCooldownMs)) {
    if (target.reflexDilationCooldownMs <= 0) {
      target.reflexDilationCooldownMs = Math.max(1500, mod.reflexDilationCooldownMs);
    } else {
      target.reflexDilationCooldownMs = Math.max(
        1500,
        target.reflexDilationCooldownMs + mod.reflexDilationCooldownMs
      );
    }
  }
  if (mod.particleMagnetRadiusPx !== undefined && Number.isFinite(mod.particleMagnetRadiusPx)) {
    target.particleMagnetRadiusPx += mod.particleMagnetRadiusPx;
  }
  if (mod.shieldChargesPerRoom !== undefined && Number.isFinite(mod.shieldChargesPerRoom)) {
    target.shieldChargesPerRoom += mod.shieldChargesPerRoom;
  }
  if (mod.coyoteBonusMs !== undefined && Number.isFinite(mod.coyoteBonusMs)) {
    target.coyoteBonusMs += mod.coyoteBonusMs;
  }
  if (mod.jumpBufferBonusMs !== undefined && Number.isFinite(mod.jumpBufferBonusMs)) {
    target.jumpBufferBonusMs += mod.jumpBufferBonusMs;
  }
  if (mod.jumpMultiplier !== undefined && Number.isFinite(mod.jumpMultiplier)) {
    target.jumpMultiplier *= mod.jumpMultiplier;
  }
  if (mod.coherenceGainMultiplier !== undefined && Number.isFinite(mod.coherenceGainMultiplier)) {
    target.coherenceGainMultiplier *= mod.coherenceGainMultiplier;
  }
  if (mod.extraMaxLives !== undefined && Number.isFinite(mod.extraMaxLives)) {
    target.extraMaxLives += mod.extraMaxLives;
  }
  if (
    mod.wallBounceBoostMultiplier !== undefined &&
    Number.isFinite(mod.wallBounceBoostMultiplier)
  ) {
    target.wallBounceBoostMultiplier *= mod.wallBounceBoostMultiplier;
  }
  if (mod.waveDashSpeedMultiplier !== undefined && Number.isFinite(mod.waveDashSpeedMultiplier)) {
    target.waveDashSpeedMultiplier *= mod.waveDashSpeedMultiplier;
  }
  if (mod.chaosDelta !== undefined && Number.isFinite(mod.chaosDelta)) {
    target.chaosLevel += mod.chaosDelta;
  }
  if (mod.laserBpmBonus !== undefined && Number.isFinite(mod.laserBpmBonus)) {
    target.laserBpmBonus += mod.laserBpmBonus;
  }
  if (mod.decaySpeedMultiplier !== undefined && Number.isFinite(mod.decaySpeedMultiplier)) {
    target.decaySpeedMultiplier *= mod.decaySpeedMultiplier;
  }
  if (mod.forceCosmicClone === true) {
    target.forceCosmicClone = true;
  }
  if (mod.forceCollapseOnEvenRooms === true) {
    target.forceCollapseOnEvenRooms = true;
  }
}

/**
 * Purely aggregates all active mutations and unlocked synergies into safe,
 * bounded physics modifiers with zero NaN or conflicting extremes.
 */
export function aggregateMutationModifiers(
  mutationIds: readonly string[]
): AggregatedMutationModifiers {
  const result: AggregatedMutationModifiers = { ...DEFAULT_MUTATION_MODIFIERS };

  for (const id of mutationIds) {
    const mutation = MUTATION_BY_ID.get(id);
    if (!mutation) continue;
    applyModifierChunk(result, mutation.modifiers);
  }

  const synergies = detectActiveSynergies(mutationIds);
  for (const synergy of synergies) {
    applyModifierChunk(result, synergy.bonusModifiers);
  }

  return {
    speedMultiplier: clampSafe(result.speedMultiplier, 0.75, 1.85, 1),
    airControlMultiplier: clampSafe(result.airControlMultiplier, 0.55, 1.4, 1),
    broglieWallWakeDurationMs: clampSafe(result.broglieWallWakeDurationMs, 0, 5000, 0),
    phaseDashInvulnMs: clampSafe(result.phaseDashInvulnMs, 0, 1200, 0),
    startingClones: Math.floor(clampSafe(result.startingClones, 0, 2, 0)),
    gravityMultiplier: clampSafe(result.gravityMultiplier, 0.55, 1.3, 1),
    apexHangTimeMultiplier: clampSafe(result.apexHangTimeMultiplier, 1, 3.2, 1),
    tunnelRegenIntervalMs:
      result.tunnelRegenIntervalMs > 0
        ? Math.round(clampSafe(result.tunnelRegenIntervalMs, 1500, 10000, 4000))
        : 0,
    reflexDilationRadiusPx: clampSafe(result.reflexDilationRadiusPx, 0, 100, 0),
    reflexDilationScale:
      result.reflexDilationRadiusPx > 0 ? clampSafe(result.reflexDilationScale, 0.2, 0.8, 0.35) : 1,
    reflexDilationDurationMs: clampSafe(result.reflexDilationDurationMs, 0, 1200, 0),
    reflexDilationCooldownMs:
      result.reflexDilationRadiusPx > 0
        ? Math.round(clampSafe(result.reflexDilationCooldownMs, 1500, 12000, 5000))
        : 0,
    particleMagnetRadiusPx: clampSafe(result.particleMagnetRadiusPx, 0, 320, 0),
    shieldChargesPerRoom: Math.floor(clampSafe(result.shieldChargesPerRoom, 0, 2, 0)),
    coyoteBonusMs: clampSafe(result.coyoteBonusMs, 0, 220, 0),
    jumpBufferBonusMs: clampSafe(result.jumpBufferBonusMs, 0, 220, 0),
    jumpMultiplier: clampSafe(result.jumpMultiplier, 0.85, 1.35, 1),
    coherenceGainMultiplier: clampSafe(result.coherenceGainMultiplier, 1, 3.5, 1),
    extraMaxLives: Math.floor(clampSafe(result.extraMaxLives, 0, 2, 0)),
    wallBounceBoostMultiplier: clampSafe(result.wallBounceBoostMultiplier, 1, 1.5, 1),
    waveDashSpeedMultiplier: clampSafe(result.waveDashSpeedMultiplier, 1, 1.45, 1),
    chaosLevel: Math.floor(clampSafe(result.chaosLevel, 0, 10, 0)),
    laserBpmBonus: Math.round(clampSafe(result.laserBpmBonus, 0, 60, 0)),
    decaySpeedMultiplier: clampSafe(result.decaySpeedMultiplier, 0.5, 1, 1),
    forceCosmicClone: Boolean(result.forceCosmicClone),
    forceCollapseOnEvenRooms: Boolean(result.forceCollapseOnEvenRooms)
  };
}

/**
 * Computes an escalating accelerator Energy rating (TeV) and continuous powerTier
 * from player build strength, active synergies, chaos level, and rooms cleared.
 */
export function computePowerIndex(
  modifiers: AggregatedMutationModifiers,
  mutationCount: number,
  synergyCount: number,
  roomsCleared: number
): PowerIndex {
  const safeRooms = Math.max(0, Math.floor(roomsCleared));
  const safeMutations = Math.max(0, Math.floor(mutationCount));
  const safeSynergies = Math.max(0, Math.floor(synergyCount));
  const chaos = Math.max(0, Math.floor(modifiers.chaosLevel ?? 0));

  const powerScore = safeRooms * 0.55 + safeMutations * 0.65 + safeSynergies * 1.4 + chaos * 1.25;

  let powerTier = 0;
  if (powerScore >= 14) powerTier = 5;
  else if (powerScore >= 10) powerTier = 4;
  else if (powerScore >= 6.8) powerTier = 3;
  else if (powerScore >= 3.8) powerTier = 2;
  else if (powerScore >= 1.6) powerTier = 1;

  const baseTeV =
    powerTier === 0
      ? 1 + safeRooms * 0.5
      : powerTier === 1
        ? 4 + powerScore * 1.5
        : powerTier === 2
          ? 12 + powerScore * 3
          : powerTier === 3
            ? 35 + powerScore * 5
            : 65 + powerScore * 8;
  const energyTeV = Math.max(1, Math.round(baseTeV));

  return {
    energyTeV,
    powerTier,
    chaosLevel: chaos
  };
}

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function getRarityWeight(
  rarity: MutationRarity,
  roomIndex: number,
  options?: RollMutationOptions
): number {
  const depthBonus = Math.min(20, Math.max(0, roomIndex) * 2);
  const parBonus = options?.beatPar ? 12 : 0;
  switch (rarity) {
    case 'Common':
      if (options?.guaranteedRareOrBetter) return 0;
      return Math.max(24, 56 - depthBonus - parBonus);
    case 'Rare':
      return 32 + Math.round(depthBonus * 0.5) + Math.round(parBonus * 0.5);
    case 'Exotic':
      return 12 + Math.round(depthBonus * 0.5) + Math.round(parBonus * 0.5);
  }
}

/**
 * Deterministic seeded draft returning 2 distinct eligible mutations,
 * weighted by rarity and respecting stack limits.
 * Overclock mutations unlock starting at roomIndex >= 3 (or on Fusion Surge rewards).
 */
export function rollMutationChoices(
  activeMutationIds: readonly string[],
  seed: number,
  roomIndex: number,
  options?: RollMutationOptions
): [QuantumMutation, QuantumMutation] {
  const stackCounts = new Map<string, number>();
  for (const id of activeMutationIds) {
    stackCounts.set(id, (stackCounts.get(id) ?? 0) + 1);
  }

  const allowOverclock = roomIndex >= 3 || Boolean(options?.guaranteedRareOrBetter);
  const unlockedResonances = getUnlockedResonanceMutations(options?.pureSpectra);
  const basePool: readonly QuantumMutation[] =
    unlockedResonances.length > 0
      ? [...QUANTUM_MUTATIONS, ...unlockedResonances]
      : QUANTUM_MUTATIONS;

  let pool = basePool.filter((mutation) => {
    if (mutation.isOverclock && !allowOverclock) return false;
    const count = stackCounts.get(mutation.id) ?? 0;
    if (!mutation.stackable && count >= 1) return false;
    return count < mutation.maxStacks;
  });

  if (options?.guaranteedRareOrBetter) {
    const rarePool = pool.filter((m) => m.rarity === 'Rare' || m.rarity === 'Exotic');
    if (rarePool.length >= 2) {
      pool = rarePool;
    }
  }

  // Fallback if player maxed almost everything in an ultra-deep run
  if (pool.length < 2) {
    pool = [...basePool];
  }

  const combinedSeed = (seed * 2654435761 + (roomIndex + 1) * 1013904223) >>> 0;
  const rng = createMulberry32(combinedSeed);

  const pickWeighted = (candidates: QuantumMutation[]): QuantumMutation => {
    const weights = candidates.map((m) => getRarityWeight(m.rarity, roomIndex, options));
    const total = weights.reduce((acc, w) => acc + w, 0);
    if (total <= 0) {
      return candidates[Math.floor(rng() * candidates.length) % candidates.length];
    }
    let target = rng() * total;
    for (let i = 0; i < candidates.length; i++) {
      target -= weights[i];
      if (target <= 0) {
        return candidates[i];
      }
    }
    return candidates[candidates.length - 1];
  };

  const first = pickWeighted(pool);
  const remaining = pool.filter((m) => m.id !== first.id);
  const second = pickWeighted(remaining.length > 0 ? remaining : pool);

  return [first, second];
}
