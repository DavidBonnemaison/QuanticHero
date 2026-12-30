import type Phaser from 'phaser';
import {
  getChemicalFamily,
  getElementAtmospherePalette,
  getElementSpectroscopy
} from '../../data/spectroscopy';
import { getStrings } from '../../i18n/strings';
import {
  type DecayPlatformState,
  checkVerticalDiveTunnel,
  shouldTogglePhaseOnEvent
} from '../../mechanics/quantumMechanics';
import { createSuperpositionState } from '../../mechanics/wavefunctionCollapse';
import { PHYSICS } from '../../physics/constants';
import { getScreenWrapAxes, shouldBreakCrackedPlatform } from '../../physics/entanglementTether';
import {
  getPlasmaBounceVelocity,
  normalizeMatterState,
  shouldPlungeIntoLiquid
} from '../../physics/matterStates';
import { useGameStore } from '../../store';
import { gameEvents } from '../../tools/gameEvents';
import { isGodMode } from '../../tools/godMode';
import type { MatterState, Platform, Spike } from '../../types';
import type Hero from '../Hero';
import { PARTICLE_TEXTURE_KEYS, PORTAL_TEXTURE_KEY } from '../ProceduralTextures';
import {
  ADJ_BOTTOM,
  ADJ_LEFT,
  ADJ_RIGHT,
  ADJ_TOP,
  PLUM_BETA_HEX,
  SHADOW_TINT,
  SLATE_DARK_HEX,
  type SpikeOrientation,
  type WallKickSides,
  createBlockShadowTexture,
  createCrackedBlockTexture,
  createExtrudedBlockTexture,
  createRecessedCavityTexture,
  drawExtrudedBlock,
  drawTwoFacetSpikes
} from './MaquetteRenderer';
import { syncBodyAfterTeleport } from './QuantumSystems';
import type { GameSceneContext } from './types';

export const PRESSURE_PLATE_IDLE_COLOR = 0x2e8b6e;
export const PRESSURE_PLATE_ACTIVE_COLOR = 0x1f6b53;

function isJoinableSolidPlatform(p: Platform): boolean {
  const ms = normalizeMatterState(p.matterState);
  return (
    ms !== 'gas' &&
    ms !== 'liquid' &&
    !p.movesTo &&
    !p.phase &&
    !p.superposition &&
    !p.cracked &&
    !p.ephemeral
  );
}

/**
 * Computes a 4-bit adjacency mask (TOP=1, RIGHT=2, BOTTOM=4, LEFT=8) for contiguous
 * solid static blocks touching within <= 2px with >= 6px shared edge overlap.
 */
export function computePlatformAdjacencyMasks(platforms: ReadonlyArray<Platform>): number[] {
  const masks = new Array<number>(platforms.length).fill(0);
  for (let i = 0; i < platforms.length; i++) {
    const a = platforms[i];
    if (!isJoinableSolidPlatform(a)) continue;
    const aw = a.width ?? 200;
    const ah = a.height ?? 20;
    const ax1 = a.x + aw;
    const ay1 = a.y + ah;

    for (let j = i + 1; j < platforms.length; j++) {
      const b = platforms[j];
      if (!isJoinableSolidPlatform(b)) continue;
      const bw = b.width ?? 200;
      const bh = b.height ?? 20;
      const bx1 = b.x + bw;
      const by1 = b.y + bh;

      const xOverlap = Math.min(ax1, bx1) - Math.max(a.x, b.x);
      const yOverlap = Math.min(ay1, by1) - Math.max(a.y, b.y);

      if (xOverlap >= 6) {
        if (Math.abs(a.y - by1) <= 2) {
          masks[i] |= ADJ_TOP;
          masks[j] |= ADJ_BOTTOM;
        } else if (Math.abs(ay1 - b.y) <= 2) {
          masks[i] |= ADJ_BOTTOM;
          masks[j] |= ADJ_TOP;
        }
      }
      if (yOverlap >= 6) {
        if (Math.abs(a.x - bx1) <= 2) {
          masks[i] |= ADJ_LEFT;
          masks[j] |= ADJ_RIGHT;
        } else if (Math.abs(ax1 - b.x) <= 2) {
          masks[i] |= ADJ_RIGHT;
          masks[j] |= ADJ_LEFT;
        }
      }
    }
  }
  return masks;
}

/**
 * Precomputes up to 6 nearest solid neighbor indices per visual block within maxDistPx
 * (edge-to-edge distance) so heavy impacts can propagate damped micro-vibrations at zero GC.
 */
export function computePlatformNeighborIndices(
  visuals: ReadonlyArray<{
    x: number;
    y: number;
    width: number;
    height: number;
    matterState: MatterState;
  }>,
  maxDistPx = 160,
  maxNeighbors = 6
): number[][] {
  const result: number[][] = new Array(visuals.length);
  for (let i = 0; i < visuals.length; i++) {
    const a = visuals[i];
    if (a.matterState === 'gas' || a.matterState === 'liquid') {
      result[i] = [];
      continue;
    }
    const ax1 = a.x + a.width;
    const ay1 = a.y + a.height;
    const candidates: Array<{ idx: number; dist: number }> = [];
    for (let j = 0; j < visuals.length; j++) {
      if (i === j) continue;
      const b = visuals[j];
      if (b.matterState === 'gas' || b.matterState === 'liquid') continue;
      const gapX = Math.max(0, Math.max(b.x - ax1, a.x - (b.x + b.width)));
      const gapY = Math.max(0, Math.max(b.y - ay1, a.y - (b.y + b.height)));
      const dist = Math.hypot(gapX, gapY);
      if (dist <= maxDistPx) {
        candidates.push({ idx: j, dist });
      }
    }
    candidates.sort((u, v) => u.dist - v.dist);
    result[i] = candidates.slice(0, maxNeighbors).map((c) => c.idx);
  }
  return result;
}

/**
 * Determines which vertical face(s) of a `kind: 'wall'` block are physically reachable
 * for wall-kicks so cyan bounce plates are only inlaid on bounceable sides (Section 3.5.2).
 */
export function resolveWallKickSides(
  wall: Pick<Platform, 'x' | 'y' | 'width' | 'height'>,
  platforms: ReadonlyArray<Platform>,
  levelWidth: number
): WallKickSides {
  const w = wall.width ?? 200;
  const h = wall.height ?? 20;

  let blockedLeft = wall.x <= 24;
  let blockedRight = wall.x + w >= levelWidth - 48;

  for (const other of platforms) {
    if (other === wall) continue;
    const ms = normalizeMatterState(other.matterState);
    if (ms === 'gas' || ms === 'liquid' || other.superposition) continue;
    const ow = other.width ?? 200;
    const oh = other.height ?? 20;
    const vOverlap = Math.min(wall.y + h, other.y + oh) - Math.max(wall.y, other.y);
    if (vOverlap < Math.min(h, oh) * 0.6) continue;
    if (Math.abs(other.x + ow - wall.x) <= 8) {
      blockedLeft = true;
    }
    if (Math.abs(wall.x + w - other.x) <= 8) {
      blockedRight = true;
    }
  }

  if (blockedLeft && !blockedRight) return 'right';
  if (blockedRight && !blockedLeft) return 'left';
  return 'both';
}

/**
 * Checks whether >= 80% of a spike group's attachment edge rests on a compatible solid platform.
 * Orphan spikes failing this check receive a flat beveled neutral plinth (Section 3.5.5).
 */
export function isSpikeSupportedByPlatform(
  spike: Pick<Spike, 'x' | 'y' | 'width' | 'height' | 'phase'>,
  orientation: SpikeOrientation,
  platforms: ReadonlyArray<Platform>
): boolean {
  const w = spike.width ?? 200;
  const h = spike.height ?? 20;
  const isHorizontal = orientation === 'up' || orientation === 'down';
  const targetStart = isHorizontal ? spike.x : spike.y;
  const targetEnd = isHorizontal ? spike.x + w : spike.y + h;
  const targetSpan = Math.max(1, targetEnd - targetStart);

  const coveredIntervals: Array<[number, number]> = [];
  for (const p of platforms) {
    const ms = normalizeMatterState(p.matterState);
    if (ms === 'gas' || ms === 'liquid' || p.superposition) continue;
    if (p.phase && p.phase !== spike.phase) continue;

    const pw = p.width ?? 200;
    const ph = p.height ?? 20;

    if (orientation === 'up') {
      if (Math.abs(spike.y + h - p.y) > 6) continue;
      const a = Math.max(targetStart, p.x);
      const b = Math.min(targetEnd, p.x + pw);
      if (b > a) coveredIntervals.push([a, b]);
    } else if (orientation === 'down') {
      if (Math.abs(spike.y - (p.y + ph)) > 6) continue;
      const a = Math.max(targetStart, p.x);
      const b = Math.min(targetEnd, p.x + pw);
      if (b > a) coveredIntervals.push([a, b]);
    } else if (orientation === 'right') {
      if (Math.abs(spike.x - (p.x + pw)) > 6) continue;
      const a = Math.max(targetStart, p.y);
      const b = Math.min(targetEnd, p.y + ph);
      if (b > a) coveredIntervals.push([a, b]);
    } else {
      if (Math.abs(spike.x + w - p.x) > 6) continue;
      const a = Math.max(targetStart, p.y);
      const b = Math.min(targetEnd, p.y + ph);
      if (b > a) coveredIntervals.push([a, b]);
    }
  }

  if (coveredIntervals.length === 0) return false;
  coveredIntervals.sort((i1, i2) => i1[0] - i2[0]);
  let coveredLen = 0;
  let curStart = coveredIntervals[0][0];
  let curEnd = coveredIntervals[0][1];
  for (let i = 1; i < coveredIntervals.length; i++) {
    const [nextStart, nextEnd] = coveredIntervals[i];
    if (nextStart <= curEnd) {
      curEnd = Math.max(curEnd, nextEnd);
    } else {
      coveredLen += curEnd - curStart;
      curStart = nextStart;
      curEnd = nextEnd;
    }
  }
  coveredLen += curEnd - curStart;

  return coveredLen >= targetSpan * 0.8;
}

/**
 * Builds level geometry (bounds, platforms, spikes, collapse jaws, particles,
 * portals, gates, pressure plates) and wires Arcade Physics colliders/overlaps.
 */
export function buildSceneBounds(ctx: GameSceneContext): void {
  ctx.sceneBounds = ctx.physics.add.staticGroup();
  const wrapAxes = getScreenWrapAxes(ctx.levelData.screenWrap);

  if (!wrapAxes.horizontal) {
    const leftWall = ctx.add.rectangle(-20, ctx.levelData.height / 2, 40, ctx.levelData.height);
    ctx.physics.add.existing(leftWall, true);
    leftWall.setVisible(false);
    leftWall.setData('boundary', 'left');
    ctx.sceneBounds.add(leftWall);

    const rightWall = ctx.add.rectangle(
      ctx.levelData.width + 20,
      ctx.levelData.height / 2,
      40,
      ctx.levelData.height
    );
    ctx.physics.add.existing(rightWall, true);
    rightWall.setVisible(false);
    rightWall.setData('boundary', 'right');
    ctx.sceneBounds.add(rightWall);
  }

  if (!wrapAxes.vertical) {
    const ceiling = ctx.add.rectangle(ctx.levelData.width / 2, -20, ctx.levelData.width + 80, 40);
    ctx.physics.add.existing(ceiling, true);
    ceiling.setVisible(false);
    ceiling.setData('boundary', 'ceiling');
    ctx.sceneBounds.add(ceiling);
  }

  if (wrapAxes.horizontal || wrapAxes.vertical) {
    ctx.screenWrapGraphics = ctx.add.graphics();
    ctx.screenWrapGraphics.setDepth(22);
  }
}

export function buildPlatforms(ctx: GameSceneContext): void {
  ctx.platforms = ctx.physics.add.staticGroup();
  ctx.movingPlatformsGroup = ctx.physics.add.group({
    allowGravity: false,
    immovable: true,
    frictionX: 1
  });

  ctx.hasPhasePlatforms =
    ctx.levelData.platforms.some((p) => Boolean(p.phase)) ||
    ctx.levelData.spikes.some((s) => Boolean(s.phase));
  if (ctx.hasPhasePlatforms) {
    ctx.currentPhase = 'cyan';
  }
  const phaseTrigger = ctx.levelData.phaseTrigger ?? 'jump';
  const unsubJump = gameEvents.on('hero:jump', () => {
    if (!ctx.isLevelCompleted && !ctx.isRespawning && !ctx.isTransitioningLevel) {
      ctx.jumpCount += 1;
    }
    if (ctx.hasPhasePlatforms && shouldTogglePhaseOnEvent(phaseTrigger, 'jump')) {
      ctx.toggleLevelPhase();
    }
  });
  const unsubWall = shouldTogglePhaseOnEvent(phaseTrigger, 'wall')
    ? gameEvents.on('hero:wall_bounce', () => {
        if (
          ctx.hasPhasePlatforms &&
          !ctx.isLevelCompleted &&
          !ctx.isRespawning &&
          !ctx.isTransitioningLevel
        ) {
          ctx.toggleLevelPhase();
        }
      })
    : null;
  const unsubDive = shouldTogglePhaseOnEvent(phaseTrigger, 'dive')
    ? gameEvents.on('hero:dive', () => {
        if (
          ctx.hasPhasePlatforms &&
          !ctx.isLevelCompleted &&
          !ctx.isRespawning &&
          !ctx.isTransitioningLevel
        ) {
          ctx.toggleLevelPhase();
        }
      })
    : null;
  ctx.unsubJump = () => {
    unsubJump();
    unsubWall?.();
    unsubDive?.();
  };

  const atomicRaw =
    ctx.levelData?.symbol || ctx.levelData?.id || useGameStore.getState().currentLevel || 1;
  const atomicZ = getElementSpectroscopy(atomicRaw).z;
  const chemicalFamily = getChemicalFamily(atomicZ);
  const atmosphere = getElementAtmospherePalette(atomicZ);
  const adjacencyMasks = computePlatformAdjacencyMasks(ctx.levelData.platforms);
  ctx.maquettePlatforms = [];
  if (typeof ctx.add.graphics === 'function') {
    const z2Gfx = ctx.add.graphics();
    z2Gfx.setDepth?.(6);
    z2Gfx.setScrollFactor?.(1);
    ctx.worldPlatformsZ2Graphics = z2Gfx;

    const z3Gfx = ctx.add.graphics();
    z3Gfx.setDepth?.(11);
    z3Gfx.setScrollFactor?.(1);
    ctx.worldPlatformsZ3Graphics = z3Gfx;

    const matterGfx = ctx.add.graphics();
    matterGfx.setDepth?.(12);
    matterGfx.setScrollFactor?.(1);
    ctx.matterGraphics = matterGfx;
  }

  for (let platIdx = 0; platIdx < ctx.levelData.platforms.length; platIdx++) {
    const p = ctx.levelData.platforms[platIdx];
    const width = p.width ?? 200;
    const height = p.height ?? 20;
    const matterState = normalizeMatterState(p.matterState);

    const isWall = p.kind === 'wall';
    const isEphemeral = Boolean(p.ephemeral || p.color?.toLowerCase() === '#f1c40f');
    const isCracked = Boolean(p.cracked);
    const hasDecay = Boolean(p.decayMs && p.decayMs > 0);
    const isMoving = Boolean(p.movesTo);
    const isMajorBoundary =
      width >= 260 ||
      height >= 120 ||
      p.y >= ctx.levelData.height - 80 ||
      p.x <= 24 ||
      p.x + width >= ctx.levelData.width - 24;

    let frontHex =
      isMajorBoundary || platIdx % 2 === 0
        ? atmosphere.primaryBlockHex
        : atmosphere.secondaryBlockHex;
    let cavityHex = atmosphere.cavityHex;
    if (isWall) {
      frontHex = atmosphere.primaryBlockHex;
    } else if (isEphemeral) {
      frontHex = '#C99A2E';
    } else if (p.phase === 'cyan') {
      frontHex = '#1C8EA6';
      cavityHex = '#BEE5EE';
    } else if (p.phase === 'magenta') {
      frontHex = '#9A3D94';
      cavityHex = '#E5C8E8';
    } else if (hasDecay) {
      frontHex = '#A86F43';
    } else if (isCracked) {
      frontHex = '#B89162';
    } else if (matterState === 'cryo') {
      frontHex = '#5EB6D9';
    } else if (matterState === 'plasma') {
      frontHex = '#E68A1E';
    }

    const wallKickSides = isWall
      ? resolveWallKickSides(p, ctx.levelData.platforms, ctx.levelData.width)
      : undefined;

    // Keep transparent Arcade Physics collider rect (visuals rendered in Z2/Z3 Maquette layers)
    const rect = ctx.add.rectangle(p.x + width / 2, p.y + height / 2, width, height, 0x000000, 0);
    rect.setData('matterState', matterState);
    rect.setData('platformDef', p);
    if (isEphemeral) {
      rect.setData('ephemeral', true);
      ctx.ephemeralPlatforms.push(rect);
    }

    if (isWall) {
      rect.setData('kind', 'wall');
    } else if (matterState === 'liquid') {
      let waveGfx: Phaser.GameObjects.Graphics | undefined;
      if (typeof ctx.add.graphics === 'function') {
        const rimGfx = ctx.add.graphics();
        ctx.levelDecorGraphics?.push(rimGfx);
        rimGfx.setDepth?.(6);
        rimGfx.setScrollFactor?.(1);
        rimGfx.fillStyle?.(0x262a36, 0.14);
        rimGfx.fillRect?.(p.x - 4, p.y + 4, width + 8, height + 3);
        rimGfx.fillStyle?.(0x2f3a4d, 0.88);
        rimGfx.fillRect?.(p.x - 4, p.y - 2, 4, height + 6);
        rimGfx.fillRect?.(p.x + width, p.y - 2, 4, height + 6);
        rimGfx.fillRect?.(p.x - 4, p.y + height, width + 8, 5);
        rimGfx.fillStyle?.(0xe5dfd3, 0.55);
        rimGfx.fillRect?.(p.x - 4, p.y - 2, 4, 2);
        rimGfx.fillRect?.(p.x + width, p.y - 2, 4, 2);

        waveGfx = ctx.add.graphics();
        waveGfx.setDepth?.(12);
        waveGfx.fillStyle?.(0x2b7a9b, 0.36);
        waveGfx.fillRect?.(p.x, p.y, width, height);
        waveGfx.lineStyle?.(1.5, 0x2b7a9b, 0.92);
        waveGfx.strokeRect?.(p.x, p.y, width, height);

        const topY = p.y + 3;
        const step = 12;
        waveGfx.lineStyle?.(1.5, 0x76cdd9, 0.88);
        waveGfx.beginPath?.();
        for (let wx = 0; wx <= width; wx += step) {
          const px = p.x + Math.min(wx, width);
          const py = topY + Math.sin((wx / step) * Math.PI) * 2.2;
          if (wx === 0) {
            waveGfx.moveTo?.(px, py);
          } else {
            waveGfx.lineTo?.(px, py);
          }
        }
        waveGfx.strokePath?.();
        waveGfx.lineStyle?.(1, 0x2b7a9b, 0.45);
        for (let sx = 12; sx < width - 16; sx += 34) {
          waveGfx.lineBetween?.(p.x + sx, p.y + 11, p.x + Math.min(sx + 16, width - 8), p.y + 11);
        }
      }
      ctx.liquidPlatforms.push({ rect, startY: p.y + height / 2, waveGfx });
    } else if (matterState === 'gas') {
      if (typeof ctx.add.graphics === 'function') {
        const ventGfx = ctx.add.graphics();
        ctx.levelDecorGraphics?.push(ventGfx);
        ventGfx.setDepth?.(6.5);
        ventGfx.setScrollFactor?.(1);
        const ventH = 8;
        const ventY = p.y + height - ventH;
        ventGfx.fillStyle?.(0x2f3a4d, 0.92);
        ventGfx.fillRect?.(p.x - 2, ventY, width + 4, ventH);
        ventGfx.fillStyle?.(0xd9a13b, 0.8);
        ventGfx.fillRect?.(p.x - 2, ventY, width + 4, 1.5);
        ventGfx.fillStyle?.(0x52c4d6, 0.55);
        for (let lx = 6; lx < width - 4; lx += 12) {
          ventGfx.fillRect?.(p.x + lx, ventY + 3, 6, 2);
        }
      }
      ctx.gasPlatforms.push(rect);
    }

    if (p.phase) {
      rect.setData('phase', p.phase);
      ctx.phasePlatforms.push({ rect, phase: p.phase });
    }

    if (isCracked) {
      rect.setData('cracked', true);
      if (p.crackedMinVy !== undefined) {
        rect.setData('crackedMinVy', p.crackedMinVy);
      }
      ctx.crackedPlatforms.push(rect);
    }

    if (hasDecay && p.decayMs) {
      const decayState: DecayPlatformState = {
        timerMs: 0,
        decayMs: p.decayMs,
        triggered: false,
        collapsed: false,
        respawnTimerMs: 0
      };
      rect.setData('decayState', decayState);
      ctx.decayPlatforms.push({
        rect,
        state: decayState,
        startX: p.x + width / 2,
        startY: p.y + height / 2
      });
    }

    if (p.movesTo) {
      ctx.physics.add.existing(rect, false);
      ctx.movingPlatformsGroup.add(rect);
      const body = rect.body as Phaser.Physics.Arcade.Body;
      body.setImmovable(true);
      body.setAllowGravity(false);

      const dirX =
        p.movesTo.x !== undefined
          ? p.movesTo.x > p.x
            ? 'right'
            : p.movesTo.x < p.x
              ? 'left'
              : null
          : null;
      const dirY =
        p.movesTo.y !== undefined
          ? p.movesTo.y > p.y
            ? 'bottom'
            : p.movesTo.y < p.y
              ? 'top'
              : null
          : null;
      ctx.movingPlatforms.push({
        rect,
        movesTo: p.movesTo,
        direction: { x: dirX, y: dirY },
        initialDirection: { x: dirX, y: dirY },
        width,
        height,
        startX: p.x + width / 2,
        startY: p.y + height / 2
      });
    } else {
      rect.setData('baseY', rect.y);
      ctx.physics.add.existing(rect, true);
      if (matterState === 'gas') {
        const gasBody = rect.body as Phaser.Physics.Arcade.StaticBody | null;
        if (gasBody) {
          gasBody.checkCollision.none = true;
        }
      }
      if (p.superposition) {
        const superId = `super_plat_${platIdx}`;
        rect.setData('superpositionId', superId);
        rect.setVisible(false);
        const superBody = rect.body as Phaser.Physics.Arcade.StaticBody | null;
        if (superBody) {
          superBody.checkCollision.none = true;
          superBody.enable = false;
        }
        if (!ctx.superposedPlatforms) {
          ctx.superposedPlatforms = [];
        }
        ctx.superposedPlatforms.push({
          id: superId,
          rect,
          base: { x: p.x, y: p.y, width, height },
          config: p.superposition,
          runtime: createSuperpositionState(p.superposition.lockDurationMs),
          phaseOffsetMs: 0,
          collapseExtrude: 1
        });
      }
      ctx.platforms.add(rect);
    }

    if (!p.superposition) {
      const initialExtrude = p.phase && p.phase !== ctx.currentPhase ? 0 : 1;
      const adjacencyMask = adjacencyMasks[platIdx] ?? 0;
      let z2Image: Phaser.GameObjects.Image | null = null;
      let z3Image: Phaser.GameObjects.Image | null = null;
      let z3PadLeft = 0;
      let z3PadTop = 0;

      if (
        typeof ctx.add.image === 'function' &&
        matterState !== 'liquid' &&
        matterState !== 'gas'
      ) {
        if (p.phase || hasDecay || isEphemeral) {
          const cavTex = createRecessedCavityTexture(
            ctx as unknown as Phaser.Scene,
            width,
            height,
            cavityHex,
            p.phase
          );
          if (cavTex) {
            const cavImg = ctx.add.image(p.x, p.y, cavTex.key);
            cavImg.setOrigin?.(0, 0);
            cavImg.setDisplaySize?.(cavTex.logicalWidth, cavTex.logicalHeight);
            cavImg.setDepth?.(6);
            cavImg.setScrollFactor?.(1);
            cavImg.setVisible?.(!isMoving || initialExtrude < 0.99);
            z2Image = cavImg;
          }
        }

        let z25ShadowImage: Phaser.GameObjects.Image | null = null;
        let z25PadLeft = 0;
        let z25PadTop = 0;

        const blockTex = isCracked
          ? createCrackedBlockTexture(
              ctx as unknown as Phaser.Scene,
              width,
              height,
              frontHex,
              false,
              chemicalFamily
            )
          : createExtrudedBlockTexture(ctx as unknown as Phaser.Scene, {
              width,
              height,
              frontHex,
              phase: p.phase,
              isWallKick: isWall,
              wallKickSides,
              matterState,
              hasDecay,
              castShadow: false,
              chemicalFamily,
              adjacencyMask
            });

        if (blockTex) {
          const shadowTex = createBlockShadowTexture(
            ctx as unknown as Phaser.Scene,
            width,
            height,
            isCracked ? 9 : 12,
            matterState === 'plasma' ? 14 : 18
          );
          if (shadowTex) {
            z25PadLeft = shadowTex.padLeft;
            z25PadTop = shadowTex.padTop;
            const shadowImg = ctx.add.image(
              p.x + 3 * initialExtrude - z25PadLeft,
              p.y + 4 * initialExtrude - z25PadTop,
              shadowTex.key
            );
            shadowImg.setOrigin?.(0, 0);
            shadowImg.setDisplaySize?.(shadowTex.logicalWidth, shadowTex.logicalHeight);
            shadowImg.setDepth?.(9);
            shadowImg.setScrollFactor?.(1);
            shadowImg.setVisible?.(initialExtrude > 0.01);
            z25ShadowImage = shadowImg;
          }

          z3PadLeft = blockTex.padLeft;
          z3PadTop = blockTex.padTop;
          const img = ctx.add.image(
            p.x - 3 * initialExtrude - z3PadLeft,
            p.y - 4 * initialExtrude - z3PadTop,
            blockTex.key
          );
          img.setOrigin?.(0, 0);
          img.setDisplaySize?.(blockTex.logicalWidth, blockTex.logicalHeight);
          img.setDepth?.(10);
          img.setScrollFactor?.(1);
          img.setVisible?.(initialExtrude > 0.01);
          z3Image = img;
        }

        ctx.maquettePlatforms.push({
          rect,
          def: p,
          platIdx,
          x: p.x,
          y: p.y,
          width,
          height,
          baseCenterY: p.y + height / 2,
          frontHex,
          cavityHex,
          matterState,
          isWallKick: isWall,
          wallKickSides,
          isEphemeral,
          isCracked,
          hasDecay,
          isMoving,
          phase: p.phase,
          extrude: initialExtrude,
          animFromExtrude: initialExtrude,
          animToExtrude: initialExtrude,
          animElapsedMs: 110,
          wallFlashUntilMs: 0,
          plasmaBounceUntilMs: 0,
          z2Image,
          z25ShadowImage,
          z25PadLeft,
          z25PadTop,
          z3Image,
          z3PadLeft,
          z3PadTop,
          adjacencyMask
        });
        continue;
      }

      ctx.maquettePlatforms.push({
        rect,
        def: p,
        platIdx,
        x: p.x,
        y: p.y,
        width,
        height,
        baseCenterY: p.y + height / 2,
        frontHex,
        cavityHex,
        matterState,
        isWallKick: isWall,
        wallKickSides,
        isEphemeral,
        isCracked,
        hasDecay,
        isMoving,
        phase: p.phase,
        extrude: initialExtrude,
        animFromExtrude: initialExtrude,
        animToExtrude: initialExtrude,
        animElapsedMs: 110,
        wallFlashUntilMs: 0,
        plasmaBounceUntilMs: 0,
        z2Image,
        z3Image,
        z3PadLeft,
        z3PadTop,
        adjacencyMask
      });
    }
  }

  const neighborTable = computePlatformNeighborIndices(ctx.maquettePlatforms, 160, 6);
  for (let i = 0; i < ctx.maquettePlatforms.length; i++) {
    ctx.maquettePlatforms[i].neighborIndices = neighborTable[i];
  }

  if (ctx.hasPhasePlatforms) {
    ctx.applyPhase(ctx.currentPhase);
  }
}

export function resolveSpikeOrientation(
  spike: { x: number; y: number; width?: number; height?: number },
  platforms: Platform[],
  levelWidth: number,
  levelHeight: number
): SpikeOrientation {
  const w = spike.width ?? 200;
  const h = spike.height ?? 20;
  if (h > w * 1.25) {
    if (spike.x <= 24) return 'right';
    if (spike.x + w >= levelWidth - 24) return 'left';
    let touchLeft = false;
    let touchRight = false;
    for (const p of platforms) {
      const pw = p.width ?? 200;
      const ph = p.height ?? 20;
      const vOverlap = spike.y < p.y + ph - 2 && spike.y + h > p.y + 2;
      if (!vOverlap) continue;
      if (Math.abs(spike.x - (p.x + pw)) <= 12) touchLeft = true;
      if (Math.abs(spike.x + w - p.x) <= 12) touchRight = true;
    }
    if (touchRight && !touchLeft) return 'left';
    return 'right';
  }
  if (spike.y <= 24) return 'down';
  if (spike.y + h >= levelHeight - 24) return 'up';
  let touchBelow = false;
  let touchAbove = false;
  for (const p of platforms) {
    const pw = p.width ?? 200;
    const ph = p.height ?? 20;
    const hOverlap = spike.x < p.x + pw - 2 && spike.x + w > p.x + 2;
    if (!hOverlap) continue;
    if (Math.abs(spike.y + h - p.y) <= 12) touchBelow = true;
    if (Math.abs(spike.y - (p.y + ph)) <= 12) touchAbove = true;
  }
  if (touchAbove && !touchBelow) return 'down';
  return 'up';
}

function drawRecessedSpikeGrooves(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  orientation: SpikeOrientation
): void {
  if (typeof g.fillTriangle !== 'function') return;
  const isVertical = orientation === 'left' || orientation === 'right';
  const span = isVertical ? height : width;
  const toothSize = span <= 40 ? Math.max(10, Math.round(span / 2)) : 16;
  const count = Math.max(1, Math.floor(span / toothSize));
  const step = span / count;

  g.fillStyle(SHADOW_TINT, 0.14);
  g.lineStyle(1, 0xffffff, 0.45);
  for (let i = 0; i < count; i++) {
    if (orientation === 'up') {
      const x0 = x + i * step;
      const x1 = x0 + step;
      const xm = (x0 + x1) * 0.5;
      g.fillTriangle(x0 + 1, y + height, xm, y + 3, x1 - 1, y + height);
      g.lineBetween?.(x0 + 1, y + height, xm, y + 3);
    } else if (orientation === 'down') {
      const x0 = x + i * step;
      const x1 = x0 + step;
      const xm = (x0 + x1) * 0.5;
      g.fillTriangle(x0 + 1, y, xm, y + height - 3, x1 - 1, y);
      g.lineBetween?.(x0 + 1, y, xm, y + height - 3);
    } else if (orientation === 'right') {
      const y0 = y + i * step;
      const y1 = y0 + step;
      const ym = (y0 + y1) * 0.5;
      g.fillTriangle(x, y0 + 1, x + width - 3, ym, x, y1 - 1);
      g.lineBetween?.(x, y0 + 1, x + width - 3, ym);
    } else {
      const y0 = y + i * step;
      const y1 = y0 + step;
      const ym = (y0 + y1) * 0.5;
      g.fillTriangle(x + width, y0 + 1, x + 3, ym, x + width, y1 - 1);
      g.lineBetween?.(x + width, y0 + 1, x + 3, ym);
    }
  }
}

export function buildSpikesAndCollapse(ctx: GameSceneContext): void {
  ctx.spikes = ctx.physics.add.staticGroup();
  ctx.spikePlinthImages = [];
  const spikeGfx = ctx.add.graphics();
  spikeGfx.setDepth(12);
  ctx.spikeGfx = spikeGfx;

  const atomicRaw =
    ctx.levelData?.symbol || ctx.levelData?.id || useGameStore.getState().currentLevel || 1;
  const plinthHex = getElementAtmospherePalette(
    getElementSpectroscopy(atomicRaw).z
  ).secondaryBlockHex;

  const createSpikePlinth = (
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    orientation: SpikeOrientation,
    fallbackGfx: Phaser.GameObjects.Graphics | null
  ): Phaser.GameObjects.Image | null => {
    const thickness = 7;
    const plinthRect =
      orientation === 'up'
        ? { x: sx, y: sy + sh - 1, width: sw, height: thickness }
        : orientation === 'down'
          ? { x: sx, y: sy - thickness + 1, width: sw, height: thickness }
          : orientation === 'right'
            ? { x: sx - thickness + 1, y: sy, width: thickness, height: sh }
            : { x: sx + sw - 1, y: sy, width: thickness, height: sh };

    if (typeof ctx.add.image === 'function') {
      const atomicRaw =
        ctx.levelData?.symbol || ctx.levelData?.id || useGameStore.getState().currentLevel || 1;
      const plinthTex = createExtrudedBlockTexture(ctx as unknown as Phaser.Scene, {
        width: plinthRect.width,
        height: plinthRect.height,
        frontHex: plinthHex,
        depthPx: 5,
        chamferSize: 2,
        chemicalFamily: getChemicalFamily(getElementSpectroscopy(atomicRaw).z)
      });
      if (plinthTex) {
        const img = ctx.add.image(
          plinthRect.x - plinthTex.padLeft,
          plinthRect.y - plinthTex.padTop,
          plinthTex.key
        );
        img.setOrigin?.(0, 0);
        img.setDisplaySize?.(plinthTex.logicalWidth, plinthTex.logicalHeight);
        img.setDepth?.(11);
        img.setScrollFactor?.(1);
        ctx.spikePlinthImages?.push(img);
        return img;
      }
    }

    if (
      fallbackGfx &&
      typeof fallbackGfx.fillRect === 'function' &&
      typeof fallbackGfx.fillTriangle === 'function'
    ) {
      drawExtrudedBlock(fallbackGfx, {
        x: plinthRect.x,
        y: plinthRect.y,
        width: plinthRect.width,
        height: plinthRect.height,
        frontHex: plinthHex,
        depthPx: 5,
        chamferSize: 2
      });
    }
    return null;
  };

  for (let spikeIdx = 0; spikeIdx < ctx.levelData.spikes.length; spikeIdx++) {
    const s = ctx.levelData.spikes[spikeIdx];
    const width = s.width ?? 200;
    const height = s.height ?? 20;
    const orientation = resolveSpikeOrientation(
      s,
      ctx.levelData.platforms,
      ctx.levelData.width,
      ctx.levelData.height
    );
    // Transparent collider hitbox; Maquette 2-facet pyramids rendered in Graphics layers
    const spikeRect = ctx.add.rectangle(
      s.x + width / 2,
      s.y + height / 2,
      width,
      height,
      0x000000,
      0
    );
    ctx.physics.add.existing(spikeRect, true);

    if (s.superposition) {
      const superId = `super_spike_${spikeIdx}`;
      spikeRect.setData('superpositionId', superId);
      spikeRect.setVisible(false);
      const spikeBody = spikeRect.body as Phaser.Physics.Arcade.StaticBody | null;
      if (spikeBody) {
        spikeBody.checkCollision.none = true;
        spikeBody.enable = false;
      }
      if (!ctx.superposedSpikes) {
        ctx.superposedSpikes = [];
      }
      ctx.superposedSpikes.push({
        id: superId,
        rect: spikeRect,
        base: { x: s.x, y: s.y, width, height },
        config: s.superposition,
        runtime: createSuperpositionState(s.superposition.lockDurationMs),
        phaseOffsetMs: 0,
        collapseExtrude: 1,
        orientation
      });
      ctx.spikes.add(spikeRect);
      continue;
    }

    ctx.spikes.add(spikeRect);

    const needsPlinth = !isSpikeSupportedByPlatform(s, orientation, ctx.levelData.platforms);

    if (s.phase) {
      spikeRect.setData('phase', s.phase);
      const pSpikeGfx = typeof ctx.add.graphics === 'function' ? ctx.add.graphics() : null;
      const plinthImage = needsPlinth
        ? createSpikePlinth(s.x, s.y, width, height, orientation, pSpikeGfx)
        : null;
      if (pSpikeGfx) {
        pSpikeGfx.setDepth(12);
        if (
          typeof pSpikeGfx.fillTriangle === 'function' &&
          typeof pSpikeGfx.fillRect === 'function'
        ) {
          drawTwoFacetSpikes(pSpikeGfx, s.x, s.y, width, height, orientation);
        }
      }
      const recessedGfx = typeof ctx.add.graphics === 'function' ? ctx.add.graphics() : null;
      if (recessedGfx) {
        recessedGfx.setDepth(6);
        drawRecessedSpikeGrooves(recessedGfx, s.x, s.y, width, height, orientation);
      }
      if (!ctx.phaseSpikes) {
        ctx.phaseSpikes = [];
      }
      ctx.phaseSpikes.push({
        rect: spikeRect,
        gfx: pSpikeGfx,
        recessedGfx,
        plinthImage,
        phase: s.phase,
        orientation
      });
      continue;
    }

    if (needsPlinth) {
      createSpikePlinth(s.x, s.y, width, height, orientation, spikeGfx);
    }

    if (typeof spikeGfx.fillTriangle === 'function' && typeof spikeGfx.fillRect === 'function') {
      drawTwoFacetSpikes(spikeGfx, s.x, s.y, width, height, orientation);
    }
  }

  if (ctx.levelData.collapse) {
    ctx.collapseConfig = ctx.levelData.collapse;
    ctx.collapseTopSpikes = ctx.add.rectangle(
      ctx.levelData.width / 2,
      PHYSICS.COLLAPSE_TOP_START_Y / 2,
      ctx.levelData.width + 40,
      PHYSICS.COLLAPSE_TOP_START_Y,
      0x000000,
      0
    );
    ctx.collapseTopSpikes.setDepth(15);
    ctx.physics.add.existing(ctx.collapseTopSpikes, true);
    ctx.spikes.add(ctx.collapseTopSpikes);

    ctx.collapseBottomSpikes = ctx.add.rectangle(
      ctx.levelData.width / 2,
      ctx.levelData.height - PHYSICS.COLLAPSE_BOTTOM_MARGIN_Y + 80,
      ctx.levelData.width + 40,
      160,
      0x000000,
      0
    );
    ctx.collapseBottomSpikes.setDepth(15);
    ctx.physics.add.existing(ctx.collapseBottomSpikes, true);
    ctx.spikes.add(ctx.collapseBottomSpikes);

    if (typeof ctx.add.graphics === 'function') {
      ctx.collapseGfx = ctx.add.graphics();
      ctx.collapseGfx.setDepth(15);
    }
  }
}

export function buildParticles(ctx: GameSceneContext): void {
  ctx.particles = ctx.physics.add.group({
    allowGravity: false,
    immovable: true
  });

  let partIdx = 0;
  for (const part of ctx.levelData.particles) {
    const textureKey = PARTICLE_TEXTURE_KEYS[part.type] || PARTICLE_TEXTURE_KEYS.duplicate;
    const sprite = ctx.physics.add.sprite(part.x, part.y, textureKey);
    // 64x64 procedural glyph scaled to ~28px visual with ~20x20 hitbox parity (45 * 0.44 = 19.8)
    sprite.setScale(0.44, 0.44);
    sprite.setDepth?.(14.5);
    sprite.setData('type', part.type);
    sprite.setData('startX', part.x);
    sprite.setData('startY', part.y);
    sprite.setData('particleIndex', partIdx++);
    if (part.restoresEphemeral) {
      sprite.setData('restoresEphemeral', true);
    }
    ctx.particles.add(sprite);
    const pBody = sprite.body as Phaser.Physics.Arcade.Body;
    pBody.setImmovable(true);
    pBody.setAllowGravity(false);
    pBody.setSize?.(45, 45);
  }
}

export function buildPortalsGatesAndPlates(ctx: GameSceneContext): void {
  const portalX = ctx.levelData.door.x - 48;
  const portalY = ctx.levelData.door.y - 96;
  ctx.portalSprite = ctx.physics.add.sprite(portalX, portalY, PORTAL_TEXTURE_KEY);
  // 128x128 procedural singularity scaled to ~72x72 matching legacy portal hitbox
  ctx.portalSprite.setScale(0.56, 0.56);
  ctx.portalSprite.setDepth?.(13);
  const portalBody = ctx.portalSprite.body as Phaser.Physics.Arcade.Body;
  portalBody.setImmovable(true);
  portalBody.setAllowGravity(false);
  portalBody.moves = false;

  if (typeof ctx.add.graphics === 'function') {
    ctx.portalGraphics = ctx.add.graphics();
    ctx.portalGraphics.setDepth?.(14);
  }

  ctx.gatesGroup = ctx.physics.add.staticGroup();
  ctx.gatesMap.clear();
  if (ctx.levelData.gates && ctx.levelData.gates.length > 0) {
    for (const g of ctx.levelData.gates) {
      // Transparent collider; Maquette Z3 slate barrier + 2 ochre stripes drawn by QuantumSystems / CanvasTexture
      const gateRect = ctx.add.rectangle(
        g.x + g.width / 2,
        g.y + g.height / 2,
        g.width,
        g.height,
        0x000000,
        0
      );
      ctx.physics.add.existing(gateRect, true);
      ctx.gatesGroup.add(gateRect);

      let z25ShadowImage: Phaser.GameObjects.Image | null = null;
      let z25PadLeft = 0;
      let z25PadTop = 0;
      let z3Image: Phaser.GameObjects.Image | null = null;
      let z3PadLeft = 0;
      let z3PadTop = 0;
      if (typeof ctx.add.image === 'function') {
        const gateAtomicRaw =
          ctx.levelData?.symbol || ctx.levelData?.id || useGameStore.getState().currentLevel || 1;
        const gateTex = createExtrudedBlockTexture(ctx as unknown as Phaser.Scene, {
          width: g.width,
          height: g.height,
          frontHex: SLATE_DARK_HEX,
          isGate: true,
          castShadow: false,
          chemicalFamily: getChemicalFamily(getElementSpectroscopy(gateAtomicRaw).z)
        });
        if (gateTex) {
          const shadowTex = createBlockShadowTexture(
            ctx as unknown as Phaser.Scene,
            g.width,
            g.height,
            12,
            18
          );
          if (shadowTex) {
            z25PadLeft = shadowTex.padLeft;
            z25PadTop = shadowTex.padTop;
            const sImg = ctx.add.image(g.x + 3 - z25PadLeft, g.y + 4 - z25PadTop, shadowTex.key);
            sImg.setOrigin?.(0, 0);
            sImg.setDisplaySize?.(shadowTex.logicalWidth, shadowTex.logicalHeight);
            sImg.setDepth?.(9);
            sImg.setScrollFactor?.(1);
            z25ShadowImage = sImg;
          }
          z3PadLeft = gateTex.padLeft;
          z3PadTop = gateTex.padTop;
          const img = ctx.add.image(g.x - 3 - z3PadLeft, g.y - 4 - z3PadTop, gateTex.key);
          img.setOrigin?.(0, 0);
          img.setDisplaySize?.(gateTex.logicalWidth, gateTex.logicalHeight);
          img.setDepth?.(10);
          img.setScrollFactor?.(1);
          z3Image = img;
        }
      }

      ctx.gatesMap.set(g.id, {
        rect: gateRect,
        data: g,
        z25ShadowImage,
        z25PadLeft,
        z25PadTop,
        z3Image,
        z3PadLeft,
        z3PadTop
      });
    }
  }

  ctx.pressurePlatesList = [];
  if (ctx.levelData.pressurePlates && ctx.levelData.pressurePlates.length > 0) {
    for (const pl of ctx.levelData.pressurePlates) {
      if (typeof ctx.add.graphics === 'function') {
        const housingGfx = ctx.add.graphics();
        ctx.levelDecorGraphics?.push(housingGfx);
        housingGfx.setDepth?.(10.5);
        housingGfx.setScrollFactor?.(1);
        // 2.5D recessed brass/slate housing frame
        housingGfx.fillStyle?.(0x262a36, 0.22);
        housingGfx.fillRect?.(pl.x - 4, pl.y + pl.height - 1, pl.width + 10, 6);
        housingGfx.fillStyle?.(0x2f3a4d, 1);
        housingGfx.fillRect?.(pl.x - 4, pl.y + pl.height - 4, pl.width + 8, 6);
        housingGfx.fillStyle?.(0xd9a13b, 0.9);
        housingGfx.fillRect?.(pl.x - 4, pl.y + pl.height - 4, pl.width + 8, 1.5);
      }
      const baseRect = ctx.add.rectangle(
        pl.x + pl.width / 2,
        pl.y + pl.height - 2,
        pl.width + 6,
        5,
        0x2f3a4d
      );
      baseRect.setStrokeStyle?.(1, 0xd9a13b, 0.72);
      baseRect.setDepth?.(11);
      const padRect = ctx.add.rectangle(
        pl.x + pl.width / 2,
        pl.y + pl.height / 2 - 1,
        pl.width,
        pl.height,
        PRESSURE_PLATE_IDLE_COLOR
      );
      padRect.setStrokeStyle?.(1.5, 0x8ad8bc, 0.92);
      padRect.setDepth?.(11.5);
      ctx.pressurePlatesList.push({
        baseRect,
        padRect,
        data: pl,
        isPressed: false,
        startY: padRect.y
      });
    }
  }

  ctx.heroGroup = ctx.physics.add.group();
  const entanglement = ctx.levelData.entanglement;
  ctx.isEntangled = Boolean(entanglement);

  if (entanglement) {
    if (entanglement.portalMode === 'dual' || entanglement.betaDoor) {
      const betaDoorPos = entanglement.betaDoor || ctx.levelData.door;
      const isBetaInverted =
        entanglement.mode === 'inverted_gravity' || entanglement.mode === 'mirror_and_gravity';
      const betaPortalX = betaDoorPos.x - 48;
      const betaPortalY = isBetaInverted ? betaDoorPos.y + 32 : betaDoorPos.y - 96;
      ctx.betaPortalSprite = ctx.physics.add.sprite(betaPortalX, betaPortalY, PORTAL_TEXTURE_KEY);
      ctx.betaPortalSprite.setScale(0.56, 0.56);
      if (isBetaInverted) {
        ctx.betaPortalSprite.setFlipY(true);
      }
      ctx.betaPortalSprite.setTint(PLUM_BETA_HEX);
      ctx.betaPortalSprite.setDepth?.(13);
      const bpBody = ctx.betaPortalSprite.body as Phaser.Physics.Arcade.Body;
      bpBody.setImmovable(true);
      bpBody.setAllowGravity(false);
      bpBody.moves = false;
    }

    ctx.entanglementGraphics = ctx.add.graphics();
    ctx.entanglementGraphics.setDepth(20);
  }
}

export function setupLevelCollisions(ctx: GameSceneContext): void {
  const entanglement = ctx.levelData.entanglement;
  ctx.physics.add.collider(ctx.heroGroup, ctx.gatesGroup);
  if (
    entanglement &&
    (entanglement.allowHeroCollision === true ||
      entanglement.mode === 'inverted_gravity' ||
      entanglement.mode === 'mirror_and_gravity')
  ) {
    ctx.physics.add.collider(ctx.heroGroup, ctx.heroGroup);
  }

  ctx.physics.add.collider(
    ctx.heroGroup,
    ctx.platforms,
    (heroObj, platObj) => {
      const hero = heroObj as Hero;
      const plat = platObj as Phaser.GameObjects.Rectangle;

      if (plat.getData('ephemeral') === true) {
        ctx.vanishEphemeralPlatform(plat);
      }

      if (plat.getData('kind') === 'wall') {
        const hitWallLeft = Boolean(hero.body?.touching.right || hero.body?.blocked.right);
        const hitWallRight = Boolean(hero.body?.touching.left || hero.body?.blocked.left);
        if (hitWallLeft || hitWallRight) {
          const onLeftSide = hitWallLeft && (!hitWallRight || hero.x < plat.x);
          const bounceDir = onLeftSide ? -1 : 1;
          if (onLeftSide) {
            hero.bounceOffRightWall(true);
          } else {
            hero.bounceOffLeftWall(true);
          }
          const flashUntil = (ctx.time?.now ?? 0) + 90;
          plat.setData('wallFlashUntilMs', flashUntil);
          const wallMaq = ctx.maquettePlatforms?.find((entry) => entry.rect === plat);
          if (wallMaq) {
            wallMaq.wallFlashUntilMs = flashUntil;
          }
          const wakeDuration = ctx.acceleratorModifiers?.broglieWallWakeDurationMs ?? 0;
          if (wakeDuration > 0 && ctx.spawnBroglieWallWake) {
            ctx.spawnBroglieWallWake(
              hero.x - bounceDir * 14,
              hero.y + 34 * hero.upsideDown,
              wakeDuration
            );
          }
          gameEvents.emit('hero:wall_bounce', { x: hero.x, y: hero.y });
        }
      }

      const touchingTop =
        hero.upsideDown === 1
          ? hero.body?.touching.down || hero.body?.blocked.down
          : hero.body?.touching.up || hero.body?.blocked.up;

      const matterState = plat.getData('matterState') as MatterState | undefined;

      if (touchingTop && matterState === 'plasma') {
        hero.setVelocityY(getPlasmaBounceVelocity(hero.upsideDown));
        hero.isDiving = false;
        const bounceUntil = (ctx.time?.now ?? 0) + 110;
        plat.setData('plasmaBounceUntilMs', bounceUntil);
        const plasmaMaq = ctx.maquettePlatforms?.find((entry) => entry.rect === plat);
        if (plasmaMaq) {
          plasmaMaq.plasmaBounceUntilMs = bounceUntil;
        }
        gameEvents.emit('platform:plasma_bounce', { x: hero.x, y: hero.y });
      }

      if (touchingTop && matterState === 'cryo') {
        hero.onCryo = !hero.onPressurePlate;
      }

      if (touchingTop) {
        hero.onLiquidSurface = matterState === 'liquid';
      }

      if (touchingTop && (!hero.wasTouchingGround || hero.lastLandedPlatform !== plat)) {
        hero.lastLandedPlatform = plat;
        ctx.triggerSynthPlatformImpact(hero, plat, true);
      }

      const decayState = plat.getData('decayState') as DecayPlatformState | undefined;
      if (decayState && !decayState.triggered && touchingTop) {
        decayState.triggered = true;
      }

      if (plat.getData('cracked') === true) {
        const crackedMinVy = plat.getData('crackedMinVy') as number | undefined;
        const impactVy = Math.max(
          Math.abs(hero.body?.velocity.y ?? 0),
          Math.abs(hero.lastAirborneVy ?? 0)
        );
        if (
          shouldBreakCrackedPlatform(
            hero.fusionStack,
            Boolean(touchingTop),
            hero.isDiving,
            impactVy,
            crackedMinVy
          )
        ) {
          ctx.shatterCrackedPlatform(plat);
        }
      }
    },
    (heroObj, platObj) => {
      const hero = heroObj as Hero;
      const plat = platObj as Phaser.GameObjects.Rectangle;
      const matterState = plat.getData('matterState') as MatterState | undefined;

      if (plat.getData('superpositionId')) {
        const superBody = plat.body as Phaser.Physics.Arcade.StaticBody | null;
        if (superBody && (!superBody.enable || superBody.checkCollision?.none)) {
          return false;
        }
      }

      if (matterState === 'gas') {
        return false;
      }

      if (hero.tunnelCharges > 0 && hero.body) {
        const platDef = plat.getData('platformDef') as Platform | undefined;
        if (platDef) {
          const heroW = hero.body.width || PHYSICS.HERO_WIDTH;
          const heroH = hero.body.height || PHYSICS.HERO_HEIGHT;
          const vertRes = checkVerticalDiveTunnel(
            hero.x,
            hero.y,
            heroW,
            heroH,
            hero.body.velocity.y,
            hero.upsideDown,
            platDef
          );
          if (vertRes?.canTunnel) {
            hero.y = vertRes.exitY;
            syncBodyAfterTeleport(hero, 'y');
            hero.tunnelCharges--;
            gameEvents.emit('tunnel:use', { remaining: hero.tunnelCharges, x: hero.x, y: hero.y });
            ctx.showRetroToast(
              getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.tunnelingLeft(
                hero.tunnelCharges
              )
            );
            return false;
          }
        }
      }

      if (matterState === 'liquid') {
        const diveInput =
          (ctx.cursors?.down?.isDown ?? false) ||
          (ctx.wasd?.S?.isDown ?? false) ||
          Boolean(ctx.touchController.state.diveRequested);
        const vy = hero.body ? hero.body.velocity.y : 0;
        // Walking/jumping into the pool from the side (feet already below the surface) also plunges.
        const platTop = plat.y - plat.height / 2;
        const platBottom = plat.y + plat.height / 2;
        const heroHalfH = PHYSICS.HERO_HITBOX_HALF_H;
        if (hero.dolphinLeap) return false;
        const enteredFromSide =
          vy * hero.upsideDown > -100 &&
          (hero.upsideDown === 1
            ? hero.y + heroHalfH > platTop + 10
            : hero.y - heroHalfH < platBottom - 10);
        if (
          hero.inLiquid ||
          enteredFromSide ||
          shouldPlungeIntoLiquid(vy, hero.upsideDown, hero.isDiving, diveInput)
        ) {
          if (!hero.inLiquid) {
            hero.inLiquid = true;
            hero.onLiquidSurface = false;
            if (diveInput && vy * hero.upsideDown < 320) {
              hero.setVelocityY(320 * hero.upsideDown);
            } else if (hero.upsideDown === 1 && vy > 280) {
              hero.setVelocityY(280);
            } else if (hero.upsideDown === -1 && vy < -280) {
              hero.setVelocityY(-280);
            }
            hero.isDiving = false;
            gameEvents.emit('platform:liquid_plunge', { x: hero.x, y: hero.y });
          }
          return false;
        }
      }

      if (plat.getData('cracked') === true && hero.body) {
        const crackedMinVy = plat.getData('crackedMinVy') as number | undefined;
        const vy = hero.body.velocity.y;
        const movingTowardTop = hero.upsideDown === 1 ? vy > 0 : vy < 0;
        const impactVy = Math.max(Math.abs(vy), Math.abs(hero.lastAirborneVy ?? 0));
        const platHalfW = (plat.width || 0) / 2;
        const platLeft = plat.x - platHalfW;
        const platRight = plat.x + platHalfW;
        const heroHalfW = (hero.body.width || PHYSICS.HERO_WIDTH) / 2;
        const horizOverlap =
          hero.x + heroHalfW > platLeft + 4 && hero.x - heroHalfW < platRight - 4;
        const approachingFromTop = hero.upsideDown === 1 ? hero.y < plat.y : hero.y > plat.y;
        if (
          movingTowardTop &&
          horizOverlap &&
          approachingFromTop &&
          shouldBreakCrackedPlatform(hero.fusionStack, true, hero.isDiving, impactVy, crackedMinVy)
        ) {
          ctx.shatterCrackedPlatform(plat);
          return false;
        }
      }

      return true;
    }
  );

  ctx.physics.add.collider(ctx.heroGroup, ctx.movingPlatformsGroup, (heroObj, platObj) => {
    const hero = heroObj as Hero;
    const plat = platObj as Phaser.GameObjects.Rectangle;
    const touchingTop =
      hero.upsideDown === 1
        ? hero.body?.touching.down || hero.body?.blocked.down
        : hero.body?.touching.up || hero.body?.blocked.up;
    if (touchingTop && (!hero.wasTouchingGround || hero.lastLandedPlatform !== plat)) {
      hero.lastLandedPlatform = plat;
      ctx.triggerSynthPlatformImpact(hero, plat, false);
    }
    const decayState = plat.getData('decayState') as DecayPlatformState | undefined;
    if (decayState && !decayState.triggered && touchingTop) {
      decayState.triggered = true;
    }
  });

  ctx.physics.add.collider(ctx.heroGroup, ctx.sceneBounds, (heroObj, boundObj) => {
    const hero = heroObj as Hero;
    const bound = boundObj as Phaser.GameObjects.Rectangle;
    const type = bound.getData('boundary');
    if (type === 'left') {
      hero.bounceOffLeftWall();
      const wakeDuration = ctx.acceleratorModifiers?.broglieWallWakeDurationMs ?? 0;
      if (wakeDuration > 0 && ctx.spawnBroglieWallWake) {
        ctx.spawnBroglieWallWake(hero.x + 12, hero.y + 34 * hero.upsideDown, wakeDuration);
      }
    } else if (type === 'right') {
      hero.bounceOffRightWall();
      const wakeDuration = ctx.acceleratorModifiers?.broglieWallWakeDurationMs ?? 0;
      if (wakeDuration > 0 && ctx.spawnBroglieWallWake) {
        ctx.spawnBroglieWallWake(hero.x - 12, hero.y + 34 * hero.upsideDown, wakeDuration);
      }
    } else if (type === 'ceiling') {
      if (hero.upsideDown === -1) {
        if (hero.isFocused || ctx.heroes.length <= 1) {
          if (ctx.acceleratorMode) {
            ctx.killHero(hero);
          } else {
            gameEvents.emit('hero:death', {
              remaining: 0,
              entangledCollapse: ctx.isEntangled,
              x: hero.x,
              y: hero.y
            });
            ctx.quickRespawn({ x: hero.x, y: hero.y });
          }
        } else {
          ctx.killHero(hero);
        }
      } else {
        hero.bounceOffCeiling();
      }
    }
  });

  ctx.physics.add.overlap(ctx.heroGroup, ctx.spikes, (_heroObj, spikeObj) => {
    if (isGodMode()) return;
    const spikeRect = spikeObj as Phaser.GameObjects.Rectangle | undefined;
    const spikeBody = spikeRect?.body as Phaser.Physics.Arcade.StaticBody | null | undefined;
    if (spikeBody && (!spikeBody.enable || spikeBody.checkCollision?.none)) return;
    const hero = _heroObj as Hero;
    if (typeof hero.isPhaseDashInvulnerable === 'function' && hero.isPhaseDashInvulnerable()) {
      return;
    }
    if ((ctx.acceleratorShieldCharges ?? 0) > 0) {
      ctx.acceleratorShieldCharges -= 1;
      hero.grantTemporaryInvulnerability?.(550);
      gameEvents.emit('accelerator:shield_block', {
        remainingCharges: ctx.acceleratorShieldCharges
      });
      ctx.showRetroToast('QUANTUM SHIELD!');
      return;
    }
    ctx.killHero(hero);
  });

  ctx.physics.add.overlap(ctx.heroGroup, ctx.particles, (_heroObj, _partObj) => {
    ctx.collectParticle(_heroObj as Hero, _partObj as Phaser.Physics.Arcade.Sprite);
  });

  if (ctx.isEntangled) {
    ctx.physics.add.overlap(ctx.heroGroup, ctx.portalSprite, (_portal, heroObj) => {
      ctx.handleEntangledPortalArrival(heroObj as Hero, ctx.portalSprite, false);
    });
    if (ctx.betaPortalSprite) {
      const betaPortal = ctx.betaPortalSprite;
      ctx.physics.add.overlap(ctx.heroGroup, betaPortal, (_portal, heroObj) => {
        ctx.handleEntangledPortalArrival(heroObj as Hero, betaPortal, true);
      });
    }
  } else {
    ctx.physics.add.overlap(ctx.heroGroup, ctx.portalSprite, () => {
      ctx.completeLevel();
    });
  }
}
