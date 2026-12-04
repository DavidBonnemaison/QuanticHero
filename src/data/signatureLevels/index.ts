import type { LevelData } from '../../types';
import { PERIODS_1_TO_4_SIGNATURE_LEVELS } from './periods1to4';
import { PERIODS_5_TO_7_SIGNATURE_LEVELS } from './periods5to7';

/**
 * Registry of all 35 handcrafted signature levels across the 7 Periods of the Periodic Table,
 * indexed by atomic number Z (1..118).
 */
export const SIGNATURE_LEVELS: Record<number, LevelData> = {
  ...PERIODS_1_TO_4_SIGNATURE_LEVELS,
  ...PERIODS_5_TO_7_SIGNATURE_LEVELS
};

/**
 * Ascending list of the 35 atomic numbers that have a handcrafted signature level.
 */
export const SIGNATURE_LEVEL_IDS: readonly number[] = Object.keys(SIGNATURE_LEVELS)
  .map((k) => Number(k))
  .sort((a, b) => a - b);

/**
 * Returns true if atomic number `z` has a handcrafted signature level in the registry.
 */
export function isSignatureLevel(z: number): boolean {
  return Object.prototype.hasOwnProperty.call(SIGNATURE_LEVELS, z);
}
