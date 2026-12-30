import type { GhostMode } from '../types';

export type Locale = 'en' | 'fr';

export interface Strings {
  menu: {
    title: string;
    campaignLabel: string;
    continueAtom: (z: number, symbol: string) => string;
    continueCampaign: (z: number, symbol: string) => string;
    starsCounter: (earned: number, total: number) => string;
    acceleratorPillarTitle: string;
    acceleratorBestCompact: (maxZ: number, symbol: string, rooms: number) => string;
    acceleratorNoRecord: string;
    periodicTable: string;
    quantumModes: string;
    quantumLabs: string;
    newGame: string;
    installApp: string;
    soundOn: string;
    soundOff: string;
    muteSound: string;
    unmuteSound: string;
    hapticsOn: string;
    hapticsOff: string;
    disableHaptics: string;
    enableHaptics: string;
    fxHi: string;
    fxLo: string;
    enableReducedEffects: string;
    enableFullEffects: string;
    skinGameboy: string;
    skinNeo: string;
    skinQuantum: string;
    skinClassic: string;
    switchSkinLabel: string;
    switchToClassicSkin: string;
    switchToQuantumSkin: string;
    switchLanguageLabel: string;
    confirmResetTitle: string;
    confirmResetMessage: string;
    confirmResetAction: string;
    cancel: string;
    dailyIsotopeTitle: (symbol: string, atom: string) => string;
    dailyStreak: (days: number) => string;
    dailyCompleted: string;
    dailyBestTime: (formattedTime: string) => string;
    dailyNextIn: (countdown: string) => string;
    dailyDifficulty: (difficulty: 'medium' | 'hard') => string;
  };
  levelSelection: {
    backToMenu: string;
    title: string;
    goldIsotopes: string;
    totalStars: string;
    classicTab: string;
    entanglementTab: string;
    ghostModeTitle: (mode: GhostMode) => string;
    ghostDisabled: string;
    ghostEnabled: (mode: GhostMode) => string;
    jumpSuffix: string;
  };
  periodicTable: {
    viewTable: string;
    viewPeriod: string;
    zoomIn: string;
    zoomOut: string;
    zoomReset: string;
    periodShort: (p: number) => string;
    periodFull: (p: number) => string;
    lanthanides: string;
    actinides: string;
    entanglementRift: string;
    filters: {
      all: string;
      incomplete: string;
      noGold: string;
      nobleGases: string;
      entanglementShort: string;
    };
    preview: {
      bestTime: string;
      bestJumps: string;
      medal: string;
      family: string;
      mechanics: string;
      position: (group: number, period: number, block: string) => string;
      locked: string;
      play: string;
      nobleGasBadge: string;
      signatureBadge: string;
      entanglementBadge: string;
      noRecord: string;
      objectivesLabel: string;
      objectiveClear: string;
      objectiveGold: string;
      objectiveChallenge: string;
    };
    families: {
      noble_gas: string;
      alkali_alkaline_earth: string;
      transition_metal: string;
      nonmetal_halogen: string;
      lanthanide_actinide: string;
      metalloid: string;
      post_transition: string;
    };
    mechanicsLabels: {
      noblePlayground: string;
      entanglement: string;
      precisionJump: string;
      tunneling: string;
      gravityPhase: string;
      waveSuperposition: string;
      pauliRepulsion: string;
      relativisticHorizon: string;
    };
  };
  levelFinished: {
    customLevelFallback: string;
    unknownFallback: string;
    speedrunChallenge: (atom: string, formattedTime?: string) => string;
    lastGame: string;
    allTimeBest: string;
    newRecord: string;
    jumpsCount: (count: number) => string;
    menu: string;
    retry: string;
    share: string;
    levels: string;
    next: string;
    shareCard: string;
    cardSharedToast: string;
    cardDownloadedToast: string;
    cardDownloadedWithLinkToast: string;
    cardErrorToast: string;
    objectivesTitle: string;
    objectiveClear: string;
    objectiveGold: (parTimeFormatted?: string) => string;
    objectiveChallengePrefix: string;
    objectivesProgress: (done: number, total: number) => string;
    trajectoryCaption: string;
    plateEyebrow: string;
    coherentRunBadge: string;
    patentPlateButton: string;
  };
  explanation: {
    gotIt: string;
    patentPlateEyebrow: string;
    plateCode: (z: number) => string;
    backToResults: string;
    mechanicCaption: (kind: string) => string;
  };
  hud: {
    restart: string;
    soundOn: string;
    soundOff: string;
    hapticsOn: string;
    hapticsOff: string;
    fxHi: string;
    fxLo: string;
    tiltOn: string;
    tiltOff: string;
    tiltToggleLabel: string;
    skinGameboy: string;
    skinNeo: string;
    skinQuantum: string;
    skinClassic: string;
    phase: (phase: string) => string;
    timeDilation: string;
    condenseButton: string;
    loopButton: string;
    observeButton: string;
    timeLoopStatus: (echoes: number, maxEchoes: number, remainingSec: string) => string;
    elementSynthesized: (symbol: string, atomUpper: string) => string;
    newRecord: string;
    rec: string;
    jumps: (count: number) => string;
    nextLevel: (symbol: string, atom: string) => string;
    nextButtonCompact: string;
    retryButton: string;
    objectiveClear: string;
    objectiveGold: (parTimeFormatted?: string) => string;
    objectiveChallengePrefix: string;
    levelsButton: string;
    modesButton: string;
    shareCardButton: string;
    toasts: {
      bellSync: string;
      entanglementRevealed: string;
      conservationRestored: string;
      superQuanta: string;
      fission: string;
      tunnelingLeft: (remaining: number) => string;
      frameTunnelingLeft: (remaining: number) => string;
      pauliBlast: string;
      broglieCrystal: string;
      powerUps: {
        antiGravity: string;
        lowGravity: string;
        speed: string;
        duplicate: string;
        tunnel: string;
        pauli: string;
        timeDilation: string;
        condense: string;
      };
    };
  };
  modes: {
    backToMenu: string;
    title: string;
    subtitle: string;
    chronoLoopTitle: string;
    chronoLoopTag: string;
    chronoLoopDesc: string;
    chronoCompletedCount: (done: number, total: number) => string;
    cycleLabel: (sec: string, maxEchoes: number) => string;
    playLevel: string;
    bestLabel: (formatted: string) => string;
    notCleared: string;
    difficultyLabel: (difficulty: string) => string;
    schrodingerTitle: string;
    schrodingerTag: string;
    schrodingerDesc: string;
    schrodingerStatus: string;
    schrodingerCompletedCount: (done: number, total: number) => string;
    observerSpecLabel: (superposedCount: number, beamCount: number) => string;
    acceleratorTitle: string;
    acceleratorTag: string;
    acceleratorDesc: string;
    acceleratorStatus: string;
    acceleratorAction: string;
    acceleratorBestRecord: (maxZ: number, symbol: string, rooms: number) => string;
  };
  accelerator: {
    backToModes: string;
    hudTitle: string;
    roomsLabel: (count: number) => string;
    livesLabel: string;
    mutationsLabel: (count: number) => string;
    synergiesLabel: (count: number) => string;
    fusionHeader: (z: number, symbol: string, name: string) => string;
    fusionSurgeBadge: string;
    chooseMutationTitle: string;
    chooseMutationHint: string;
    keyHint: (idx: number) => string;
    synergyBadge: string;
    synergyDetected: (name: string) => string;
    runOverTitle: string;
    newRecordBadge: string;
    reachedZLabel: string;
    roomsClearedLabel: string;
    totalTimeLabel: string;
    mutationsSection: string;
    synergiesSection: string;
    noMutations: string;
    downloadCard: string;
    shareCard: string;
    cardSharedToast: string;
    cardDownloadedToast: string;
    copySummary: string;
    summaryCopied: string;
    newRun: string;
    modesHub: string;
    rarityLabel: (rarity: 'Common' | 'Rare' | 'Exotic') => string;
    energyBadge: (tev: number) => string;
    chaosBadge: (chaos: number) => string;
    surgeRoomBadge: string;
    overclockBadge: string;
    parBonusBadge: string;
    surgeHealNotice: string;
  };
  ghost: Record<GhostMode, string>;
  medals: {
    gold: { label: string; shortLabel: string };
    silver: { label: string; shortLabel: string };
    bronze: { label: string; shortLabel: string };
    none: { label: string; shortLabel: string };
  };
  duel: {
    rivalBadge: (name: string, formattedSec: string) => string;
    victoryBadge: (deltaStr: string) => string;
    defeatBadge: (deltaStr: string) => string;
    youBeat: (name: string, deltaStr: string) => string;
    rivalTime: (name: string, formattedSec: string) => string;
    challengeFriend: string;
    sendRevengeLink: string;
    rematch: string;
    modalTitleDuel: string;
    modalTitleRevenge: string;
    modalSubtitle: string;
    nicknameLabel: string;
    nicknamePlaceholder: string;
    shareNative: string;
    copyLink: string;
    linkCopied: string;
    ghostIncluded: string;
    closeLabel: string;
    closeAria: string;
    playChallenge: string;
    qrGenerating: string;
    qrHint: string;
    duelUrlAria: string;
    dailyBadge: (dateKey: string) => string;
    shareTitleDuel: string;
    shareTitleRevenge: string;
    shareText: (name: string, timeStr: string) => string;
  };
  replayCard: {
    elementSynthesized: string;
    time: string;
    jumps: string;
    specimenCard: string;
    acceleratorRecord: string;
    dailyIsotope: string;
    duelVictory: string;
    jumpSuffix: string;
  };
}

export const STRINGS: Record<Locale, Strings> = {
  en: {
    menu: {
      title: 'Quantum Hero',
      campaignLabel: 'CAMPAIGN',
      continueAtom: (z, symbol) => `Continue — Atom #${z} (${symbol})`,
      continueCampaign: (z, symbol) => `CONTINUE Z=${z} — ${symbol}`,
      starsCounter: (earned, total) => `★ ${earned} / ${total}`,
      acceleratorPillarTitle: 'PARTICLE ACCELERATOR',
      acceleratorBestCompact: (maxZ, symbol, rooms) => `MAX Z=${maxZ} (${symbol}) · ${rooms} ROOMS`,
      acceleratorNoRecord: 'ENDLESS ROGUELITE · PLAY ►',
      periodicTable: 'Periodic Table',
      quantumModes: 'Quantum Modes',
      quantumLabs: 'Quantum Labs',
      newGame: 'New Game',
      installApp: 'Install App',
      soundOn: 'SND:ON',
      soundOff: 'SND:OFF',
      muteSound: 'Mute sound',
      unmuteSound: 'Unmute sound',
      hapticsOn: 'HAPTICS: ON',
      hapticsOff: 'HAPTICS: OFF',
      disableHaptics: 'Disable haptics',
      enableHaptics: 'Enable haptics',
      fxHi: 'EFFECTS: FULL',
      fxLo: 'EFFECTS: LOW',
      enableReducedEffects: 'Enable reduced visual effects',
      enableFullEffects: 'Enable full visual effects',
      skinGameboy: 'HERO: POCKET',
      skinNeo: 'HERO: NEO',
      skinQuantum: 'HERO: QUANTUM',
      skinClassic: 'HERO: CLASSIC',
      switchSkinLabel: 'Cycle hero skin (GameBoy / Neo / Quantum / Classic)',
      switchToClassicSkin: 'Switch to Classic Retro Sprite',
      switchToQuantumSkin: 'Switch to Procedural Quantum Hero',
      switchLanguageLabel: 'Switch language to French',
      confirmResetTitle: 'New Game',
      confirmResetMessage: 'Reset all progress and medals?',
      confirmResetAction: 'Reset & Start',
      cancel: 'Cancel',
      dailyIsotopeTitle: (symbol, atom) => `DAILY ISOTOPE — ${symbol} ${atom}`,
      dailyStreak: (days) => `🔥 ${days} ${days === 1 ? 'day' : 'days'}`,
      dailyCompleted: 'Completed ✓',
      dailyBestTime: (formattedTime) => `Best ${formattedTime}`,
      dailyNextIn: (countdown) => `Next in ${countdown} UTC`,
      dailyDifficulty: (difficulty) => (difficulty === 'hard' ? 'HARD' : 'MEDIUM')
    },
    levelSelection: {
      backToMenu: '◄ MENU',
      title: 'Level Selection',
      goldIsotopes: 'Gold Isotopes:',
      totalStars: 'Stars:',
      classicTab: '[ CLASSIC ATOMS ]',
      entanglementTab: '[ ENTANGLEMENT Ψ ⊗ Ψ ]',
      ghostModeTitle: (mode) => `Ghost replay mode: ${mode}`,
      ghostDisabled: 'Ghost disabled',
      ghostEnabled: (mode) => `Ghost enabled (${mode})`,
      jumpSuffix: 'J'
    },
    periodicTable: {
      viewTable: 'Table View',
      viewPeriod: 'Period View',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      zoomReset: 'Reset zoom',
      periodShort: (p) => `P${p}`,
      periodFull: (p) => `Period ${p}`,
      lanthanides: '57–71 La–Lu',
      actinides: '89–103 Ac–Lr',
      entanglementRift: 'Ψ 110–114',
      filters: {
        all: 'All',
        incomplete: 'Incomplete',
        noGold: 'No Gold',
        nobleGases: 'Noble Gases',
        entanglementShort: 'Ψ 110–114'
      },
      preview: {
        bestTime: 'Best Time',
        bestJumps: 'Jumps',
        medal: 'Isotope',
        family: 'Family',
        mechanics: 'Mechanics',
        position: (group, period, block) => `Group ${group} · Period ${period} · ${block}-block`,
        locked: 'Locked',
        play: 'PLAY ►',
        nobleGasBadge: '✦ Noble Gas',
        signatureBadge: '★ Signature',
        entanglementBadge: 'Ψ Entangled',
        noRecord: '--:--:--',
        objectivesLabel: 'Objectives',
        objectiveClear: 'Clear',
        objectiveGold: 'Gold',
        objectiveChallenge: 'Challenge'
      },
      families: {
        noble_gas: 'Noble Gas',
        alkali_alkaline_earth: 'Alkali / Alkaline Earth',
        transition_metal: 'Transition Metal',
        nonmetal_halogen: 'Nonmetal / Halogen',
        lanthanide_actinide: 'Lanthanide / Actinide',
        metalloid: 'Metalloid',
        post_transition: 'Post-Transition Metal'
      },
      mechanicsLabels: {
        noblePlayground: 'Noble Playground',
        entanglement: 'Quantum Entanglement',
        precisionJump: 'Quantum Jump',
        tunneling: 'Tunneling Barrier',
        gravityPhase: 'Gravity & Phase',
        waveSuperposition: 'Wave Superposition',
        pauliRepulsion: 'Pauli Repulsion',
        relativisticHorizon: 'Relativistic Horizon'
      }
    },
    levelFinished: {
      customLevelFallback: 'Custom Level',
      unknownFallback: 'Unknown',
      speedrunChallenge: (atom, formattedTime) =>
        formattedTime
          ? `★ SPEEDRUN CHALLENGE: ${atom} (${formattedTime}) ★`
          : `★ SPEEDRUN CHALLENGE: ${atom} ★`,
      lastGame: 'Last game',
      allTimeBest: 'All Time Best',
      newRecord: 'New record !',
      jumpsCount: (count) => `${count} ${count === 1 ? 'jump' : 'jumps'}`,
      menu: 'Menu',
      retry: 'Retry',
      share: 'Share',
      levels: 'Levels',
      next: 'Next',
      shareCard: 'Share Card',
      cardSharedToast: 'Replay card shared!',
      cardDownloadedToast: 'Replay card PNG downloaded!',
      cardDownloadedWithLinkToast: 'Replay card PNG downloaded & link copied!',
      cardErrorToast: 'Could not generate replay card.',
      objectivesTitle: 'Objectives',
      objectiveClear: 'Reach the portal',
      objectiveGold: (parTimeFormatted) =>
        parTimeFormatted ? `Gold Medal (≤ ${parTimeFormatted})` : 'Gold Medal',
      objectiveChallengePrefix: 'CHALLENGE:',
      objectivesProgress: (done, total) => `${done} / ${total}`,
      trajectoryCaption: 'RUN TRAJECTORY · SYNTHESIS COMPLETE',
      plateEyebrow: 'ELEMENT SYNTHESIZED',
      coherentRunBadge: 'COHERENT RUN',
      patentPlateButton: 'Patent Plate'
    },
    explanation: {
      gotIt: 'Got it',
      patentPlateEyebrow: 'PATENT SPECIMEN PLATE',
      plateCode: (z) => `PLATE Z=${z}`,
      backToResults: 'Back',
      mechanicCaption: (kind) => `FIG. 1 — ${kind.toUpperCase()}`
    },
    hud: {
      restart: '[RST]',
      soundOn: 'SND:ON',
      soundOff: 'SND:OFF',
      hapticsOn: 'VIB: ON',
      hapticsOff: 'VIB: OFF',
      fxHi: 'FX: FULL',
      fxLo: 'FX: LOW',
      tiltOn: 'TILT: ON',
      tiltOff: 'TILT: OFF',
      tiltToggleLabel: 'Toggle gyroscope tilt',
      skinGameboy: 'HERO: POCKET',
      skinNeo: 'HERO: NEO',
      skinQuantum: 'HERO: QUANTUM',
      skinClassic: 'HERO: CLASSIC',
      phase: (phase) => `[PHASE: ${phase.toUpperCase()}]`,
      timeDilation: '[TIME: 0.25x]',
      condenseButton: '[CONDENSE]',
      loopButton: '[LOOP]',
      observeButton: '[OBSERVE]',
      timeLoopStatus: (echoes, maxEchoes, remainingSec) =>
        `[LOOP ${echoes}/${maxEchoes} • ${remainingSec}s]`,
      elementSynthesized: (symbol, atomUpper) => `ELEMENT SYNTHESIZED — ${symbol} ${atomUpper}`,
      newRecord: 'NEW RECORD',
      rec: 'REC',
      jumps: (count) => `JUMPS: ${count}`,
      nextLevel: (symbol, atom) => `[SPACE / TAP] NEXT: ${symbol} ${atom}`,
      nextButtonCompact: 'NEXT ▸',
      retryButton: 'RETRY ↻',
      objectiveClear: 'CLEAR',
      objectiveGold: (parTimeFormatted) =>
        parTimeFormatted ? `GOLD ≤ ${parTimeFormatted}` : 'GOLD MEDAL',
      objectiveChallengePrefix: 'CHALLENGE:',
      levelsButton: '[LEVELS]',
      modesButton: '[QUANTUM MODES]',
      shareCardButton: 'SHARE CARD',
      toasts: {
        bellSync: 'BELL SYNC ! (GOLD ISOTOPE)',
        entanglementRevealed: 'ENTANGLEMENT REVEALED !',
        conservationRestored: 'CONSERVATION ! CAGE RESTORED',
        superQuanta: 'SUPER-QUANTA !',
        fission: 'FISSION !',
        tunnelingLeft: (remaining) => `TUNNELING ! (${remaining} LEFT)`,
        frameTunnelingLeft: (remaining) => `FRAME TUNNELING ! (${remaining} LEFT)`,
        pauliBlast: 'PAULI BLAST !',
        broglieCrystal: 'BROGLIE CRYSTAL !',
        powerUps: {
          antiGravity: 'ANTI GRAVITY !',
          lowGravity: 'LOW GRAVITY !',
          speed: 'HIGH SPEED !',
          duplicate: 'CLONING !',
          tunnel: 'TUNNELING CHARGE !',
          pauli: 'PAULI BLAST !',
          timeDilation: 'TIME DILATION !',
          condense: 'BROGLIE CONDENSE ! ([CONDENSE] / [C] / SPACE)'
        }
      }
    },
    modes: {
      backToMenu: '◄ MENU',
      title: 'QUANTUM MODES',
      subtitle: 'EXPERIMENTAL PHYSICS ARENAS — CO-OP ECHOES, WAVE COLLAPSE & ENDLESS FUSION',
      chronoLoopTitle: 'CHRONO-LOOP',
      chronoLoopTag: 'CO-OP WITH YOUR PAST',
      chronoLoopDesc:
        'Rewind time with the Loop trigger to leave up to 3 physical echoes. Hold pressure plates, Ghost Surf on your past self, or trigger Temporal Pauli Blasts.',
      chronoCompletedCount: (done, total) => `${done} / ${total} CLEARED`,
      cycleLabel: (sec, maxEchoes) =>
        `${sec}s • ${maxEchoes} ${maxEchoes === 1 ? 'ECHO' : 'ECHOES'}`,
      playLevel: 'PLAY',
      bestLabel: (formatted) => `BEST ${formatted}`,
      notCleared: 'UNSOLVED',
      difficultyLabel: (difficulty) => difficulty.toUpperCase(),
      schrodingerTitle: 'SCHRODINGER LABS',
      schrodingerTag: 'WAVEFUNCTION OBSERVER',
      schrodingerDesc:
        'Superposed platforms and hazards collapse under direct tap observation or sweeping observer beams.',
      schrodingerStatus: 'SECTOR 02 ONLINE — 6 EIGENSTATE CHAMBERS',
      schrodingerCompletedCount: (done, total) => `${done} / ${total} CLEARED`,
      observerSpecLabel: (superposedCount, beamCount) =>
        beamCount > 0
          ? `${superposedCount} Ψ • ${beamCount} ${beamCount === 1 ? 'BEAM' : 'BEAMS'}`
          : `${superposedCount} Ψ ACTIVE`,
      acceleratorTitle: 'PARTICLE ACCELERATOR',
      acceleratorTag: 'ENDLESS FUSION ROGUELITE',
      acceleratorDesc:
        'Chain rapid-fire micro-chambers from Z = 1 to 118+ with quantum mutations between rooms.',
      acceleratorStatus: 'SECTOR 03 ONLINE — ENDLESS FUSION SYNCHROTRON',
      acceleratorAction: 'ENTER ACCELERATOR',
      acceleratorBestRecord: (maxZ, symbol, rooms) =>
        `BEST Z = ${maxZ} (${symbol}) • ${rooms} ${rooms === 1 ? 'ROOM' : 'ROOMS'}`
    },
    accelerator: {
      backToModes: '◄ MODES',
      hudTitle: 'ACCELERATOR',
      roomsLabel: (count) => `ROOMS ${count}`,
      livesLabel: 'QUANTA',
      mutationsLabel: (count) => `MUT ${count}`,
      synergiesLabel: (count) => `SYN ${count}`,
      fusionHeader: (z, symbol, name) => `FUSION COMPLETE → Z = ${z} (${symbol} · ${name})`,
      fusionSurgeBadge: 'PERIOD SURGE +2 Z',
      chooseMutationTitle: 'SELECT 1 QUANTUM MUTATION',
      chooseMutationHint: 'TAP A CARD FOR ZERO-CUT LAUNCH',
      keyHint: (idx) => `[${idx}]`,
      synergyBadge: 'SYNERGY !',
      synergyDetected: (name) => `SYNERGY: ${name}`,
      runOverTitle: 'BEAM COLLAPSED — RUN SUMMARY',
      newRecordBadge: '★ NEW RECORD ★',
      reachedZLabel: 'MAX ATOMIC NUMBER',
      roomsClearedLabel: 'CHAMBERS CLEARED',
      totalTimeLabel: 'TOTAL RUN TIME',
      mutationsSection: 'ACTIVE MUTATIONS',
      synergiesSection: 'UNLOCKED SYNERGIES',
      noMutations: 'NO MUTATIONS ACQUIRED',
      downloadCard: 'DOWNLOAD CARD',
      shareCard: 'SHARE CARD',
      cardSharedToast: 'Accelerator card shared!',
      cardDownloadedToast: 'Accelerator card PNG downloaded!',
      copySummary: 'COPY SUMMARY',
      summaryCopied: 'SUMMARY COPIED!',
      newRun: 'NEW RUN',
      modesHub: 'MODES',
      rarityLabel: (rarity) => rarity.toUpperCase(),
      energyBadge: (tev) => `${tev} TeV`,
      chaosBadge: (chaos) => `CHAOS +${chaos}`,
      surgeRoomBadge: 'SURGE',
      overclockBadge: 'OVERCLOCK',
      parBonusBadge: 'PAR BONUS',
      surgeHealNotice: '+1 Quantum Restored'
    },
    ghost: {
      off: '[GHOST: OFF]',
      optimal: '[GHOST: OPTIMAL]',
      best: '[GHOST: BEST]',
      swarm: '[GHOST: SWARM]'
    },
    medals: {
      gold: { label: 'Quantum Isotope (Gold)', shortLabel: 'GOLD' },
      silver: { label: 'Pure Isotope (Silver)', shortLabel: 'SILVER' },
      bronze: { label: 'Stable Isotope (Bronze)', shortLabel: 'BRONZE' },
      none: { label: 'Not synthesized', shortLabel: '--' }
    },
    duel: {
      rivalBadge: (name, formattedSec) => `VS ${name} — ${formattedSec}`,
      victoryBadge: (deltaStr) => `VICTORY ${deltaStr}`,
      defeatBadge: (deltaStr) => `DEFEAT ${deltaStr}`,
      youBeat: (name, deltaStr) => `YOU BEAT ${name} BY ${deltaStr}!`,
      rivalTime: (name, formattedSec) => `RIVAL ${name}: ${formattedSec}`,
      challengeFriend: 'Challenge a Friend',
      sendRevengeLink: 'SEND REVENGE LINK',
      rematch: 'Rematch',
      modalTitleDuel: 'GHOST TENNIS DUEL',
      modalTitleRevenge: 'SEND REVENGE LINK',
      modalSubtitle: 'Send this duel link to challenge a friend',
      nicknameLabel: 'YOUR TAG',
      nicknamePlaceholder: 'ALPHA',
      shareNative: 'SHARE',
      copyLink: 'COPY LINK',
      linkCopied: '★ DUEL LINK COPIED TO CLIPBOARD! ★',
      ghostIncluded: '★ YOUR GHOST TRAJECTORY IS ENCODED IN THIS LINK ★',
      closeLabel: 'CLOSE',
      closeAria: 'Close',
      playChallenge: 'PLAY CHALLENGE ▶',
      qrGenerating: 'GENERATING QR CODE...',
      qrHint: 'SCAN WITH A SMARTPHONE CAMERA',
      duelUrlAria: 'Duel URL',
      dailyBadge: (dateKey) => `DAILY ISOTOPE ${dateKey}`,
      shareTitleDuel: 'Quantum Hero — Ghost Tennis Duel',
      shareTitleRevenge: 'Quantum Hero — Revenge Duel!',
      shareText: (name, timeStr) => `Beat ${name}'s ${timeStr} ghost run in Quantum Hero!`
    },
    replayCard: {
      elementSynthesized: 'ELEMENT SYNTHESIZED',
      time: 'TIME',
      jumps: 'JUMPS',
      specimenCard: 'ISOTOPE SPECIMEN CARD',
      acceleratorRecord: 'ACCELERATOR RUN RECORD',
      dailyIsotope: 'DAILY ISOTOPE',
      duelVictory: 'DUEL VICTORY',
      jumpSuffix: 'J'
    }
  },
  fr: {
    menu: {
      title: 'Quantum Hero',
      campaignLabel: 'CAMPAGNE',
      continueAtom: (z, symbol) => `Continuer — Atome #${z} (${symbol})`,
      continueCampaign: (z, symbol) => `CONTINUER Z=${z} — ${symbol}`,
      starsCounter: (earned, total) => `★ ${earned} / ${total}`,
      acceleratorPillarTitle: 'ACCÉLÉRATEUR',
      acceleratorBestCompact: (maxZ, symbol, rooms) =>
        `MAX Z=${maxZ} (${symbol}) · ${rooms} SALLES`,
      acceleratorNoRecord: 'ROGUELITE INFINI · JOUER ►',
      periodicTable: 'Tableau Périodique',
      quantumModes: 'Modes Quantiques',
      quantumLabs: 'Labs Quantiques',
      newGame: 'Nouvelle Partie',
      installApp: "Installer l'app",
      soundOn: 'SON:ON',
      soundOff: 'SON:OFF',
      muteSound: 'Couper le son',
      unmuteSound: 'Activer le son',
      hapticsOn: 'VIBRATIONS : OUI',
      hapticsOff: 'VIBRATIONS : NON',
      disableHaptics: 'Désactiver les vibrations',
      enableHaptics: 'Activer les vibrations',
      fxHi: 'EFFETS : MAX',
      fxLo: 'EFFETS : DOUX',
      enableReducedEffects: 'Activer les effets visuels réduits',
      enableFullEffects: 'Activer tous les effets visuels',
      skinGameboy: 'HÉROS : POCKET',
      skinNeo: 'HÉROS : NÉO',
      skinQuantum: 'HÉROS : QUANTUM',
      skinClassic: 'HÉROS : CLASSIQUE',
      switchSkinLabel: 'Changer le skin du héros (GameBoy / Neo / Quantum / Classic)',
      switchToClassicSkin: 'Passer au sprite rétro Classic',
      switchToQuantumSkin: 'Passer au héros quantique procédural',
      switchLanguageLabel: 'Passer la langue en anglais',
      confirmResetTitle: 'Nouvelle Partie',
      confirmResetMessage: 'Réinitialiser toute la progression et les médailles ?',
      confirmResetAction: 'Réinitialiser',
      cancel: 'Annuler',
      dailyIsotopeTitle: (symbol, atom) => `ISOTOPE DU JOUR — ${symbol} ${atom}`,
      dailyStreak: (days) => `🔥 ${days} ${days === 1 ? 'jour' : 'jours'}`,
      dailyCompleted: 'Complété ✓',
      dailyBestTime: (formattedTime) => `Record ${formattedTime}`,
      dailyNextIn: (countdown) => `Prochain dans ${countdown} UTC`,
      dailyDifficulty: (difficulty) => (difficulty === 'hard' ? 'DIFFICILE' : 'MOYEN')
    },
    levelSelection: {
      backToMenu: '◄ MENU',
      title: 'Sélection des Niveaux',
      goldIsotopes: "Isotopes d'Or :",
      totalStars: 'Étoiles :',
      classicTab: '[ ATOMES CLASSIQUES ]',
      entanglementTab: '[ INTRICATION Ψ ⊗ Ψ ]',
      ghostModeTitle: (mode) => `Mode fantôme : ${mode}`,
      ghostDisabled: 'Fantôme désactivé',
      ghostEnabled: (mode) => `Fantôme activé (${mode})`,
      jumpSuffix: 'S'
    },
    periodicTable: {
      viewTable: 'Vue Tableau',
      viewPeriod: 'Vue Période',
      zoomIn: 'Zoomer',
      zoomOut: 'Dézoomer',
      zoomReset: 'Réinitialiser le zoom',
      periodShort: (p) => `P${p}`,
      periodFull: (p) => `Période ${p}`,
      lanthanides: '57–71 La–Lu',
      actinides: '89–103 Ac–Lr',
      entanglementRift: 'Ψ 110–114',
      filters: {
        all: 'Tous',
        incomplete: 'Non complétés',
        noGold: 'Sans Or',
        nobleGases: 'Gaz Nobles',
        entanglementShort: 'Ψ 110–114'
      },
      preview: {
        bestTime: 'Meilleur temps',
        bestJumps: 'Sauts',
        medal: 'Isotope',
        family: 'Famille',
        mechanics: 'Mécaniques',
        position: (group, period, block) => `Groupe ${group} · Période ${period} · bloc ${block}`,
        locked: 'Verrouillé',
        play: 'JOUER ►',
        nobleGasBadge: '✦ Gaz Noble',
        signatureBadge: '★ Signature',
        entanglementBadge: 'Ψ Intriqué',
        noRecord: '--:--:--',
        objectivesLabel: 'Objectifs',
        objectiveClear: 'Validé',
        objectiveGold: 'Or',
        objectiveChallenge: 'Défi'
      },
      families: {
        noble_gas: 'Gaz Noble',
        alkali_alkaline_earth: 'Alcalin / Alcalino-terreux',
        transition_metal: 'Métal de transition',
        nonmetal_halogen: 'Non-métal / Halogène',
        lanthanide_actinide: 'Lanthanide / Actinide',
        metalloid: 'Métalloïde',
        post_transition: 'Métal pauvre'
      },
      mechanicsLabels: {
        noblePlayground: 'Sanctuaire Gaz Noble',
        entanglement: 'Intrication Quantique',
        precisionJump: 'Saut Quantique',
        tunneling: 'Effet Tunnel',
        gravityPhase: 'Gravité & Phase',
        waveSuperposition: 'Superposition Ondulatoire',
        pauliRepulsion: 'Répulsion de Pauli',
        relativisticHorizon: 'Horizon Relativiste'
      }
    },
    levelFinished: {
      customLevelFallback: 'Niveau Personnalisé',
      unknownFallback: 'Inconnu',
      speedrunChallenge: (atom, formattedTime) =>
        formattedTime
          ? `★ DÉFI SPEEDRUN : ${atom} (${formattedTime}) ★`
          : `★ DÉFI SPEEDRUN : ${atom} ★`,
      lastGame: 'Dernière partie',
      allTimeBest: 'Meilleur temps',
      newRecord: 'Nouveau record !',
      jumpsCount: (count) => `${count} ${count === 1 ? 'saut' : 'sauts'}`,
      menu: 'Menu',
      retry: 'Rejouer',
      share: 'Partager',
      levels: 'Niveaux',
      next: 'Suivant',
      shareCard: 'Partager la Carte',
      cardSharedToast: 'Carte replay partagée !',
      cardDownloadedToast: 'Carte replay PNG téléchargée !',
      cardDownloadedWithLinkToast: 'Carte replay PNG téléchargée et lien copié !',
      cardErrorToast: 'Impossible de générer la carte replay.',
      objectivesTitle: 'Objectifs',
      objectiveClear: 'Atteindre le portail',
      objectiveGold: (parTimeFormatted) =>
        parTimeFormatted ? `Médaille Or (≤ ${parTimeFormatted})` : 'Médaille Or',
      objectiveChallengePrefix: 'DÉFI :',
      objectivesProgress: (done, total) => `${done} / ${total}`,
      trajectoryCaption: 'TRAJECTOIRE DU RUN · SYNTHÈSE TERMINÉE',
      plateEyebrow: 'ÉLÉMENT SYNTHÉTISÉ',
      coherentRunBadge: 'RUN COHÉRENT',
      patentPlateButton: 'Planche de Brevet'
    },
    explanation: {
      gotIt: 'Compris',
      patentPlateEyebrow: 'PLANCHE DE BREVET',
      plateCode: (z) => `PLANCHE Z=${z}`,
      backToResults: 'Retour',
      mechanicCaption: (kind) => `FIG. 1 — ${kind.toUpperCase()}`
    },
    hud: {
      restart: '[RST]',
      soundOn: 'SON:ON',
      soundOff: 'SON:OFF',
      hapticsOn: 'VIB : OUI',
      hapticsOff: 'VIB : NON',
      fxHi: 'FX : MAX',
      fxLo: 'FX : DOUX',
      tiltOn: 'INCL : OUI',
      tiltOff: 'INCL : NON',
      tiltToggleLabel: 'Activer ou désactiver l’inclinaison',
      skinGameboy: 'HÉROS : POCKET',
      skinNeo: 'HÉROS : NÉO',
      skinQuantum: 'HÉROS : QUANTUM',
      skinClassic: 'HÉROS : CLASSIQUE',
      phase: (phase) => `[PHASE : ${phase.toUpperCase()}]`,
      timeDilation: '[TEMPS : 0.25x]',
      condenseButton: '[CONDENSE]',
      loopButton: '[BOUCLE]',
      observeButton: '[OBSERVER]',
      timeLoopStatus: (echoes, maxEchoes, remainingSec) =>
        `[BOUCLE ${echoes}/${maxEchoes} • ${remainingSec}s]`,
      elementSynthesized: (symbol, atomUpper) => `ÉLÉMENT SYNTHÉTISÉ — ${symbol} ${atomUpper}`,
      newRecord: 'NOUVEAU RECORD',
      rec: 'REC',
      jumps: (count) => `SAUTS : ${count}`,
      nextLevel: (symbol, atom) => `[ESPACE / TAP] SUIVANT : ${symbol} ${atom}`,
      nextButtonCompact: 'SUIVANT ▸',
      retryButton: 'REJOUER ↻',
      objectiveClear: 'COMPLÉTÉ',
      objectiveGold: (parTimeFormatted) =>
        parTimeFormatted ? `OR ≤ ${parTimeFormatted}` : 'MÉDAILLE OR',
      objectiveChallengePrefix: 'DÉFI :',
      levelsButton: '[NIVEAUX]',
      modesButton: '[MODES QUANTIQUES]',
      shareCardButton: 'CARTE PNG',
      toasts: {
        bellSync: "SYNCHRO BELL ! (ISOTOPE D'OR)",
        entanglementRevealed: 'INTRICATION RÉVÉLÉE !',
        conservationRestored: 'CONSERVATION ! CAGE RESTAURÉE',
        superQuanta: 'SUPER-QUANTA !',
        fission: 'FISSION !',
        tunnelingLeft: (remaining) => `EFFET TUNNEL ! (${remaining} REST.)`,
        frameTunnelingLeft: (remaining) => `TUNNEL BORDURE ! (${remaining} REST.)`,
        pauliBlast: 'ONDE DE PAULI !',
        broglieCrystal: 'CRISTAL DE BROGLIE !',
        powerUps: {
          antiGravity: 'ANTI-GRAVITÉ !',
          lowGravity: 'GRAVITÉ RÉDUITE !',
          speed: 'HAUTE VITESSE !',
          duplicate: 'CLONAGE !',
          tunnel: 'CHARGE TUNNEL !',
          pauli: 'ONDE DE PAULI !',
          timeDilation: 'DILATATION TEMPORELLE !',
          condense: 'CONDENSATION BROGLIE ! ([CONDENSE] / [C] / ESPACE)'
        }
      }
    },
    modes: {
      backToMenu: '◄ MENU',
      title: 'MODES QUANTIQUES',
      subtitle: 'ARÈNES EXPÉRIMENTALES — ÉCHOS TEMPOREELS, OBSERVATEUR & ACCÉLÉRATEUR INFINI',
      chronoLoopTitle: 'CHRONO-LOOP',
      chronoLoopTag: 'CO-OP AVEC TON PASSÉ',
      chronoLoopDesc:
        'Rembobine avec la commande Boucle pour laisser jusqu’à 3 échos physiques. Maintiens les plaques, surfe sur ton passé ou déclenche la répulsion de Pauli temporelle.',
      chronoCompletedCount: (done, total) => `${done} / ${total} RÉSOLUS`,
      cycleLabel: (sec, maxEchoes) =>
        `${sec}s • ${maxEchoes} ${maxEchoes === 1 ? 'ÉCHO' : 'ÉCHOS'}`,
      playLevel: 'JOUER',
      bestLabel: (formatted) => `RECORD ${formatted}`,
      notCleared: 'NON RÉSOLU',
      difficultyLabel: (difficulty) => {
        const lower = difficulty.toLowerCase();
        if (lower === 'starter' || lower === 'easy') return 'INITIATION';
        if (lower === 'standard' || lower === 'medium') return 'STANDARD';
        if (lower === 'hard' || lower === 'expert') return 'EXPERT';
        if (lower === 'master') return 'MAÎTRE';
        return difficulty.toUpperCase();
      },
      schrodingerTitle: 'LABOS SCHRODINGER',
      schrodingerTag: 'OBSERVATEUR QUANTIQUE',
      schrodingerDesc:
        'Plateformes et piques en superposition : un tap d’observation ou un faisceau effondre la fonction d’onde dans l’état dominant.',
      schrodingerStatus: 'SECTEUR 02 ACTIF — 6 CHAMBRES D’ÉTATS PROPRES',
      schrodingerCompletedCount: (done, total) => `${done} / ${total} RÉSOLUS`,
      observerSpecLabel: (superposedCount, beamCount) =>
        beamCount > 0
          ? `${superposedCount} Ψ • ${beamCount} ${beamCount === 1 ? 'FAISCEAU' : 'FAISCEAUX'}`
          : `${superposedCount} Ψ ACTIF`,
      acceleratorTitle: 'ACCÉLÉRATEUR DE PARTICULES',
      acceleratorTag: 'ROGUELITE FUSION INFINI',
      acceleratorDesc:
        'Enchaîne des micro-salles nerveuses de Z = 1 à 118+ avec mutations quantiques entre chaque salle.',
      acceleratorStatus: 'SECTEUR 03 ACTIF — SYNCHROTRON DE FUSION INFINI',
      acceleratorAction: "LANCER L'ACCÉLÉRATEUR",
      acceleratorBestRecord: (maxZ, symbol, rooms) =>
        `RECORD Z = ${maxZ} (${symbol}) • ${rooms} ${rooms === 1 ? 'SALLE' : 'SALLES'}`
    },
    accelerator: {
      backToModes: '◄ MODES',
      hudTitle: 'ACCÉLÉRATEUR',
      roomsLabel: (count) => `SALLES ${count}`,
      livesLabel: 'QUANTA',
      mutationsLabel: (count) => `MUT ${count}`,
      synergiesLabel: (count) => `SYN ${count}`,
      fusionHeader: (z, symbol, name) => `FUSION RÉUSSIE → Z = ${z} (${symbol} · ${name})`,
      fusionSurgeBadge: 'SAUT DE PÉRIODE +2 Z',
      chooseMutationTitle: 'CHOISIS 1 MUTATION QUANTIQUE',
      chooseMutationHint: 'TAPE UNE CARTE POUR ENCHAÎNER ZERO-CUT',
      keyHint: (idx) => `[${idx}]`,
      synergyBadge: 'SYNERGIE !',
      synergyDetected: (name) => `SYNERGIE : ${name}`,
      runOverTitle: 'FAISCEAU EFFONDRÉ — RÉSUMÉ DU RUN',
      newRecordBadge: '★ NOUVEAU RECORD ★',
      reachedZLabel: 'NUMÉRO ATOMIQUE ATTEINT',
      roomsClearedLabel: 'SALLES FRANCHIES',
      totalTimeLabel: 'TEMPS TOTAL',
      mutationsSection: 'MUTATIONS ACTIVES',
      synergiesSection: 'SYNERGIES DÉBLOQUÉES',
      noMutations: 'AUCUNE MUTATION ACQUISE',
      downloadCard: 'TÉLÉCHARGER CARTE',
      shareCard: 'PARTAGER LA CARTE',
      cardSharedToast: 'Carte accélérateur partagée !',
      cardDownloadedToast: 'Carte accélérateur PNG téléchargée !',
      copySummary: 'COPIER RÉSUMÉ',
      summaryCopied: 'RÉSUMÉ COPIÉ !',
      newRun: 'NOUVEAU RUN',
      modesHub: 'MODES',
      rarityLabel: (rarity) =>
        rarity === 'Common' ? 'COMMUNE' : rarity === 'Rare' ? 'RARE' : 'EXOTIQUE',
      energyBadge: (tev) => `${tev} TeV`,
      chaosBadge: (chaos) => `CHAOS +${chaos}`,
      surgeRoomBadge: 'SURTENSION',
      overclockBadge: 'SURCADENCE',
      parBonusBadge: 'BONUS PAR',
      surgeHealNotice: '+1 Quantum Restauré'
    },
    ghost: {
      off: '[FANTÔME : OFF]',
      optimal: '[FANTÔME : OPTIMAL]',
      best: '[FANTÔME : RECORD]',
      swarm: '[FANTÔME : ESSAIM]'
    },
    medals: {
      gold: { label: 'Isotope Quantique (Or)', shortLabel: 'OR' },
      silver: { label: 'Isotope Pur (Argent)', shortLabel: 'ARGENT' },
      bronze: { label: 'Isotope Stable (Bronze)', shortLabel: 'BRONZE' },
      none: { label: 'Non synthétisé', shortLabel: '--' }
    },
    duel: {
      rivalBadge: (name, formattedSec) => `VS ${name} — ${formattedSec}`,
      victoryBadge: (deltaStr) => `VICTOIRE ${deltaStr}`,
      defeatBadge: (deltaStr) => `DÉFAITE ${deltaStr}`,
      youBeat: (name, deltaStr) => `TU AS BATTU ${name} DE ${deltaStr} !`,
      rivalTime: (name, formattedSec) => `RIVAL ${name} : ${formattedSec}`,
      challengeFriend: 'Défier un ami',
      sendRevengeLink: 'ENVOYER LIEN REVANCHE',
      rematch: 'Revanche',
      modalTitleDuel: 'DUEL GHOST TENNIS',
      modalTitleRevenge: 'LIEN DE REVANCHE',
      modalSubtitle: 'Envoie ce lien de duel pour défier un ami',
      nicknameLabel: 'TON PSEUDO',
      nicknamePlaceholder: 'ALPHA',
      shareNative: 'PARTAGER',
      copyLink: 'COPIER LE LIEN',
      linkCopied: '★ LIEN DE DUEL COPIÉ ! ★',
      ghostIncluded: '★ TA TRAJECTOIRE FANTÔME EST INCLUSE DANS CE LIEN ★',
      closeLabel: 'FERMER',
      closeAria: 'Fermer',
      playChallenge: 'JOUER LE DÉFI ▶',
      qrGenerating: 'GÉNÉRATION DU QR...',
      qrHint: 'SCANNER AVEC UN SMARTPHONE',
      duelUrlAria: 'Lien du duel',
      dailyBadge: (dateKey) => `ISOTOPE DU JOUR ${dateKey}`,
      shareTitleDuel: 'Quantum Hero — Duel Ghost Tennis',
      shareTitleRevenge: 'Quantum Hero — Duel Revanche !',
      shareText: (name, timeStr) => `Bats le run fantôme de ${name} (${timeStr}) sur Quantum Hero !`
    },
    replayCard: {
      elementSynthesized: 'ÉLÉMENT SYNTHÉTISÉ',
      time: 'TEMPS',
      jumps: 'SAUTS',
      specimenCard: 'CARTE SPÉCIMEN ISOTOPE',
      acceleratorRecord: 'ARCHIVE ACCÉLÉRATEUR',
      dailyIsotope: 'ISOTOPE DU JOUR',
      duelVictory: 'VICTOIRE DUEL',
      jumpSuffix: 'S'
    }
  }
};

export function getStrings(locale: Locale = 'en'): Strings {
  return STRINGS[locale] ?? STRINGS.en;
}
