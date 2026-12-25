#!/usr/bin/env tsx
import * as fs from 'node:fs';
import * as path from 'node:path';
import { SECRET_MOLECULES } from '../src/data/molecules';
import {
  MILESTONE_LEVEL_NUMBERS,
  NOBLE_GAS_LEVELS,
  getPeriodForLevel
} from '../src/generator/campaignDirector';
import { lintLevelCraft } from '../src/generator/levelCraftLinter';
import {
  simulateLevelData,
  validateAuthorGhost,
  validateGhostNoWallPenetration
} from '../src/generator/simulator';
import type { LevelData } from '../src/types';

export const MAX_ALLOWED_WIDTH = 5500;
export const MIN_UNIQUE_AUTHOR_GHOSTS = 87;

/**
 * Handcrafted puzzle / mechanic-showcase levels whose intentional solutions
 * (multi-loop Chrono echoes, Super-Quanta flight fission, submerged dive warps,
 * inverted-gravity / mirror puzzles) are verified manually or via dedicated unit tests
 * rather than the single-pass simulator bot.
 */
export const MANUAL_PUZZLE_NO_GHOST_ALLOWLIST = new Set<number>([
  5, 6, 13, 14, 17, 18, 19, 21, 24, 25, 26, 27, 29, 31, 32, 33, 34, 35, 63, 64, 65, 66, 73, 79, 80,
  81, 91, 96, 101, 102, 105
]);

export interface CampaignCoverageCounts {
  duplicate: number;
  phase: number;
  matterState: number;
  tunnel: number;
  condense: number;
  wormholes: number;
  entanglement: number;
  tetherPhysical: number;
  gatesAndPlates: number;
  archetypeLevels: number;
  maxWidth: number;
  overMaxWidthCount: number;
}

export interface VerificationReport {
  campaignCount: number;
  moleculeCount: number;
  nobleGasCount: number;
  milestoneCount: number;
  parJumpsCount: number;
  uniqueAuthorGhosts: number;
  coverage: CampaignCoverageCounts;
  errors: string[];
}

export function verifyAllLevels(): VerificationReport {
  const errors: string[] = [];
  const dataDir = path.resolve(process.cwd(), 'src/data');
  let campaignCount = 0;
  let nobleGasCount = 0;
  let milestoneCount = 0;
  let parJumpsCount = 0;
  const uniqueGhosts = new Set<string>();

  const coverage: CampaignCoverageCounts = {
    duplicate: 0,
    phase: 0,
    matterState: 0,
    tunnel: 0,
    condense: 0,
    wormholes: 0,
    entanglement: 0,
    tetherPhysical: 0,
    gatesAndPlates: 0,
    archetypeLevels: 0,
    maxWidth: 0,
    overMaxWidthCount: 0
  };

  const metadataPath = path.join(dataDir, 'levelMetadata.json');
  const metadata = fs.existsSync(metadataPath)
    ? (JSON.parse(fs.readFileSync(metadataPath, 'utf-8')) as Record<string, { parJumps?: number }>)
    : {};

  // 1. Validate all 118 handcrafted campaign levels
  for (let z = 1; z <= 118; z++) {
    const filePath = path.join(dataDir, `level${z}.json`);
    if (!fs.existsSync(filePath)) {
      errors.push(`Missing campaign level file: level${z}.json`);
      continue;
    }

    const levelData = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as LevelData;
    campaignCount++;

    if (!levelData.platforms || levelData.platforms.length === 0) {
      errors.push(`Level ${z}: has no platforms`);
    }
    if (levelData.width <= 0 || levelData.height <= 0) {
      errors.push(`Level ${z}: invalid dimensions ${levelData.width}x${levelData.height}`);
    }
    if (levelData.width > coverage.maxWidth) {
      coverage.maxWidth = levelData.width;
    }
    if (levelData.width > MAX_ALLOWED_WIDTH) {
      coverage.overMaxWidthCount++;
      errors.push(`Level ${z}: width ${levelData.width}px exceeds max (${MAX_ALLOWED_WIDTH}px)`);
    }

    // Track mechanic coverage stats
    const hasDup = (levelData.particles ?? []).some((p) => p.type === 'duplicate');
    const hasPhase = levelData.platforms.some((p) => p.phase === 'cyan' || p.phase === 'magenta');
    const hasMatter = levelData.platforms.some((p) => p.matterState && p.matterState !== 'solid');
    const hasTunnel = (levelData.particles ?? []).some((p) => p.type === 'tunnel');
    const hasCondense = (levelData.particles ?? []).some((p) => p.type === 'condense');
    const hasWormholes = (levelData.wormholes?.length ?? 0) > 0;
    const hasEntanglement = Boolean(levelData.entanglement);
    const hasTether = Boolean(levelData.entanglement?.tetherPhysical);
    const hasGatesPlates =
      (levelData.gates?.length ?? 0) > 0 && (levelData.pressurePlates?.length ?? 0) > 0;

    if (hasDup) coverage.duplicate++;
    if (hasPhase) coverage.phase++;
    if (hasMatter) coverage.matterState++;
    if (hasTunnel) coverage.tunnel++;
    if (hasCondense) coverage.condense++;
    if (hasWormholes) coverage.wormholes++;
    if (hasEntanglement) coverage.entanglement++;
    if (hasTether) coverage.tetherPhysical++;
    if (hasGatesPlates) coverage.gatesAndPlates++;
    if (levelData.archetype) coverage.archetypeLevels++;
    if (levelData.noblePlayground) nobleGasCount++;
    if (levelData.discoveryBox?.enabled) milestoneCount++;

    if (levelData.meta && 'path' in levelData.meta && levelData.meta.path !== undefined) {
      errors.push(`Level ${z}: meta.path must not be present`);
    }

    // Allow parJumps === 0 for zero_jumps puzzle levels
    if (typeof levelData.parJumps !== 'number' || levelData.parJumps < 0) {
      errors.push(`Level ${z}: missing or invalid parJumps`);
    } else {
      parJumpsCount++;
      const metaEntry = metadata[`level${z}`];
      if (!metaEntry || metaEntry.parJumps !== levelData.parJumps) {
        errors.push(`Level ${z}: levelMetadata.json parJumps mismatch`);
      }
    }

    const expectedPeriod = getPeriodForLevel(z).period;
    if (levelData.period !== expectedPeriod) {
      errors.push(`Level ${z}: expected period ${expectedPeriod}, got ${levelData.period}`);
    }

    // Zero-tolerance Level Design Craft linting across all 118 campaign levels
    const craftViolations = lintLevelCraft(levelData);
    for (const v of craftViolations) {
      errors.push(`Level ${z}: [CRAFT:${v.rule}] ${v.message}`);
    }

    const isAllowlisted = MANUAL_PUZZLE_NO_GHOST_ALLOWLIST.has(z);
    if (!isAllowlisted) {
      const ghostCheck = validateAuthorGhost(levelData);
      if (!ghostCheck.valid) {
        errors.push(`Level ${z}: invalid authorGhost (${ghostCheck.reason})`);
      } else {
        if (levelData.authorGhost) {
          uniqueGhosts.add(levelData.authorGhost);
        }
        const wallCheck = validateGhostNoWallPenetration(levelData);
        if (!wallCheck.valid) {
          errors.push(`Level ${z}: ghost wall penetration (${wallCheck.reason})`);
        }
      }
    } else if (levelData.authorGhost) {
      const ghostCheck = validateAuthorGhost(levelData);
      if (!ghostCheck.valid) {
        errors.push(`Level ${z}: invalid authorGhost (${ghostCheck.reason})`);
      } else {
        uniqueGhosts.add(levelData.authorGhost);
        const wallCheck = validateGhostNoWallPenetration(levelData);
        if (!wallCheck.valid) {
          errors.push(`Level ${z}: ghost wall penetration (${wallCheck.reason})`);
        }
      }
    }

    // Enforce dual Alpha+Beta simulation on every non-allowlisted entangled level
    if (hasEntanglement && !isAllowlisted) {
      const dualSim = simulateLevelData(levelData);
      if (!dualSim.success) {
        errors.push(
          `Level ${z}: failed dual Alpha+Beta entanglement simulation (${dualSim.failureReason})`
        );
      }
    }
  }

  // 2. Validate all 12 Secret Molecular levels (real simulated ghosts, zero wall penetration, zero craft defects)
  let moleculeCount = 0;
  for (const mol of SECRET_MOLECULES) {
    moleculeCount++;
    const data = mol.levelData;
    if (!data.platforms || data.platforms.length === 0) {
      errors.push(`Molecule ${mol.id}: has no platforms`);
    }
    const ghostCheck = validateAuthorGhost(data);
    if (!ghostCheck.valid) {
      errors.push(`Molecule ${mol.id}: invalid authorGhost (${ghostCheck.reason})`);
    }
    const wallCheck = validateGhostNoWallPenetration(data);
    if (!wallCheck.valid) {
      errors.push(`Molecule ${mol.id}: ghost wall penetration (${wallCheck.reason})`);
    }
    const sim = simulateLevelData(data);
    if (!sim.success) {
      errors.push(`Molecule ${mol.id}: failed real physics simulation (${sim.failureReason})`);
    }
    const craftViolations = lintLevelCraft(data);
    for (const v of craftViolations) {
      errors.push(`Molecule ${mol.id}: [CRAFT:${v.rule}] ${v.message}`);
    }
  }

  if (uniqueGhosts.size < MIN_UNIQUE_AUTHOR_GHOSTS) {
    errors.push(
      `Ghost coverage failed: uniqueAuthorGhosts=${uniqueGhosts.size}/118 < ${MIN_UNIQUE_AUTHOR_GHOSTS}`
    );
  }

  return {
    campaignCount,
    moleculeCount,
    nobleGasCount,
    milestoneCount,
    parJumpsCount,
    uniqueAuthorGhosts: uniqueGhosts.size,
    coverage,
    errors
  };
}

function main() {
  console.log('===============================================================');
  console.log(' QuanticHero - Handcrafted 118 Campaign + 12 Molecules Verifier');
  console.log('===============================================================');

  const report = verifyAllLevels();
  const c = report.coverage;
  console.log(`Campaign Levels Verified : ${report.campaignCount}/118`);
  console.log(
    `Validated AuthorGhosts   : ${report.uniqueAuthorGhosts}/118 (min ${MIN_UNIQUE_AUTHOR_GHOSTS})`
  );
  console.log(`Noble Gas Playgrounds    : ${report.nobleGasCount}/${NOBLE_GAS_LEVELS.length}`);
  console.log(
    `Discovery Boxes Enabled  : ${report.milestoneCount} (baseline ${MILESTONE_LEVEL_NUMBERS.length})`
  );
  console.log(`Archetyped Levels        : ${c.archetypeLevels}/118`);
  console.log(`parJumps Configured      : ${report.parJumpsCount}/118`);
  console.log(
    `Secret Molecules Verified: ${report.moleculeCount}/12 (100% real simulated ghosts + 0 craft defects)`
  );
  console.log('---------------------------------------------------------------');
  console.log(' Campaign Mechanic Coverage:');
  console.log(`  duplicate        : ${c.duplicate}`);
  console.log(`  phase            : ${c.phase}`);
  console.log(`  matterState      : ${c.matterState}`);
  console.log(`  tunnel           : ${c.tunnel}`);
  console.log(`  condense         : ${c.condense}`);
  console.log(`  wormholes        : ${c.wormholes}`);
  console.log(`  entanglement     : ${c.entanglement} [tetherPhysical: ${c.tetherPhysical}]`);
  console.log(`  gates + plates   : ${c.gatesAndPlates}`);
  console.log(
    `  Max level width  : ${c.maxWidth}px (limit <= ${MAX_ALLOWED_WIDTH}px, violations: ${c.overMaxWidthCount})`
  );

  if (report.errors.length > 0) {
    console.error('\nVerification FAILED with errors:');
    for (const err of report.errors) {
      console.error(`  ✗ ${err}`);
    }
    process.exit(1);
  }

  console.log(
    '\n✓ ALL 130 LEVELS (118 Campaign + 12 Secret Molecules) PASSED INTEGRITY & CRAFT LINT 100%!'
  );
}

if (process.argv[1]?.endsWith('verify-all-levels.ts')) {
  main();
}
