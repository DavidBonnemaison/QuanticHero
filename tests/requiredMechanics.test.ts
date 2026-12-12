import { describe, expect, it } from 'vitest';
import { assembleCampaignLevel } from '../src/generator/chunkAssembler';
import { type SimWorld, simulateFullLevel } from '../src/generator/simulator';
import { PHYSICS } from '../src/physics/constants';
import type { LevelData, Platform } from '../src/types';

function buildSimWorld(levelData: LevelData): SimWorld {
  return {
    width: levelData.width,
    height: levelData.height,
    gravityY: PHYSICS.GRAVITY_Y,
    platforms: levelData.platforms,
    spikes: levelData.spikes,
    particles: levelData.particles,
    gates: levelData.gates,
    pressurePlates: levelData.pressurePlates,
    collapse: levelData.collapse,
    bounceWalls: true
  };
}

describe('Required Mechanics Invariant (Positive & Negative Tests)', () => {
  it('Levels 1-3 (H to Li): pure platforming with 0 power-up particles', () => {
    const seeds = [42, 50, 56];
    for (let lvl = 1; lvl <= 3; lvl++) {
      const assembly = assembleCampaignLevel(lvl, seeds[lvl - 1]);
      expect(assembly.simulation.success).toBe(true);
      expect(assembly.levelData.particles.length).toBe(0);
    }
  });

  it('Level 4 (Be): passes with duplicate + requireLock plate, FAILS without duplicate', () => {
    const assembly = assembleCampaignLevel(4, 63);
    expect(assembly.simulation.success).toBe(true);
    expect(assembly.levelData.particles.some((p) => p.type === 'duplicate')).toBe(true);
    expect(assembly.levelData.pressurePlates?.some((pl) => pl.requireLock)).toBe(true);

    const worldWithoutDuplicate: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      particles: assembly.levelData.particles.filter((p) => p.type !== 'duplicate')
    };
    const res = simulateFullLevel(
      worldWithoutDuplicate,
      assembly.levelData.player.position,
      assembly.levelData.door,
      assembly.fullPlatformPath
    );
    expect(res.success).toBe(false);
  });

  it('Level 5 (B): passes with speed, FAILS without speed particle', () => {
    const assembly = assembleCampaignLevel(5, 70);
    expect(assembly.simulation.success).toBe(true);

    const worldWithoutSpeed: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      particles: assembly.levelData.particles.filter((p) => p.type !== 'speed')
    };
    const res = simulateFullLevel(
      worldWithoutSpeed,
      assembly.levelData.player.position,
      assembly.levelData.door,
      assembly.fullPlatformPath
    );
    expect(res.success).toBe(false);
  });

  it('Level 9 (F): passes with lowGravity, FAILS without lowGravity particle', () => {
    const assembly = assembleCampaignLevel(9, 98);
    expect(assembly.simulation.success).toBe(true);

    const worldWithoutLowG: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      particles: assembly.levelData.particles.filter((p) => p.type !== 'lowGravity')
    };
    const res = simulateFullLevel(
      worldWithoutLowG,
      assembly.levelData.player.position,
      assembly.levelData.door,
      assembly.fullPlatformPath
    );
    expect(res.success).toBe(false);
  });

  it('Level 14 (Si): passes with condense (de Broglie wave), FAILS without condense', () => {
    const assembly = assembleCampaignLevel(14, 133);
    expect(assembly.simulation.success).toBe(true);
    expect(assembly.levelData.particles.some((p) => p.type === 'condense')).toBe(true);

    const worldWithoutCondense: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      particles: assembly.levelData.particles.filter((p) => p.type !== 'condense')
    };
    const res = simulateFullLevel(
      worldWithoutCondense,
      assembly.levelData.player.position,
      assembly.levelData.door,
      assembly.fullPlatformPath
    );
    expect(res.success).toBe(false);
  });

  it('Level 18 (Ar): passes with neon bounce walls, FAILS if kind=wall is removed', () => {
    const assembly = assembleCampaignLevel(18, 161);
    expect(assembly.simulation.success).toBe(true);
    expect(assembly.levelData.platforms.some((p) => p.kind === 'wall')).toBe(true);

    const platformsWithoutWalls: Platform[] = assembly.levelData.platforms.filter(
      (p) => p.kind !== 'wall'
    );
    const worldWithoutWalls: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      platforms: platformsWithoutWalls
    };
    const res = simulateFullLevel(
      worldWithoutWalls,
      assembly.levelData.player.position,
      assembly.levelData.door,
      assembly.fullPlatformPath
    );
    expect(res.success).toBe(false);
  });

  it('Level 22 (Ti): passes with antiGravity, FAILS without antiGravity particle', () => {
    const assembly = assembleCampaignLevel(22, 189);
    expect(assembly.simulation.success).toBe(true);

    const worldWithoutAntiG: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      particles: assembly.levelData.particles.filter((p) => p.type !== 'antiGravity')
    };
    const res = simulateFullLevel(
      worldWithoutAntiG,
      assembly.levelData.player.position,
      assembly.levelData.door,
      assembly.fullPlatformPath
    );
    expect(res.success).toBe(false);
  });

  it('Level 29 (Cu): passes with 1 tunnel charge, FAILS without tunnel particle', () => {
    const assembly = assembleCampaignLevel(29, 238);
    expect(assembly.simulation.success).toBe(true);

    const worldWithoutTunnel: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      particles: assembly.levelData.particles.filter((p) => p.type !== 'tunnel')
    };
    const res = simulateFullLevel(
      worldWithoutTunnel,
      assembly.levelData.player.position,
      assembly.levelData.door,
      assembly.fullPlatformPath
    );
    expect(res.success).toBe(false);
  });

  it('Level 36 (Kr): passes with Phase Shift, FAILS if magenta phase platforms are non-solid', () => {
    const assembly = assembleCampaignLevel(36, 287);
    expect(assembly.simulation.success).toBe(true);
    expect(assembly.levelData.platforms.some((p) => p.phase === 'magenta')).toBe(true);

    // Simulate what happens if phase never shifts away from initial 'cyan': magenta platforms remain intangible
    const worldWithoutPhaseShift: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      platforms: assembly.levelData.platforms.filter((p) => p.phase !== 'magenta')
    };
    const res = simulateFullLevel(
      worldWithoutPhaseShift,
      assembly.levelData.player.position,
      assembly.levelData.door,
      assembly.fullPlatformPath
    );
    expect(res.success).toBe(false);
  });

  it('Level 52 (Te): passes with duplicate + pauli, FAILS if either duplicate or pauli is removed', () => {
    const assembly = assembleCampaignLevel(52, 399);
    expect(assembly.simulation.success).toBe(true);

    const worldWithoutPauli: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      particles: assembly.levelData.particles.filter((p) => p.type !== 'pauli')
    };
    expect(
      simulateFullLevel(
        worldWithoutPauli,
        assembly.levelData.player.position,
        assembly.levelData.door,
        assembly.fullPlatformPath
      ).success
    ).toBe(false);

    const worldWithoutDuplicate: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      particles: assembly.levelData.particles.filter((p) => p.type !== 'duplicate')
    };
    expect(
      simulateFullLevel(
        worldWithoutDuplicate,
        assembly.levelData.player.position,
        assembly.levelData.door,
        assembly.fullPlatformPath
      ).success
    ).toBe(false);
  });

  it('Level 74 (W): passes with timeDilation + collapse, FAILS without timeDilation', () => {
    const assembly = assembleCampaignLevel(74, 553);
    expect(assembly.simulation.success).toBe(true);
    expect(assembly.levelData.collapse).toBeDefined();

    const worldWithoutTimeDilation: SimWorld = {
      ...buildSimWorld(assembly.levelData),
      particles: assembly.levelData.particles.filter((p) => p.type !== 'timeDilation')
    };
    const res = simulateFullLevel(
      worldWithoutTimeDilation,
      assembly.levelData.player.position,
      assembly.levelData.door,
      assembly.fullPlatformPath
    );
    expect(res.success).toBe(false);
  });

  it('Campaign 1-118: all levels have valid dimensions, camera mode, authorGhost (when validator-supported), parTime, platforms, and bilingual quantumChallenge', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { isHandcraftedLevel } = await import('../src/data/handcraftedCampaign');
    const { validateAuthorGhost, validateGhostNoWallPenetration } = await import(
      '../src/generator/simulator'
    );

    for (let lvl = 1; lvl <= 118; lvl++) {
      const filePath = path.resolve(process.cwd(), `src/data/level${lvl}.json`);
      expect(fs.existsSync(filePath)).toBe(true);
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as LevelData;

      if (isHandcraftedLevel(lvl)) {
        expect(['fit', 'tower', 'follow']).toContain(data.roomCameraMode);
        if (data.roomCameraMode === 'follow') {
          expect(data.width).toBeGreaterThanOrEqual(1400);
        } else {
          expect(data.width).toBeLessThanOrEqual(660);
        }
        if (data.authorGhost) {
          expect(validateAuthorGhost(data).valid).toBe(true);
          expect(validateGhostNoWallPenetration(data).valid).toBe(true);
        }
      } else {
        expect(data.width).toBeGreaterThanOrEqual(1400);
        expect(data.roomCameraMode).toBe('follow');
        expect(validateAuthorGhost(data).valid).toBe(true);
        expect(validateGhostNoWallPenetration(data).valid).toBe(true);
      }

      expect(data.parTimeMs ?? data.authorTime ?? 0).toBeGreaterThan(0);
      expect(data.platforms.length).toBeGreaterThanOrEqual(3);
      expect(data.quantumChallenge?.labelEn.trim().length).toBeGreaterThan(0);
      expect(data.quantumChallenge?.labelFr.trim().length).toBeGreaterThan(0);
      expect(data.meta?.path).toBeUndefined();
    }
  });

  it('Global Contract (1-118): 100% of validator-bound campaign levels (Z=19..118 + compatible handcrafted) pass 60Hz simulateLevelData with 0 failures', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { isHandcraftedLevel } = await import('../src/data/handcraftedCampaign');
    const { isSignatureLevel } = await import('../src/data/signatureLevels');
    const { simulateLevelData } = await import('../src/generator/simulator');

    let signatureCount = 0;
    let speedrunCount = 0;
    const violations: string[] = [];

    for (let lvl = 1; lvl <= 118; lvl++) {
      const filePath = path.resolve(process.cwd(), `src/data/level${lvl}.json`);
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as LevelData;
      const isSig = isSignatureLevel(lvl);

      if (isSig) {
        signatureCount++;
      } else {
        speedrunCount++;
      }

      if (isHandcraftedLevel(lvl)) {
        // Handcrafted Kishōtenketsu Z=1..18 are audited directly without enforcing linear simulator bounds
        continue;
      }

      const sim = simulateLevelData(data);
      if (!sim.success) {
        violations.push(`L${lvl}: ${sim.failureReason ?? 'simulation failed'}`);
      }
    }

    expect(signatureCount).toBe(35);
    expect(speedrunCount).toBe(83);
    expect(violations).toEqual([]);
  }, 60_000);

  it('Global Contract (1-118): entangled levels define valid horizontal geometry and dual/single portal config', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { isHandcraftedLevel } = await import('../src/data/handcraftedCampaign');
    let entangledCount = 0;

    for (let lvl = 1; lvl <= 118; lvl++) {
      const filePath = path.resolve(process.cwd(), `src/data/level${lvl}.json`);
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as LevelData;
      if (!data.entanglement) continue;
      entangledCount++;

      if (isHandcraftedLevel(lvl) && data.roomCameraMode !== 'follow') {
        expect(data.width).toBeLessThanOrEqual(660);
      } else {
        expect(data.width).toBeGreaterThanOrEqual(1400);
      }
      expect(data.entanglement.betaSpawn).toBeDefined();
      if (data.entanglement.portalMode === 'dual') {
        expect(data.entanglement.betaDoor).toBeDefined();
      }
    }

    expect(entangledCount).toBeGreaterThanOrEqual(2);
  });

  it('Global Contract (1-118): ZERO optional/bypassable blocking power-ups across all campaign levels (Z != 88)', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const { isHandcraftedLevel } = await import('../src/data/handcraftedCampaign');
    const { simulateLevelData } = await import('../src/generator/simulator');

    const blockingTypes = new Set([
      'speed',
      'tunnel',
      'lowGravity',
      'antiGravity',
      'duplicate',
      'pauli',
      'condense'
    ]);
    const optionalViolations: string[] = [];

    for (let lvl = 1; lvl <= 118; lvl++) {
      if (lvl === 88) continue;
      const filePath = path.resolve(process.cwd(), `src/data/level${lvl}.json`);
      const data = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as LevelData;
      const blocking = (data.particles ?? []).filter((p) => blockingTypes.has(p.type));
      if (blocking.length === 0) continue;

      // Handcrafted Z=5 (Clone Alibi), Z=6 (Super-Quanta), Z=13/14 (Vertical Dive Tunnel)
      // require clone/dive primitives not yet supported by simulateLevelData, so skip simulator check if handcrafted failed even WITH particles
      if (isHandcraftedLevel(lvl) && !data.authorGhost) {
        continue;
      }

      const withoutParticles = simulateLevelData({ ...data, particles: [] });
      if (withoutParticles.success) {
        optionalViolations.push(
          `Z=${lvl} (${data.symbol}: ${blocking.map((p) => p.type).join('+')})`
        );
      }
    }

    expect(optionalViolations).toEqual([]);
  }, 60_000);
});
