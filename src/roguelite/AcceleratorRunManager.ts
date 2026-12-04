import { getElementSpectroscopy } from '../data/spectroscopy';
import { useGameStore } from '../store';
import type { LevelData } from '../types';
import {
  type AggregatedMutationModifiers,
  type MutationSynergy,
  type QuantumMutation,
  aggregateMutationModifiers,
  detectActiveSynergies,
  getMutationById,
  rollMutationChoices
} from './mutations';
import { generatePortraitAcceleratorRoom } from './portraitRoomGenerator';

export type AcceleratorRunStatus = 'idle' | 'playing' | 'choosing_mutation' | 'gameover';

export interface AcceleratorElementInfo {
  z: number;
  symbol: string;
  name: string;
  hue: string;
  antiHue: string;
}

export interface AcceleratorRunState {
  status: AcceleratorRunStatus;
  currentZ: number;
  element: AcceleratorElementInfo;
  lives: number;
  maxLives: number;
  activeMutations: string[];
  activeSynergies: MutationSynergy[];
  totalTimeMs: number;
  roomsCleared: number;
  seed: number;
  currentChamber: LevelData | null;
  pendingChoices: [QuantumMutation, QuantumMutation] | null;
  isNewRecord: boolean;
  lastFusionDelta: number;
}

const INITIAL_LIVES = 3;
const PERIOD_JUMP_INTERVAL = 5;

const SUPERHEAVY_SYMBOLS = ['Uue', 'Ubn', 'Ubu', 'Ubb', 'Ubt', 'Ubq', 'Ubp', 'Ubh', 'Ubs', 'Ubo'];
const SUPERHEAVY_HUES: Array<[string, string]> = [
  ['#0b1120', '#00f5d4'],
  ['#140b24', '#f472b6'],
  ['#091a24', '#38bdf8'],
  ['#1a1026', '#fbbf24']
];

export function resolveAcceleratorElement(z: number): AcceleratorElementInfo {
  const safeZ = Math.max(1, Math.floor(z));
  if (safeZ <= 118) {
    const spec = getElementSpectroscopy(safeZ);
    return {
      z: spec.z,
      symbol: spec.symbol,
      name: spec.name,
      hue: spec.hue,
      antiHue: spec.antiHue
    };
  }
  const offset = safeZ - 119;
  const symbol = offset < SUPERHEAVY_SYMBOLS.length ? SUPERHEAVY_SYMBOLS[offset] : `X${safeZ}`;
  const [hue, antiHue] = SUPERHEAVY_HUES[offset % SUPERHEAVY_HUES.length];
  return {
    z: safeZ,
    symbol,
    name: `Superheavy-${safeZ}`,
    hue,
    antiHue
  };
}

/**
 * Generates a compact, deterministic 540x900 portrait express accelerator chamber
 * for atomic number Z and roomIndex.
 */
export function generateChamber(z: number, seed: number, roomIndex = 0): LevelData {
  return generatePortraitAcceleratorRoom(seed, roomIndex, z);
}

export type AcceleratorRunListener = (state: AcceleratorRunState) => void;

export class AcceleratorRunManager {
  private state: AcceleratorRunState;
  private listeners: Set<AcceleratorRunListener> = new Set();

  constructor(initialSeed?: number) {
    const seed = initialSeed ?? Math.floor(Date.now() % 2147483647);
    this.state = {
      status: 'idle',
      currentZ: 1,
      element: resolveAcceleratorElement(1),
      lives: INITIAL_LIVES,
      maxLives: INITIAL_LIVES,
      activeMutations: [],
      activeSynergies: [],
      totalTimeMs: 0,
      roomsCleared: 0,
      seed,
      currentChamber: null,
      pendingChoices: null,
      isNewRecord: false,
      lastFusionDelta: 1
    };
  }

  public getState(): AcceleratorRunState {
    return {
      ...this.state,
      activeMutations: [...this.state.activeMutations],
      activeSynergies: [...this.state.activeSynergies],
      pendingChoices: this.state.pendingChoices
        ? [this.state.pendingChoices[0], this.state.pendingChoices[1]]
        : null
    };
  }

  public getAggregatedModifiers(): AggregatedMutationModifiers {
    return aggregateMutationModifiers(this.state.activeMutations);
  }

  public subscribe(listener: AcceleratorRunListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snapshot = this.getState();
    for (const listener of Array.from(this.listeners)) {
      listener(snapshot);
    }
  }

  public startRun(seedOverride?: number): AcceleratorRunState {
    const seed =
      seedOverride !== undefined
        ? Math.abs(Math.floor(seedOverride)) || 1
        : Math.floor(Date.now() % 2147483647) || 1;
    const firstChamber = generatePortraitAcceleratorRoom(seed, 0, 1);
    this.state = {
      status: 'playing',
      currentZ: 1,
      element: resolveAcceleratorElement(1),
      lives: INITIAL_LIVES,
      maxLives: INITIAL_LIVES,
      activeMutations: [],
      activeSynergies: [],
      totalTimeMs: 0,
      roomsCleared: 0,
      seed,
      currentChamber: firstChamber,
      pendingChoices: null,
      isNewRecord: false,
      lastFusionDelta: 1
    };
    this.emit();
    return this.getState();
  }

  public completeRoom(roomElapsedMs: number): AcceleratorRunState {
    if (this.state.status !== 'playing') {
      return this.getState();
    }
    const safeElapsed = Number.isFinite(roomElapsedMs) && roomElapsedMs > 0 ? roomElapsedMs : 0;
    const nextRoomsCleared = this.state.roomsCleared + 1;
    const nextTotalTime = this.state.totalTimeMs + Math.round(safeElapsed);

    // Every 5th room triggers a +2 Fusion Surge period jump; otherwise Z -> Z + 1
    const fusionDelta = nextRoomsCleared % PERIOD_JUMP_INTERVAL === 0 ? 2 : 1;
    const nextZ = this.state.currentZ + fusionDelta;
    const choices = rollMutationChoices(
      this.state.activeMutations,
      this.state.seed,
      nextRoomsCleared
    );

    const isRecordNow = useGameStore.getState().recordAcceleratorRun({
      maxZ: nextZ,
      roomsCleared: nextRoomsCleared,
      totalTimeMs: nextTotalTime,
      mutations: this.state.activeMutations
    });

    this.state = {
      ...this.state,
      status: 'choosing_mutation',
      currentZ: nextZ,
      element: resolveAcceleratorElement(nextZ),
      totalTimeMs: nextTotalTime,
      roomsCleared: nextRoomsCleared,
      pendingChoices: choices,
      isNewRecord: this.state.isNewRecord || isRecordNow,
      lastFusionDelta: fusionDelta
    };

    this.emit();
    return this.getState();
  }

  public chooseMutation(choiceIndex: 0 | 1): AcceleratorRunState {
    if (this.state.status !== 'choosing_mutation' || !this.state.pendingChoices) {
      return this.getState();
    }
    const chosen = this.state.pendingChoices[choiceIndex] ?? this.state.pendingChoices[0];
    const nextMutations = [...this.state.activeMutations, chosen.id];
    const nextSynergies = detectActiveSynergies(nextMutations);

    const mutationDef = getMutationById(chosen.id);
    const extraMaxLives = mutationDef?.modifiers.extraMaxLives ?? 0;
    const healOnPick = mutationDef?.modifiers.healOnPick ?? 0;
    const nextMaxLives = Math.min(7, this.state.maxLives + extraMaxLives);
    const nextLives = Math.min(nextMaxLives, this.state.lives + healOnPick);

    const nextChamber = generatePortraitAcceleratorRoom(
      this.state.seed,
      this.state.roomsCleared,
      this.state.currentZ
    );

    this.state = {
      ...this.state,
      status: 'playing',
      lives: nextLives,
      maxLives: nextMaxLives,
      activeMutations: nextMutations,
      activeSynergies: nextSynergies,
      currentChamber: nextChamber,
      pendingChoices: null
    };

    // Update best record mutations list if this run is currently the best
    useGameStore.getState().recordAcceleratorRun({
      maxZ: this.state.currentZ,
      roomsCleared: this.state.roomsCleared,
      totalTimeMs: this.state.totalTimeMs,
      mutations: nextMutations
    });

    this.emit();
    return this.getState();
  }

  public loseLife(): { state: AcceleratorRunState; gameOver: boolean } {
    if (this.state.status !== 'playing') {
      return { state: this.getState(), gameOver: this.state.status === 'gameover' };
    }

    const nextLives = Math.max(0, this.state.lives - 1);
    const gameOver = nextLives <= 0;

    let isNewRecord = this.state.isNewRecord;
    if (gameOver) {
      const recorded = useGameStore.getState().recordAcceleratorRun({
        maxZ: this.state.currentZ,
        roomsCleared: this.state.roomsCleared,
        totalTimeMs: this.state.totalTimeMs,
        mutations: this.state.activeMutations
      });
      isNewRecord = isNewRecord || recorded;
    }

    this.state = {
      ...this.state,
      lives: nextLives,
      status: gameOver ? 'gameover' : 'playing',
      isNewRecord
    };

    this.emit();
    return { state: this.getState(), gameOver };
  }
}
