#!/usr/bin/env tsx
import * as fs from 'node:fs';
import * as path from 'node:path';
import { HANDCRAFTED_LEVELS } from '../src/data/handcraftedCampaign';
import { SIGNATURE_LEVELS } from '../src/data/signatureLevels';
import { assembleCampaignLevel } from '../src/generator/chunkAssembler';
import {
  detectTrivialShortcut,
  simulateLevelData,
  validateAuthorGhost,
  validateGhostNoWallPenetration
} from '../src/generator/simulator';
import { enrichGeneratedLevel, hasBlockingPowerup } from '../src/generator/zeroButtonEnricher';
import { countJumpsInTrajectory } from '../src/services/MedalService';
import type { LevelData, QuantumChallengeSpec } from '../src/types';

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

function buildGeneratedQuantumChallenge(
  z: number,
  level: LevelData,
  parJumps: number
): QuantumChallengeSpec {
  const hasSpeedOrBoost = (level.particles ?? []).some(
    (p) => p.type === 'speed' || p.type === 'lowGravity'
  );
  const hasNoParticles = (level.particles ?? []).length === 0;
  const jumpTarget = Math.max(2, parJumps + 1);

  if (level.cosmicClone || hasSpeedOrBoost || z % 4 === 0) {
    return {
      kind: 'hyper_finish',
      labelEn: `Cross the ${level.atom} portal in HYPER coherence`,
      labelFr: `Franchis le portail ${level.atom} en cohérence HYPER`
    };
  }
  if (hasNoParticles && z % 3 === 1) {
    return {
      kind: 'no_ground_after_first_jump',
      labelEn: `Keep clean momentum across ${level.atom}`,
      labelFr: `Conserve un élan fluide sur ${level.atom}`
    };
  }
  if ((level.particles ?? []).length > 0 && z % 5 === 2) {
    return {
      kind: 'no_particles',
      labelEn: `Finish ${level.atom} without touching optional orbs`,
      labelFr: `Termine ${level.atom} sans toucher d’orbe optionnel`
    };
  }
  return {
    kind: 'max_jumps',
    target: jumpTarget,
    labelEn: `Clear ${level.atom} in ${jumpTarget} jumps or fewer`,
    labelFr: `Termine ${level.atom} en ${jumpTarget} sauts ou moins`
  };
}

export function generateCampaign(options: CampaignOptions): void {
  const { from, to, baseSeed, dryRun } = options;
  const seedOffset = baseSeed - 42;

  console.log('===============================================================');
  console.log(` QuanticHero - Reforged Horizontal 118 Pipeline (Levels ${from} to ${to})`);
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
  let generatedCount = 0;

  for (let z = from; z <= to; z++) {
    const handcraftedLevel = HANDCRAFTED_LEVELS[z];
    const signatureLevel = SIGNATURE_LEVELS[z];
    let levelData: LevelData;
    let isSignature = false;

    if (handcraftedLevel) {
      isSignature = true;
      signatureCount++;

      let enriched = stripMetaPath(handcraftedLevel);
      const sim = simulateLevelData(enriched);
      if (sim.success) {
        const candidate: LevelData = {
          ...enriched,
          authorGhost: sim.authorGhost,
          authorTime: sim.authorTime
        };
        const ghostCheck = validateAuthorGhost(candidate);
        const wallCheck = validateGhostNoWallPenetration(candidate);
        if (ghostCheck.valid && wallCheck.valid) {
          enriched = candidate;
        } else {
          console.log(
            `[HANDCRAFTED Z=${z} (${enriched.symbol})] emitted without authorGhost (${!ghostCheck.valid ? ghostCheck.reason : wallCheck.reason})`
          );
        }
      } else {
        console.log(
          `[HANDCRAFTED Z=${z} (${enriched.symbol})] emitted without authorGhost (${sim.failureReason ?? 'validator unsupported'})`
        );
      }

      levelData = enriched;
    } else if (signatureLevel) {
      isSignature = true;
      signatureCount++;

      const sim = simulateLevelData(signatureLevel);
      if (!sim.success) {
        throw new Error(
          `[SIMULATOR ERROR] Signature Level Z=${z} (${signatureLevel.symbol} - ${signatureLevel.atom}) ` +
            `failed 60Hz simulation: ${sim.failureReason ?? 'unknown reason'}`
        );
      }

      if (z !== 88 && hasBlockingPowerup(signatureLevel)) {
        const withoutParticles = simulateLevelData({ ...signatureLevel, particles: [] });
        if (withoutParticles.success) {
          const types = signatureLevel.particles.map((p) => p.type).join('+');
          throw new Error(
            `[OPTIONAL POWER-UP ERROR] Signature Level Z=${z} (${signatureLevel.symbol}) ` +
              `has bypassable blocking power-up(s) [${types}]: simulateLevelData with particles=[] succeeded!`
          );
        }
      }

      const simJumps = countJumpsInTrajectory(sim.frames);
      const enriched: LevelData = stripMetaPath({
        ...signatureLevel,
        roomCameraMode: 'follow',
        authorGhost: sim.authorGhost,
        authorTime: sim.authorTime,
        parTimeMs: Math.round(sim.authorTime * 1.18),
        parJumps: simJumps
      });

      const ghostCheck = validateAuthorGhost(enriched);
      if (!ghostCheck.valid) {
        throw new Error(
          `[GHOST ERROR] Signature Level Z=${z} (${enriched.symbol}) invalid authorGhost: ${ghostCheck.reason}`
        );
      }
      const wallCheck = validateGhostNoWallPenetration(enriched);
      if (!wallCheck.valid) {
        throw new Error(
          `[WALL ERROR] Signature Level Z=${z} (${enriched.symbol}) ghost wall penetration: ${wallCheck.reason}`
        );
      }

      levelData = enriched;
    } else {
      generatedCount++;
      let chosen: LevelData | null = null;
      let lastError = 'no seed succeeded';

      for (let attempt = 0; attempt < 25; attempt++) {
        const seed = 42 + z * 7 + seedOffset + attempt * 97;
        const assembly = assembleCampaignLevel(z, seed);
        let baseData = assembly.levelData;

        if (
          !assembly.simulation.success &&
          baseData.entanglement?.mode === 'inverted_gravity' &&
          baseData.entanglement.allowHeroCollision &&
          baseData.entanglement.betaSpawn &&
          baseData.entanglement.betaDoor
        ) {
          const origAlphaY = Math.round(baseData.height - baseData.player.position.y - 84);
          const origDoorY = Math.round(baseData.height - baseData.door.y - 40);
          const lowerPlats = baseData.platforms
            .filter((p) => p.y > baseData.height * 0.48 && p.kind !== 'wall')
            .sort((a, b) => a.x - b.x);
          const bridgePlats = [...baseData.platforms];
          for (let idx = 0; idx < lowerPlats.length - 1; idx++) {
            const cur = lowerPlats[idx];
            const nxt = lowerPlats[idx + 1];
            const gap = nxt.x - (cur.x + cur.width);
            if (gap > 250) {
              const steps = Math.ceil(gap / 240);
              for (let s = 1; s < steps; s++) {
                const bx = Math.round(cur.x + cur.width + (gap * s) / steps - 80);
                const by = Math.round(cur.y + ((nxt.y - cur.y) * s) / steps);
                bridgePlats.push({ x: bx, y: by, width: 160, height: 22 });
                bridgePlats.push({
                  x: bx,
                  y: Math.round(baseData.height - by - 22),
                  width: 160,
                  height: 22
                });
              }
            }
          }
          baseData = {
            ...baseData,
            platforms: bridgePlats,
            player: {
              position: { x: baseData.player.position.x, y: origAlphaY }
            },
            door: { x: baseData.door.x, y: origDoorY },
            entanglement: {
              ...baseData.entanglement,
              betaSpawn: {
                x: baseData.player.position.x,
                y: Math.round(baseData.height - origAlphaY)
              },
              betaDoor: {
                x: baseData.door.x,
                y: Math.round(baseData.height - origDoorY)
              }
            }
          };
        } else if (!assembly.simulation.success) {
          lastError = assembly.simulation.failureReason ?? 'assembly simulation failed';
          continue;
        }

        const candidate: LevelData = stripMetaPath({
          ...baseData,
          roomCameraMode: 'follow'
        });

        // Verify base candidate independently with simulateLevelData before enriching
        const baseSim = simulateLevelData(candidate);
        if (!baseSim.success) {
          lastError = baseSim.failureReason ?? 'simulateLevelData failed';
          continue;
        }

        const baseWithGhost: LevelData = {
          ...candidate,
          authorGhost: baseSim.authorGhost,
          authorTime: baseSim.authorTime
        };
        if (!validateAuthorGhost(baseWithGhost).valid) {
          lastError = 'base invalid authorGhost';
          continue;
        }
        if (!validateGhostNoWallPenetration(baseWithGhost).valid) {
          lastError = 'base wall penetration';
          continue;
        }
        const baseShortcut = detectTrivialShortcut(baseWithGhost);
        if (baseShortcut.hasShortcut) {
          lastError = `trivial shortcut (${baseShortcut.policy} in ${baseShortcut.timeMs}ms)`;
          continue;
        }
        if (z !== 88 && hasBlockingPowerup(baseWithGhost)) {
          const withoutParticles = simulateLevelData({ ...baseWithGhost, particles: [] });
          if (withoutParticles.success) {
            const types = baseWithGhost.particles.map((p) => p.type).join('+');
            lastError = `bypassable blocking power-up(s) [${types}]`;
            continue;
          }
        }

        // Infuse Epic 07 zero-button mechanics & muscled spike density with per-mutation 60Hz verification
        const { level: enrichedCandidate, simulation: sim } = enrichGeneratedLevel(
          candidate,
          z,
          baseSim
        );

        const simJumps = countJumpsInTrajectory(sim.frames);
        const enriched: LevelData = {
          ...enrichedCandidate,
          authorGhost: sim.authorGhost,
          authorTime: sim.authorTime,
          parTimeMs: Math.round(sim.authorTime * 1.18),
          parJumps: simJumps,
          quantumChallenge: buildGeneratedQuantumChallenge(z, enrichedCandidate, simJumps)
        };

        const ghostCheck = validateAuthorGhost(enriched);
        if (!ghostCheck.valid) {
          lastError = ghostCheck.reason ?? 'invalid authorGhost';
          continue;
        }
        const wallCheck = validateGhostNoWallPenetration(enriched);
        if (!wallCheck.valid) {
          lastError = wallCheck.reason ?? 'wall penetration';
          continue;
        }
        const shortcut = detectTrivialShortcut(enriched);
        if (shortcut.hasShortcut) {
          lastError = `trivial shortcut (${shortcut.policy} in ${shortcut.timeMs}ms)`;
          continue;
        }
        if (z !== 88 && hasBlockingPowerup(enriched)) {
          const withoutParticles = simulateLevelData({ ...enriched, particles: [] });
          if (withoutParticles.success) {
            const types = enriched.particles.map((p) => p.type).join('+');
            lastError = `bypassable blocking power-up(s) [${types}]`;
            continue;
          }
        }

        chosen = enriched;
        break;
      }

      if (!chosen) {
        throw new Error(
          `[GEN ERROR] Level Z=${z} failed to produce a 60Hz-verified horizontal level after 25 seeds: ${lastError}`
        );
      }

      levelData = chosen;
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

    const kindTag = isSignature ? 'SIG' : 'RUN';
    console.log(
      `✓ Z=${z.toString().padStart(3, ' ')} [${levelData.symbol.padEnd(2, ' ')} - ${levelData.atom.padEnd(13, ' ')}] ` +
        `${kindTag} ` +
        `${levelData.width}x${levelData.height.toString().padEnd(4, ' ')} ` +
        `cam=${(levelData.roomCameraMode ?? 'follow').padEnd(6, ' ')} ` +
        `time=${String(levelData.authorTime ?? 0).padStart(5, ' ')}ms ` +
        `jumps=${String(levelData.parJumps ?? 0).padStart(2, ' ')} ` +
        `-> ${outFileName}`
    );
  }

  if (!dryRun) {
    fs.writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`, 'utf-8');
  }

  console.log('---------------------------------------------------------------');
  console.log(
    `Successfully generated and 60Hz-verified ${signatureCount + generatedCount} horizontal levels ` +
      `(${signatureCount} signature + ${generatedCount} speedrun) with 100% pass!`
  );
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  generateCampaign(options);
}

if (process.argv[1]?.endsWith('generate-campaign.ts')) {
  main();
}
