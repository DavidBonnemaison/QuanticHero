import type { LevelData } from '../../types';
import { PERIOD_4_HANDCRAFTED_LEVELS, PERIOD_4_KISHOTENKETSU_ARCS } from './period4';
import { PERIOD_5_HANDCRAFTED_LEVELS, PERIOD_5_KISHOTENKETSU_ARCS } from './period5';
import { PERIOD_6_HANDCRAFTED_LEVELS, PERIOD_6_KISHOTENKETSU_ARCS } from './period6';
import { PERIOD_7_HANDCRAFTED_LEVELS, PERIOD_7_KISHOTENKETSU_ARCS } from './period7';
import {
  type KishotenketsuArc,
  type KishotenketsuBeat,
  type KishotenketsuRole,
  KISHOTENKETSU_ARCS as PERIODS_1_TO_3_ARCS,
  PERIODS_1_TO_3_HANDCRAFTED_LEVELS
} from './periods1to3';

export const KISHOTENKETSU_ARCS: readonly KishotenketsuArc[] = [
  ...PERIODS_1_TO_3_ARCS,
  ...PERIOD_4_KISHOTENKETSU_ARCS,
  ...PERIOD_5_KISHOTENKETSU_ARCS,
  ...PERIOD_6_KISHOTENKETSU_ARCS,
  ...PERIOD_7_KISHOTENKETSU_ARCS
];

export type { KishotenketsuArc, KishotenketsuBeat, KishotenketsuRole };

/**
 * Registry of handcrafted Kishōtenketsu campaign levels (Complete Periodic Table — Periods 1 to 7, Z=1..118).
 */
export const HANDCRAFTED_LEVELS: Record<number, LevelData> = {
  ...PERIODS_1_TO_3_HANDCRAFTED_LEVELS,
  ...PERIOD_4_HANDCRAFTED_LEVELS,
  ...PERIOD_5_HANDCRAFTED_LEVELS,
  ...PERIOD_6_HANDCRAFTED_LEVELS,
  ...PERIOD_7_HANDCRAFTED_LEVELS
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
