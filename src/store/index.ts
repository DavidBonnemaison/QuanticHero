import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Locale } from '../i18n/strings';
import { computeObjectivesCount } from '../mechanics/quantumChallenges';
import { getPreviousDateKey } from '../services/DailyIsotopeService';
import { bestMedal } from '../services/MedalService';
import {
  ENTANGLEMENT_LEVEL_MAX,
  getNextLevelId,
  isEntanglementLevelId
} from '../tools/levelProgression';
import type {
  AcceleratorBestRecord,
  DailyScoreEntry,
  DailyStreakState,
  DuelChallenge,
  GhostMode,
  HeroSkin,
  IsotopeMedal,
  LastRunSummary,
  LevelData,
  ScoreItem
} from '../types';

export { getNextLevelId, isEntanglementLevelId };
export type {
  AcceleratorBestRecord,
  DailyScoreEntry,
  DailyStreakState,
  DuelChallenge,
  GhostMode,
  HeroSkin,
  LastRunSummary,
  Locale
};

export interface PendingDuelShare {
  duel: DuelChallenge;
  isRevenge: boolean;
}

export interface GameStoreState {
  currentLevel: number;
  maxLevel: number;
  maxEntanglementLevel: number;
  scores: Record<number, ScoreItem>;
  isMuted: boolean;
  hapticsEnabled: boolean;
  reducedEffects: boolean;
  tiltEnabled: boolean;
  heroSkin: HeroSkin;
  ghostMode: GhostMode;
  ghostEnabled: boolean;
  locale: Locale;
  sharedLevel: LevelData | null;
  activeDuel: DuelChallenge | null;
  lastRun: LastRunSummary | null;
  pendingDuelShare: PendingDuelShare | null;
  customModeScores: Record<string, ScoreItem>;
  dailyHistory: Record<string, DailyScoreEntry>;
  dailyStreak: DailyStreakState;
  acceleratorBest: AcceleratorBestRecord | null;
  completedGestureHints: string[];
  transitionOrigin: { nx: number; ny: number } | null;
  touchControlScheme: 'one-thumb' | 'two-thumb';
  thumbDeckCollapsed: boolean;
  invertTouchAntiGravity: boolean;
  checkpointSplits: Record<string, number[]>;
  pureSpectra: Record<number, boolean>;
}

export interface RecordScoreMeta {
  jumpCount?: number;
  switchCount?: number;
  medal?: IsotopeMedal;
  coherentRun?: boolean;
  styleScore?: number;
  challengeCleared?: boolean;
}

export interface GameStoreActions {
  updateCurrentLevel: (lvl: number) => void;
  updateMaxLevel: (lvl: number) => void;
  updateMaxEntanglementLevel: (lvl: number) => void;
  resetGame: () => void;
  recordScore: (
    level: number,
    score: number,
    ghostTrajectory?: string,
    meta?: RecordScoreMeta
  ) => void;
  recordCustomModeScore: (
    modeLevelId: string,
    score: number,
    ghostTrajectory?: string,
    meta?: RecordScoreMeta
  ) => void;
  recordDailyScore: (
    dateKey: string,
    timeMs: number,
    jumps: number,
    medal: IsotopeMedal,
    ghostTrajectory?: string
  ) => void;
  recordCoherenceResult: (level: number, styleScore: number, coherentRun: boolean) => void;
  saveGhostTrajectory: (level: number, trajectory: string) => void;
  setSharedLevel: (level: LevelData | null) => void;
  setActiveDuel: (duel: DuelChallenge | null) => void;
  setLastRun: (run: LastRunSummary | null) => void;
  setPendingDuelShare: (share: PendingDuelShare | null) => void;
  setTransitionOrigin: (origin: { nx: number; ny: number } | null) => void;
  markGestureHintCompleted: (hintId: string) => void;
  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
  toggleHaptics: () => void;
  setHapticsEnabled: (enabled: boolean) => void;
  toggleReducedEffects: () => void;
  setReducedEffects: (reduced: boolean) => void;
  toggleTiltEnabled: () => void;
  setTiltEnabled: (enabled: boolean) => void;
  setHeroSkin: (skin: HeroSkin) => void;
  toggleHeroSkin: () => void;
  toggleGhost: (hasPersonalBest?: boolean, hasSwarm?: boolean) => void;
  setGhostMode: (mode: GhostMode) => void;
  setGhostEnabled: (enabled: boolean) => void;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  unlockBellSync: (level: number) => void;
  setTouchControlScheme: (scheme: 'one-thumb' | 'two-thumb') => void;
  setThumbDeckCollapsed: (collapsed: boolean) => void;
  setInvertTouchAntiGravity: (invert: boolean) => void;
  recordCheckpointSplit: (levelId: string, index: number, elapsedMs: number) => void;
  recordPureSpectrum: (z: number) => void;
  recordAcceleratorRun: (run: {
    maxZ: number;
    roomsCleared: number;
    totalTimeMs: number;
    mutations: string[];
    dateIso?: string;
  }) => boolean;
}

export type GameStore = GameStoreState & GameStoreActions;

const customStorage = {
  getItem: (name: string): string | null => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(name);
    if (!raw) {
      return null;
    }
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && 'state' in parsed) {
        return raw;
      }
      // Migrate legacy Redux-persist format if present
      const game = parsed.game
        ? typeof parsed.game === 'string'
          ? JSON.parse(parsed.game)
          : parsed.game
        : {};
      const score = parsed.score
        ? typeof parsed.score === 'string'
          ? JSON.parse(parsed.score)
          : parsed.score
        : {};

      const migrated = {
        state: {
          currentLevel: game.currentLevel ?? 0,
          maxLevel: game.maxLevel ?? 1,
          maxEntanglementLevel: parsed.state?.maxEntanglementLevel ?? 110,
          scores: score ?? {},
          isMuted: parsed.isMuted ?? false,
          hapticsEnabled: parsed.hapticsEnabled ?? true,
          reducedEffects: parsed.reducedEffects ?? false,
          tiltEnabled: parsed.tiltEnabled ?? true,
          heroSkin: (parsed.heroSkin === 'classic' ? 'classic' : 'nucleus') as HeroSkin,
          ghostMode: (parsed.state?.ghostMode ??
            (parsed.state?.ghostEnabled === false ? 'off' : 'swarm')) as GhostMode,
          ghostEnabled:
            parsed.state?.ghostEnabled ??
            (parsed.state?.ghostMode ? parsed.state.ghostMode !== 'off' : true),
          locale: (parsed.state?.locale === 'fr' ? 'fr' : 'en') as Locale
        },
        version: 0
      };
      return JSON.stringify(migrated);
    } catch {
      return raw;
    }
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.setItem(name, value);
    } catch {
      try {
        const parsed = JSON.parse(value) as {
          state?: { dailyHistory?: Record<string, Record<string, unknown>> };
        };
        const history = parsed?.state?.dailyHistory;
        if (history && typeof history === 'object') {
          const sortedKeys = Object.keys(history).sort();
          // Keep only the 14 most recent daily ghosts on first retry
          const cutoff = Math.max(0, sortedKeys.length - 14);
          for (let i = 0; i < cutoff; i++) {
            history[sortedKeys[i]].ghostTrajectory = undefined;
          }
          const prunedValue = JSON.stringify(parsed);
          try {
            window.localStorage.setItem(name, prunedValue);
            return;
          } catch {
            // Strip all dailyHistory ghosts as last resort
            for (const key of sortedKeys) {
              history[key].ghostTrajectory = undefined;
            }
            window.localStorage.setItem(name, JSON.stringify(parsed));
          }
        }
      } catch {
        // Storage unavailable (e.g. private browsing strict quota) — degrade gracefully without crashing
      }
    }
  },
  removeItem: (name: string): void => {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // ignore storage removal errors
      }
    }
  }
};

export const useGameStore = create<GameStore>()(
  persist(
    (set, _get) => ({
      currentLevel: 0,
      maxLevel: 1,
      maxEntanglementLevel: 110,
      scores: {},
      sharedLevel: null,
      activeDuel: null,
      lastRun: null,
      pendingDuelShare: null,
      isMuted: false,
      hapticsEnabled: true,
      reducedEffects: false,
      tiltEnabled: true,
      heroSkin: 'nucleus',
      ghostMode: 'swarm',
      ghostEnabled: true,
      locale: 'en',
      customModeScores: {},
      completedGestureHints: [],
      transitionOrigin: null,
      touchControlScheme: 'one-thumb',
      thumbDeckCollapsed: false,
      invertTouchAntiGravity: true,
      checkpointSplits: {},
      pureSpectra: {},
      dailyHistory: {},
      dailyStreak: {
        current: 0,
        longest: 0,
        lastCompletedDate: null
      },
      acceleratorBest: null,

      toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
      setMuted: (muted: boolean) => set({ isMuted: muted }),

      toggleHaptics: () => set((state) => ({ hapticsEnabled: !state.hapticsEnabled })),
      setHapticsEnabled: (enabled: boolean) => set({ hapticsEnabled: enabled }),

      toggleReducedEffects: () => set((state) => ({ reducedEffects: !state.reducedEffects })),
      setReducedEffects: (reduced: boolean) => set({ reducedEffects: reduced }),

      toggleTiltEnabled: () => set((state) => ({ tiltEnabled: !state.tiltEnabled })),
      setTiltEnabled: (enabled: boolean) => set({ tiltEnabled: enabled }),

      setHeroSkin: (skin: HeroSkin) =>
        set({ heroSkin: skin === 'classic' ? 'classic' : 'nucleus' }),
      toggleHeroSkin: () =>
        set((state) => ({
          heroSkin: state.heroSkin === 'nucleus' ? 'classic' : 'nucleus'
        })),

      setLocale: (locale: Locale) => set({ locale }),
      toggleLocale: () => set((state) => ({ locale: state.locale === 'en' ? 'fr' : 'en' })),

      toggleGhost: (hasPersonalBest?: boolean, _hasSwarm = false) =>
        set((state) => {
          let canUseBest = hasPersonalBest;
          if (canUseBest === undefined) {
            const curScore = state.scores[state.currentLevel];
            canUseBest = Boolean(curScore?.ghostTrajectory && curScore?.best && curScore.best > 0);
          }

          let nextMode: GhostMode;
          const currentMode = state.ghostMode ?? (state.ghostEnabled ? 'swarm' : 'off');
          if (currentMode === 'swarm') {
            nextMode = 'optimal';
          } else if (currentMode === 'optimal') {
            nextMode = canUseBest ? 'best' : 'off';
          } else if (currentMode === 'best') {
            nextMode = 'off';
          } else {
            nextMode = 'swarm';
          }

          return {
            ghostMode: nextMode,
            ghostEnabled: nextMode !== 'off'
          };
        }),

      setGhostMode: (mode: GhostMode) =>
        set({
          ghostMode: mode,
          ghostEnabled: mode !== 'off'
        }),

      setGhostEnabled: (enabled: boolean) =>
        set({
          ghostEnabled: enabled,
          ghostMode: enabled ? 'swarm' : 'off'
        }),

      unlockBellSync: (level: number) =>
        set((state) => {
          const prevItem = state.scores[level] ?? { best: 0, last: 0 };
          const nextItem: ScoreItem = {
            ...prevItem,
            medal: bestMedal(prevItem.medal, 'gold'),
            bellSync: true
          };
          nextItem.objectivesCount = computeObjectivesCount(nextItem);
          return {
            scores: {
              ...state.scores,
              [level]: nextItem
            }
          };
        }),

      updateCurrentLevel: (lvl: number) => set({ currentLevel: Number(lvl) }),

      updateMaxLevel: (lvl: number) => set({ maxLevel: Number(lvl) }),

      updateMaxEntanglementLevel: (lvl: number) => set({ maxEntanglementLevel: Number(lvl) }),

      resetGame: () =>
        set({
          currentLevel: 0,
          maxLevel: 1,
          maxEntanglementLevel: 110,
          scores: {},
          sharedLevel: null,
          activeDuel: null,
          lastRun: null,
          pendingDuelShare: null,
          customModeScores: {},
          dailyHistory: {},
          dailyStreak: {
            current: 0,
            longest: 0,
            lastCompletedDate: null
          },
          acceleratorBest: null
        }),

      recordAcceleratorRun: ({ maxZ, roomsCleared, totalTimeMs, mutations, dateIso }) => {
        let isNewRecord = false;
        set((state) => {
          const prev = state.acceleratorBest;
          const sanitizedZ = Math.max(1, Math.floor(maxZ));
          const sanitizedRooms = Math.max(0, Math.floor(roomsCleared));
          const sanitizedTime = Math.max(0, Math.round(totalTimeMs));

          const prevRooms = prev?.bestRooms ?? prev?.bestScore ?? 0;
          const beatsPrev =
            !prev ||
            sanitizedZ > prev.maxZ ||
            (sanitizedZ === prev.maxZ && sanitizedRooms > prevRooms) ||
            (sanitizedZ === prev.maxZ &&
              sanitizedRooms === prevRooms &&
              sanitizedTime > 0 &&
              (prev.bestTimeMs <= 0 || sanitizedTime < prev.bestTimeMs));

          const sameRunWithMoreMutations =
            Boolean(prev) &&
            sanitizedZ === prev?.maxZ &&
            sanitizedRooms === prevRooms &&
            sanitizedTime === prev?.bestTimeMs &&
            mutations.length > (prev?.mutations?.length ?? 0);

          if (!beatsPrev && !sameRunWithMoreMutations) {
            return state;
          }

          if (beatsPrev) {
            isNewRecord = true;
          }
          return {
            acceleratorBest: {
              maxZ: sanitizedZ,
              bestScore: sanitizedRooms,
              bestRooms: sanitizedRooms,
              bestTimeMs: sanitizedTime,
              mutations: [...mutations],
              dateIso: dateIso ?? prev?.dateIso ?? new Date().toISOString()
            }
          };
        });
        return isNewRecord;
      },

      recordDailyScore: (
        dateKey: string,
        timeMs: number,
        jumps: number,
        medal: IsotopeMedal,
        ghostTrajectory?: string
      ) =>
        set((state) => {
          const currentHistory = state.dailyHistory ?? {};
          const prevEntry = currentHistory[dateKey];
          const isNewBest = !prevEntry || prevEntry.bestMs <= 0 || timeMs < prevEntry.bestMs;
          const bestMs =
            prevEntry && prevEntry.bestMs > 0 ? Math.min(prevEntry.bestMs, timeMs) : timeMs;
          const bestJumps = prevEntry ? Math.min(prevEntry.bestJumps, jumps) : jumps;
          const nextMedal = bestMedal(prevEntry?.medal, medal);
          const nextGhost = isNewBest
            ? (ghostTrajectory ?? prevEntry?.ghostTrajectory)
            : prevEntry?.ghostTrajectory;

          const prevStreak = state.dailyStreak ?? {
            current: 0,
            longest: 0,
            lastCompletedDate: null
          };

          const isPastDate =
            prevStreak.lastCompletedDate !== null && dateKey < prevStreak.lastCompletedDate;

          let nextStreak = prevStreak;
          if (!isPastDate) {
            let nextCurrent: number;
            if (prevStreak.lastCompletedDate === dateKey) {
              nextCurrent = prevStreak.current > 0 ? prevStreak.current : 1;
            } else if (prevStreak.lastCompletedDate === getPreviousDateKey(dateKey)) {
              nextCurrent = prevStreak.current + 1;
            } else {
              nextCurrent = 1;
            }

            const nextLongest = Math.max(prevStreak.longest, nextCurrent);
            nextStreak = {
              current: nextCurrent,
              longest: nextLongest,
              lastCompletedDate: dateKey
            };
          }

          const nextDailyHistory: Record<string, DailyScoreEntry> = {
            ...currentHistory,
            [dateKey]: {
              bestMs,
              bestJumps,
              medal: nextMedal,
              ...(nextGhost ? { ghostTrajectory: nextGhost } : {})
            }
          };
          const sortedDates = Object.keys(nextDailyHistory).sort();
          if (sortedDates.length > 30) {
            const dropCount = sortedDates.length - 30;
            for (let i = 0; i < dropCount; i++) {
              const oldKey = sortedDates[i];
              const oldEntry = nextDailyHistory[oldKey];
              if (oldEntry?.ghostTrajectory) {
                const { ghostTrajectory: _dropped, ...withoutGhost } = oldEntry;
                nextDailyHistory[oldKey] = withoutGhost;
              }
            }
          }

          return {
            dailyHistory: nextDailyHistory,
            dailyStreak: nextStreak
          };
        }),

      recordCustomModeScore: (
        modeLevelId: string,
        score: number,
        ghostTrajectory?: string,
        meta?: RecordScoreMeta
      ) =>
        set((state) => {
          const currentMap = state.customModeScores ?? {};
          const prevItem = currentMap[modeLevelId];
          const currentBest = prevItem?.best ?? 0;
          const isNewBest = currentBest === 0 || score < currentBest;
          const best = currentBest === 0 ? score : Math.min(currentBest, score);
          const trajectoryToSave = isNewBest
            ? (ghostTrajectory ?? prevItem?.ghostTrajectory)
            : prevItem?.ghostTrajectory;

          const bestJumps =
            meta?.jumpCount !== undefined
              ? prevItem?.bestJumps !== undefined
                ? Math.min(prevItem.bestJumps, meta.jumpCount)
                : meta.jumpCount
              : prevItem?.bestJumps;

          const lastJumps = meta?.jumpCount !== undefined ? meta.jumpCount : prevItem?.lastJumps;

          const bestSwitches =
            meta?.switchCount !== undefined
              ? prevItem?.bestSwitches !== undefined
                ? Math.min(prevItem.bestSwitches, meta.switchCount)
                : meta.switchCount
              : prevItem?.bestSwitches;

          const medal =
            meta?.medal !== undefined ? bestMedal(prevItem?.medal, meta.medal) : prevItem?.medal;

          const coherentRun = Boolean(prevItem?.coherentRun || meta?.coherentRun);
          const challengeCleared = Boolean(prevItem?.challengeCleared || meta?.challengeCleared);
          const bestStyleScore =
            meta?.styleScore !== undefined
              ? Math.max(prevItem?.bestStyleScore ?? 0, meta.styleScore)
              : prevItem?.bestStyleScore;
          const lastStyleScore =
            meta?.styleScore !== undefined ? meta.styleScore : prevItem?.lastStyleScore;

          const nextItem: ScoreItem = {
            last: score,
            best,
            ...(trajectoryToSave ? { ghostTrajectory: trajectoryToSave } : {}),
            ...(bestJumps !== undefined ? { bestJumps } : {}),
            ...(lastJumps !== undefined ? { lastJumps } : {}),
            ...(bestSwitches !== undefined ? { bestSwitches } : {}),
            ...(medal !== undefined ? { medal } : {}),
            ...(coherentRun ? { coherentRun: true } : {}),
            ...(bestStyleScore !== undefined && bestStyleScore > 0 ? { bestStyleScore } : {}),
            ...(lastStyleScore !== undefined && lastStyleScore > 0 ? { lastStyleScore } : {}),
            ...(challengeCleared ? { challengeCleared: true } : {})
          };
          nextItem.objectivesCount = computeObjectivesCount(nextItem);

          return {
            customModeScores: {
              ...currentMap,
              [modeLevelId]: nextItem
            }
          };
        }),

      recordScore: (
        level: number,
        score: number,
        ghostTrajectory?: string,
        meta?: RecordScoreMeta
      ) =>
        set((state) => {
          const prevItem = state.scores[level];
          const currentBest = prevItem?.best ?? 0;
          const isNewBest = currentBest === 0 || score < currentBest;
          const best = currentBest === 0 ? score : Math.min(currentBest, score);
          const trajectoryToSave = isNewBest
            ? (ghostTrajectory ?? prevItem?.ghostTrajectory)
            : prevItem?.ghostTrajectory;

          const bestJumps =
            meta?.jumpCount !== undefined
              ? prevItem?.bestJumps !== undefined
                ? Math.min(prevItem.bestJumps, meta.jumpCount)
                : meta.jumpCount
              : prevItem?.bestJumps;

          const lastJumps = meta?.jumpCount !== undefined ? meta.jumpCount : prevItem?.lastJumps;

          const bestSwitches =
            meta?.switchCount !== undefined
              ? prevItem?.bestSwitches !== undefined
                ? Math.min(prevItem.bestSwitches, meta.switchCount)
                : meta.switchCount
              : prevItem?.bestSwitches;

          const medal =
            meta?.medal !== undefined ? bestMedal(prevItem?.medal, meta.medal) : prevItem?.medal;

          const coherentRun = Boolean(prevItem?.coherentRun || meta?.coherentRun);
          const challengeCleared = Boolean(prevItem?.challengeCleared || meta?.challengeCleared);
          const bestStyleScore =
            meta?.styleScore !== undefined
              ? Math.max(prevItem?.bestStyleScore ?? 0, meta.styleScore)
              : prevItem?.bestStyleScore;
          const lastStyleScore =
            meta?.styleScore !== undefined ? meta.styleScore : prevItem?.lastStyleScore;

          const nextItem: ScoreItem = {
            last: score,
            best,
            ...(trajectoryToSave ? { ghostTrajectory: trajectoryToSave } : {}),
            ...(bestJumps !== undefined ? { bestJumps } : {}),
            ...(lastJumps !== undefined ? { lastJumps } : {}),
            ...(bestSwitches !== undefined ? { bestSwitches } : {}),
            ...(medal !== undefined ? { medal } : {}),
            ...(prevItem?.bellSync ? { bellSync: true } : {}),
            ...(coherentRun ? { coherentRun: true } : {}),
            ...(bestStyleScore !== undefined && bestStyleScore > 0 ? { bestStyleScore } : {}),
            ...(lastStyleScore !== undefined && lastStyleScore > 0 ? { lastStyleScore } : {}),
            ...(challengeCleared ? { challengeCleared: true } : {})
          };
          nextItem.objectivesCount = computeObjectivesCount(nextItem);

          const newScores = {
            ...state.scores,
            [level]: nextItem
          };
          const isEntangled = isEntanglementLevelId(level);
          const nextClassicLevel = level === 109 ? 115 : level + 1;
          const maxLevel =
            !isEntangled && score > 0 ? Math.max(state.maxLevel, nextClassicLevel) : state.maxLevel;
          const maxEntanglementLevel =
            isEntangled && score > 0
              ? Math.min(
                  ENTANGLEMENT_LEVEL_MAX,
                  Math.max(state.maxEntanglementLevel ?? 110, level + 1)
                )
              : (state.maxEntanglementLevel ?? 110);

          return {
            scores: newScores,
            maxLevel,
            maxEntanglementLevel
          };
        }),

      recordCoherenceResult: (level: number, styleScore: number, coherentRun: boolean) =>
        set((state) => {
          const prevItem = state.scores[level] ?? { best: 0, last: 0 };
          const nextCoherentRun = Boolean(prevItem.coherentRun || coherentRun);
          const nextBestStyleScore = Math.max(prevItem.bestStyleScore ?? 0, styleScore);
          return {
            scores: {
              ...state.scores,
              [level]: {
                ...prevItem,
                ...(nextCoherentRun ? { coherentRun: true } : {}),
                ...(nextBestStyleScore > 0 ? { bestStyleScore: nextBestStyleScore } : {}),
                ...(styleScore > 0 ? { lastStyleScore: styleScore } : {})
              }
            }
          };
        }),

      saveGhostTrajectory: (level: number, trajectory: string) =>
        set((state) => {
          const prevItem = state.scores[level];
          if (!prevItem) return state;
          return {
            scores: {
              ...state.scores,
              [level]: {
                ...prevItem,
                ghostTrajectory: trajectory
              }
            }
          };
        }),

      setSharedLevel: (level: LevelData | null) => set({ sharedLevel: level }),

      setActiveDuel: (duel: DuelChallenge | null) => set({ activeDuel: duel }),

      setLastRun: (run: LastRunSummary | null) => set({ lastRun: run }),

      setPendingDuelShare: (share: PendingDuelShare | null) => set({ pendingDuelShare: share }),

      setTransitionOrigin: (origin: { nx: number; ny: number } | null) =>
        set({ transitionOrigin: origin }),

      markGestureHintCompleted: (hintId: string) =>
        set((state) => {
          const current = state.completedGestureHints ?? [];
          if (current.includes(hintId)) return state;
          return { completedGestureHints: [...current, hintId] };
        }),

      setTouchControlScheme: (scheme: 'one-thumb' | 'two-thumb') =>
        set({ touchControlScheme: scheme }),

      setThumbDeckCollapsed: (collapsed: boolean) => set({ thumbDeckCollapsed: collapsed }),

      setInvertTouchAntiGravity: (invert: boolean) => set({ invertTouchAntiGravity: invert }),

      recordCheckpointSplit: (levelId: string, index: number, elapsedMs: number) =>
        set((state) => {
          if (!levelId || index < 0 || !Number.isFinite(elapsedMs) || elapsedMs <= 0) {
            return state;
          }
          const existing = state.checkpointSplits?.[levelId] ?? [];
          const prev = existing[index];
          if (typeof prev === 'number' && prev <= elapsedMs) {
            return state;
          }
          const nextSplits = existing.slice();
          nextSplits[index] = elapsedMs;
          return {
            checkpointSplits: {
              ...state.checkpointSplits,
              [levelId]: nextSplits
            }
          };
        }),

      recordPureSpectrum: (z: number) =>
        set((state) => {
          const safeZ = Math.round(z);
          if (safeZ < 1 || safeZ > 118 || state.pureSpectra?.[safeZ]) return state;
          return {
            pureSpectra: {
              ...state.pureSpectra,
              [safeZ]: true
            }
          };
        })
    }),
    {
      name: 'qtmhro',
      version: 5,
      storage: createJSONStorage(() => customStorage),
      migrate: (persistedState: unknown, version: number) => {
        let state = { ...((persistedState ?? {}) as Record<string, unknown>) };
        if (version < 3 && (state.ghostMode === undefined || state.ghostMode === 'optimal')) {
          state.ghostMode = 'swarm';
          state.ghostEnabled = true;
        }
        if (version < 4) {
          const { customLevels: _droppedCustomLevels, ...rest } = state;
          state = rest;
        }
        if (version < 5) {
          if (state.heroSkin === undefined || state.heroSkin === 'hazmat') {
            state.heroSkin = 'nucleus';
          }
        }
        return state;
      },
      partialize: (state) => ({
        currentLevel: state.currentLevel,
        maxLevel: state.maxLevel,
        maxEntanglementLevel: state.maxEntanglementLevel,
        scores: state.scores,
        isMuted: state.isMuted,
        hapticsEnabled: state.hapticsEnabled,
        reducedEffects: state.reducedEffects,
        tiltEnabled: state.tiltEnabled,
        heroSkin: state.heroSkin,
        ghostMode: state.ghostMode,
        ghostEnabled: state.ghostEnabled,
        locale: state.locale,
        customModeScores: state.customModeScores,
        dailyHistory: state.dailyHistory,
        dailyStreak: state.dailyStreak,
        acceleratorBest: state.acceleratorBest,
        completedGestureHints: state.completedGestureHints,
        touchControlScheme: state.touchControlScheme,
        thumbDeckCollapsed: state.thumbDeckCollapsed,
        invertTouchAntiGravity: state.invertTouchAntiGravity,
        checkpointSplits: state.checkpointSplits,
        pureSpectra: state.pureSpectra
      })
    }
  )
);

export default useGameStore;
