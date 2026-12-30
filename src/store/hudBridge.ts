import { create } from 'zustand';
import type { ContextualQuantumAction } from '../mechanics/contextualQuantumAction';
import type { IsotopeMedal, LevelData } from '../types';

export interface HudObjectiveChip {
  label: string;
  color: string;
  active: boolean;
  failed?: boolean;
}

export interface HudSpectralLine {
  position: number;
  color: string;
  lit?: boolean;
}

export interface VictoryOverlayPayload {
  levelId: string;
  z: number | null;
  symbol: string;
  atom: string;
  elapsedMs: number;
  bestMs: number;
  prevBestMs: number;
  jumps: number;
  isNewRecord: boolean;
  medal: IsotopeMedal;
  challengeCleared: boolean;
  pureSpectrum?: boolean;
  nextLevelNumber: number | null;
  nextSymbol: string | null;
  nextAtom: string | null;
  isDaily: boolean;
  isDuel: boolean;
  duelRivalName?: string;
  duelRivalTimeMs?: number;
  duelVictory?: boolean;
  levelData: LevelData | null;
  ghostTrajectory?: string;
  rivalTrajectory?: string;
}

export interface HudToastState {
  id: number;
  text: string;
}

export interface HudCheckpointSplitState {
  id: number;
  index: number;
  deltaMs: number;
  label: string;
  ahead: boolean;
}

export interface HudCallbacks {
  onPause?: () => void;
  onResume?: () => void;
  onRestart?: () => void;
  onFullRestart?: () => void;
  onContextualAction?: () => void;
  onSecondaryAction?: () => void;
  onNextLevel?: () => void;
  onExitToLevels?: () => void;
  onExitToMenu?: () => void;
  onCycleGhost?: () => void;
  onCycleSkin?: () => void;
  onToggleTilt?: () => void;
  onSwitchClone?: (index: number) => void;
}

export interface HudCloneChip {
  index: number;
  label: string;
  focused: boolean;
}

export type LevelDiagramKind =
  | 'collapse'
  | 'time_loop'
  | 'cosmic_clone'
  | 'wormhole'
  | 'gravity_well'
  | 'local_gravity'
  | 'screen_wrap'
  | 'pauli'
  | 'broglie'
  | 'entanglement'
  | 'fusion'
  | 'clone_gate'
  | 'chimney'
  | 'phase_spikes'
  | 'bumper'
  | 'rhythm_laser'
  | 'time_dilation'
  | 'liquid'
  | 'tunnel'
  | 'phase'
  | 'plasma'
  | 'gas'
  | 'moving'
  | 'cryo'
  | 'decay'
  | 'momentum';

export interface HudBridgeState {
  active: boolean;
  hideTopBar: boolean;
  levelIdentifier: string;
  levelZ: number | null;
  levelHintText: string | null;
  levelDiagramKind: LevelDiagramKind | null;
  clones: HudCloneChip[];
  symbol: string;
  timerText: string;
  timerDilated: boolean;
  objectives: {
    clear: HudObjectiveChip;
    gold: HudObjectiveChip;
    challenge: HudObjectiveChip;
  };
  spectralLines: HudSpectralLine[];
  pureSpectrum: boolean;
  coherencePct: number;
  coherenceTier: string;
  contextualAction: ContextualQuantumAction;
  secondaryAction: ContextualQuantumAction | null;
  timeLoopStatus: string | null;
  phaseLabel: string | null;
  duelBadge: string | null;
  isPaused: boolean;
  victory: VictoryOverlayPayload | null;
  toast: HudToastState | null;
  checkpointSplit: HudCheckpointSplitState | null;
  levelBanner: { id: number; symbol: string; atom: string; z: number | null } | null;
  callbacks: HudCallbacks;

  setCallbacks: (callbacks: HudCallbacks) => void;
  updateSnapshot: (partial: Partial<Omit<HudBridgeState, 'callbacks'>>) => void;
  showToast: (text: string) => void;
  clearToast: (id?: number) => void;
  showCheckpointSplit: (index: number, deltaMs: number) => void;
  clearCheckpointSplit: (id?: number) => void;
  showLevelBanner: (symbol: string, atom: string, z: number | null) => void;
  clearLevelBanner: (id?: number) => void;
  clearOverlays: () => void;
  reset: () => void;
}

let toastSeq = 1;
let bannerSeq = 1;
let splitSeq = 1;

const INITIAL_OBJECTIVE: HudObjectiveChip = { label: '○', color: '#9B958B', active: false };

const INITIAL_STATE = {
  active: false,
  hideTopBar: false,
  levelIdentifier: '',
  levelZ: null as number | null,
  levelHintText: null as string | null,
  levelDiagramKind: null as LevelDiagramKind | null,
  clones: [] as HudCloneChip[],
  symbol: '',
  timerText: '00.00s',
  timerDilated: false,
  objectives: {
    clear: INITIAL_OBJECTIVE,
    gold: INITIAL_OBJECTIVE,
    challenge: INITIAL_OBJECTIVE
  },
  spectralLines: [] as HudSpectralLine[],
  pureSpectrum: false,
  coherencePct: 0,
  coherenceTier: 'x1',
  contextualAction: 'none' as ContextualQuantumAction,
  secondaryAction: null as ContextualQuantumAction | null,
  timeLoopStatus: null as string | null,
  phaseLabel: null as string | null,
  duelBadge: null as string | null,
  isPaused: false,
  victory: null as VictoryOverlayPayload | null,
  toast: null as HudToastState | null,
  checkpointSplit: null as HudCheckpointSplitState | null,
  levelBanner: null as { id: number; symbol: string; atom: string; z: number | null } | null,
  callbacks: {} as HudCallbacks
};

export function formatCheckpointDelta(deltaMs: number): string {
  const sec = Math.abs(deltaMs) / 1000;
  const sign = deltaMs <= 0 ? '−' : '+';
  return `${sign}${sec.toFixed(2)}s`;
}

export const useHudStore = create<HudBridgeState>((set) => ({
  ...INITIAL_STATE,
  setCallbacks: (callbacks) => set({ callbacks }),
  updateSnapshot: (partial) => set((state) => ({ ...state, ...partial })),
  showToast: (text) => set({ toast: { id: ++toastSeq, text } }),
  clearToast: (id) =>
    set((state) => {
      if (id !== undefined && state.toast?.id !== id) return state;
      return { toast: null };
    }),
  showCheckpointSplit: (index, deltaMs) =>
    set({
      checkpointSplit: {
        id: ++splitSeq,
        index,
        deltaMs,
        label: formatCheckpointDelta(deltaMs),
        ahead: deltaMs <= 0
      }
    }),
  clearCheckpointSplit: (id) =>
    set((state) => {
      if (id !== undefined && state.checkpointSplit?.id !== id) return state;
      return { checkpointSplit: null };
    }),
  showLevelBanner: (symbol, atom, z) => set({ levelBanner: { id: ++bannerSeq, symbol, atom, z } }),
  clearLevelBanner: (id) =>
    set((state) => {
      if (id !== undefined && state.levelBanner?.id !== id) return state;
      return { levelBanner: null };
    }),
  clearOverlays: () => set({ isPaused: false, victory: null, toast: null, checkpointSplit: null }),
  reset: () => set({ ...INITIAL_STATE })
}));
