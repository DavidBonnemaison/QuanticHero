import type { LevelData } from '../../types';
import {
  KISHOTENKETSU_ARCS,
  type KishotenketsuArc,
  type KishotenketsuBeat,
  type KishotenketsuRole,
  PERIODS_1_TO_3_HANDCRAFTED_LEVELS
} from './periods1to3';

export { KISHOTENKETSU_ARCS };
export type { KishotenketsuArc, KishotenketsuBeat, KishotenketsuRole };

/**
 * Registry of handcrafted Kishōtenketsu campaign levels (currently Periods 1 to 3, Z=1..18).
 */
export const HANDCRAFTED_LEVELS: Record<number, LevelData> = {
  ...PERIODS_1_TO_3_HANDCRAFTED_LEVELS
};

/**
 * Ascending list of all atomic numbers with a handcrafted Kishōtenketsu level.
 */
export const HANDCRAFTED_LEVEL_IDS: readonly number[] = Object.keys(HANDCRAFTED_LEVELS)
  .map((k) => Number(k))
  .sort((a, b) => a - b);

/**
 * Returns true if atomic number `z` is part of the handcrafted Kishōtenketsu campaign.
 */
export function isHandcraftedLevel(z: number): boolean {
  return Object.prototype.hasOwnProperty.call(HANDCRAFTED_LEVELS, z);
}
