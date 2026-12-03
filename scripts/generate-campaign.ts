#!/usr/bin/env tsx
import * as fs from 'node:fs';
import * as path from 'node:path';
import { SIGNATURE_LEVELS } from '../src/data/signatureLevels';
import {
  generatePortraitTowerLevel,
  validatePortraitLevel
} from '../src/generator/portraitTowerGenerator';
import type { LevelData } from '../src/types';

interface CampaignOptions {
  from: number;
  to: number;
  baseSeed: number;
  dryRun: boolean;
}

function parseArgs(args: string[]): CampaignOptions {
  let from = 1;
  let to = 118;
  let baseSeed = 42;
  let dryRun = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--from' && i + 1 < args.length) {
      from = Number.parseInt(args[++i], 10);
    } else if (arg === '--to' && i + 1 < args.length) {
      to = Number.parseInt(args[++i], 10);
    } else if (arg === '--seed' && i + 1 < args.length) {
      baseSeed = Number.parseInt(args[++i], 10);
    } else if (arg === '--dry-run') {
      dryRun = true;
    }
  }

  return { from, to, baseSeed, dryRun };
}

function stripMetaPath(level: LevelData): LevelData {
  if (!level.meta || level.meta.path === undefined) {
    return level;
  }
  const { path: _omitted, ...restMeta } = level.meta;
  const hasRemainingMeta = Object.keys(restMeta).length > 0;
  if (hasRemainingMeta) {
    return { ...level, meta: restMeta };
  }
  const { meta: _omittedMeta, ...restLevel } = level;
  return restLevel;
}

export function generateCampaign(options: CampaignOptions): void {
  const { from, to, baseSeed, dryRun } = options;
  const seedOffset = baseSeed - 42;

  console.log('===============================================================');
  console.log(` QuanticHero - Unified Portrait 118 Pipeline (Levels ${from} to ${to})`);
  console.log('===============================================================');

  const metadataPath = path.resolve(process.cwd(), 'src/data', 'levelMetadata.json');
  const isFullRange = from === 1 && to === 118;
  const metadata: Record<string, Record<string, unknown>> = !isFullRange &&
  fs.existsSync(metadataPath)
    ? (JSON.parse(fs.readFileSync(metadataPath, 'utf-8')) as Record<
        string,
        Record<string, unknown>
      >)
    : {};

  let signatureCount = 0;
  let towerCount = 0;
  let prevDominant: string | null = null;

  for (let z = from; z <= to; z++) {
    const signatureLevel = SIGNATURE_LEVELS[z];
    let levelData: LevelData;
    let isSignature = false;
    let dominantPattern: string | null = null;

    if (signatureLevel) {
      levelData = stripMetaPath(signatureLevel);
      isSignature = true;
      signatureCount++;
      dominantPattern = levelData.archetype ?? null;
    } else {
      const result = generatePortraitTowerLevel(z, {
        forbiddenDominantPatterns: prevDominant ? [prevDominant] : [],
        seedOffset
      });
      levelData = stripMetaPath(result.level);
      towerCount++;
      dominantPattern = result.dominantPattern;
    }

    prevDominant = dominantPattern;

    const validationErrors = validatePortraitLevel(levelData, { isSignature });
    if (validationErrors.length > 0) {
      throw new Error(
        `[VALIDATION ERROR] Level ${z} (${levelData.symbol} - ${levelData.atom}) failed portrait validation:\n` +
          validationErrors.map((e) => `  - ${e}`).join('\n')
      );
    }

    const outFileName = `level${z}.json`;
    const outFilePath = path.resolve(process.cwd(), 'src/data', outFileName);
    const authorTime = levelData.authorTime ?? levelData.parTimeMs;
    const parJumps = levelData.parJumps;

    if (!dryRun) {
      fs.writeFileSync(outFilePath, `${JSON.stringify(levelData, null, 2)}\n`, 'utf-8');
      metadata[`level${z}`] = {
        id: levelData.id,
        symbol: levelData.symbol,
        atom: levelData.atom,
        uncertainty: levelData.uncertainty,
        hue: levelData.hue,
        antiHue: levelData.antiHue,
        explanations: levelData.explanations ?? [],
        ...(authorTime !== undefined ? { authorTime } : {}),
        ...(levelData.discoveryBox ? { discoveryBox: levelData.discoveryBox } : {}),
        ...(levelData.noblePlayground ? { noblePlayground: true } : {}),
        ...(parJumps !== undefined ? { parJumps } : {}),
        isSignature,
        ...(levelData.roomCameraMode ? { roomCameraMode: levelData.roomCameraMode } : {})
      };
    }

    const kindTag = isSignature ? 'SIG  ' : 'TOWER';
    console.log(
      `✓ Z=${z.toString().padStart(3, ' ')} [${levelData.symbol.padEnd(2, ' ')} - ${levelData.atom.padEnd(13, ' ')}] ` +
        `${kindTag} ` +
        `${levelData.width}x${levelData.height.toString().padEnd(4, ' ')} ` +
        `cam=${(levelData.roomCameraMode ?? 'fit').padEnd(5, ' ')} ` +
        `arch=${(dominantPattern ?? '-').padEnd(24, ' ')} ` +
        `-> ${outFileName}`
    );
  }

  if (!dryRun) {
    fs.writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`, 'utf-8');
  }

  console.log('---------------------------------------------------------------');
  console.log(
    `Successfully generated and validated ${signatureCount + towerCount} portrait levels ` +
      `(${signatureCount} signature + ${towerCount} towers) with 100% pass!`
  );
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  generateCampaign(options);
}

if (process.argv[1]?.endsWith('generate-campaign.ts')) {
  main();
}
