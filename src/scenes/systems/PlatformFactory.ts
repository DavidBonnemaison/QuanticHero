import Phaser from 'phaser';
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
import type { MatterState, Platform } from '../../types';
import type Hero from '../Hero';
import { PARTICLE_TEXTURE_KEYS, PORTAL_TEXTURE_KEY } from '../ProceduralTextures';
import { syncBodyAfterTeleport } from './QuantumSystems';
import type { GameSceneContext } from './types';

export const PRESSURE_PLATE_IDLE_COLOR = 0xfbbf24;
export const PRESSURE_PLATE_ACTIVE_COLOR = 0x10b981;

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
  const antiHueColor = Phaser.Display.Color.HexStringToColor(ctx.levelData.antiHue).color;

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

  for (let platIdx = 0; platIdx < ctx.levelData.platforms.length; platIdx++) {
    const p = ctx.levelData.platforms[platIdx];
    const width = p.width ?? 200;
    const height = p.height ?? 20;
    const matterState = normalizeMatterState(p.matterState);

    const isWall = p.kind === 'wall';
    const isEphemeral = Boolean(p.ephemeral || p.color?.toLowerCase() === '#f1c40f');
    let fillColor = antiHueColor;
    let fillAlpha = 1;
    if (isWall) {
      fillColor = 0x00e5ff;
    } else if (isEphemeral) {
      fillColor = 0xf1c40f;
    } else if (p.phase === 'cyan') {
      fillColor = 0x00e5ff;
    } else if (p.phase === 'magenta') {
      fillColor = 0xff00e5;
    } else if (matterState === 'liquid') {
      fillColor = 0x0ea5e9;
      fillAlpha = 0.68;
    } else if (matterState === 'gas') {
      fillColor = 0xa855f7;
      fillAlpha = 0.35;
    } else if (matterState === 'cryo') {
      fillColor = 0xbae6fd;
    } else if (matterState === 'plasma') {
      fillColor = 0xf43f5e;
    }

    const rect = ctx.add.rectangle(
      p.x + width / 2,
      p.y + height / 2,
      width,
      height,
      fillColor,
      fillAlpha
    );
    rect.setData('matterState', matterState);
    rect.setData('platformDef', p);
    if (isEphemeral) {
      rect.setData('ephemeral', true);
      rect.setStrokeStyle(2, 0xfef08a, 0.95);
      ctx.ephemeralPlatforms.push(rect);
    }

    if (isWall) {
      rect.setStrokeStyle(2, 0xffffff);
      rect.setData('kind', 'wall');
    } else if (matterState === 'liquid') {
      rect.setStrokeStyle(2, 0x38bdf8, 0.9);
      let waveGfx: Phaser.GameObjects.Graphics | undefined;
      if (typeof ctx.add.graphics === 'function') {
        waveGfx = ctx.add.graphics();
        waveGfx.setDepth?.(14);
        const topY = p.y + 3;
        const step = 12;
        waveGfx.lineStyle(2, 0xe0f2fe, 0.92);
        waveGfx.beginPath();
        for (let wx = 0; wx <= width; wx += step) {
          const px = p.x + Math.min(wx, width);
          const py = topY + Math.sin((wx / step) * Math.PI) * 2.5;
          if (wx === 0) {
            waveGfx.moveTo(px, py);
          } else {
            waveGfx.lineTo(px, py);
          }
        }
        waveGfx.strokePath();
        // Subtle surface reflections for immediate liquid readability
        waveGfx.lineStyle(1.5, 0xbae6fd, 0.55);
        for (let sx = 12; sx < width - 16; sx += 34) {
          waveGfx.lineBetween(p.x + sx, p.y + 11, p.x + Math.min(sx + 16, width - 8), p.y + 11);
        }
      }
      ctx.liquidPlatforms.push({ rect, startY: p.y + height / 2, waveGfx });
    } else if (matterState === 'gas') {
      rect.setStrokeStyle(1.5, 0xc084fc, 0.75);
      ctx.gasPlatforms.push(rect);
    } else if (matterState === 'cryo') {
      rect.setStrokeStyle(2, 0xe0f2fe, 0.95);
    } else if (matterState === 'plasma') {
      rect.setStrokeStyle(2, 0xfbbf24, 0.95);
    }

    if (p.phase) {
      rect.setData('phase', p.phase);
      ctx.phasePlatforms.push({ rect, phase: p.phase });
    }

    if (p.cracked) {
      rect.setData('cracked', true);
      if (p.crackedMinVy !== undefined) {
        rect.setData('crackedMinVy', p.crackedMinVy);
      }
      rect.setStrokeStyle(2, 0xfbbf24, 0.85);
      ctx.crackedPlatforms.push(rect);
    }

    if (p.decayMs && p.decayMs > 0) {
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
          phaseOffsetMs: 0
        });
      }
      ctx.platforms.add(rect);
    }
  }

  if (ctx.hasPhasePlatforms) {
    ctx.applyPhase(ctx.currentPhase);
  }
}

export function buildSpikesAndCollapse(ctx: GameSceneContext): void {
  ctx.spikes = ctx.physics.add.staticGroup();
  const spikeGfx = ctx.add.graphics();
  spikeGfx.setDepth(12);
  ctx.spikeGfx = spikeGfx;

  for (let spikeIdx = 0; spikeIdx < ctx.levelData.spikes.length; spikeIdx++) {
    const s = ctx.levelData.spikes[spikeIdx];
    const width = s.width ?? 200;
    const height = s.height ?? 20;
    const spikeRect = ctx.add.rectangle(
      s.x + width / 2,
      s.y + height / 2,
      width,
      height,
      0xff2244,
      0.15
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
        phaseOffsetMs: 0
      });
      ctx.spikes.add(spikeRect);
      continue;
    }

    ctx.spikes.add(spikeRect);

    const toothWidth = width <= 40 ? Math.max(10, Math.round(width / 2)) : 16;
    const count = Math.max(1, Math.floor(width / toothWidth));
    const actualToothW = width / count;

    if (s.phase) {
      spikeRect.setData('phase', s.phase);
      const pSpikeGfx = typeof ctx.add.graphics === 'function' ? ctx.add.graphics() : null;
      if (pSpikeGfx) {
        pSpikeGfx.setDepth(12);
        const phaseFill = s.phase === 'cyan' ? 0x00e5ff : 0xff00e5;
        const phaseStroke = s.phase === 'cyan' ? 0xe0f2fe : 0xfce7f3;
        pSpikeGfx.fillStyle(phaseFill, 0.95);
        pSpikeGfx.lineStyle(1.5, phaseStroke, 0.95);
        for (let i = 0; i < count; i++) {
          const x0 = s.x + i * actualToothW;
          const xMid = x0 + actualToothW / 2;
          const x1 = x0 + actualToothW;
          const yBase = s.y + height;
          const yTip = s.y;
          pSpikeGfx.fillTriangle(x0, yBase, xMid, yTip, x1, yBase);
          pSpikeGfx.strokeTriangle(x0, yBase, xMid, yTip, x1, yBase);
        }
      }
      if (!ctx.phaseSpikes) {
        ctx.phaseSpikes = [];
      }
      ctx.phaseSpikes.push({ rect: spikeRect, gfx: pSpikeGfx, phase: s.phase });
      continue;
    }

    spikeGfx.fillStyle(0xff2a55, 0.95);
    spikeGfx.lineStyle(1.5, 0xffaa00, 0.95);
    for (let i = 0; i < count; i++) {
      const x0 = s.x + i * actualToothW;
      const xMid = x0 + actualToothW / 2;
      const x1 = x0 + actualToothW;
      const yBase = s.y + height;
      const yTip = s.y;
      spikeGfx.fillTriangle(x0, yBase, xMid, yTip, x1, yBase);
      spikeGfx.strokeTriangle(x0, yBase, xMid, yTip, x1, yBase);
    }
  }

  if (ctx.levelData.collapse) {
    ctx.collapseConfig = ctx.levelData.collapse;
    ctx.collapseTopSpikes = ctx.add.rectangle(
      ctx.levelData.width / 2,
      PHYSICS.COLLAPSE_TOP_START_Y / 2,
      ctx.levelData.width + 40,
      PHYSICS.COLLAPSE_TOP_START_Y,
      0xef4444,
      0.55
    );
    ctx.collapseTopSpikes.setStrokeStyle(3, 0xffaa00);
    ctx.collapseTopSpikes.setDepth(15);
    ctx.physics.add.existing(ctx.collapseTopSpikes, true);
    ctx.spikes.add(ctx.collapseTopSpikes);

    ctx.collapseBottomSpikes = ctx.add.rectangle(
      ctx.levelData.width / 2,
      ctx.levelData.height - PHYSICS.COLLAPSE_BOTTOM_MARGIN_Y + 80,
      ctx.levelData.width + 40,
      160,
      0xef4444,
      0.55
    );
    ctx.collapseBottomSpikes.setStrokeStyle(3, 0xffaa00);
    ctx.collapseBottomSpikes.setDepth(15);
    ctx.physics.add.existing(ctx.collapseBottomSpikes, true);
    ctx.spikes.add(ctx.collapseBottomSpikes);
  }
}

export function buildParticles(ctx: GameSceneContext): void {
  ctx.particles = ctx.physics.add.group({
    allowGravity: false,
    immovable: true
  });

  for (const part of ctx.levelData.particles) {
    const textureKey = PARTICLE_TEXTURE_KEYS[part.type] || PARTICLE_TEXTURE_KEYS.duplicate;
    const sprite = ctx.physics.add.sprite(part.x, part.y, textureKey);
    // 64x64 procedural glyph scaled to ~24px visual with ~20x20 hitbox parity
    sprite.setScale(0.38, 0.38);
    sprite.setData('type', part.type);
    sprite.setData('startX', part.x);
    sprite.setData('startY', part.y);
    if (part.restoresEphemeral) {
      sprite.setData('restoresEphemeral', true);
    }
    ctx.particles.add(sprite);
    const pBody = sprite.body as Phaser.Physics.Arcade.Body;
    pBody.setImmovable(true);
    pBody.setAllowGravity(false);
    pBody.setSize?.(52, 52);

    ctx.tweens.add({
      targets: sprite,
      y: part.y - 6,
      yoyo: true,
      duration: 800,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }
}

export function buildPortalsGatesAndPlates(ctx: GameSceneContext): void {
  const portalX = ctx.levelData.door.x - 48;
  const portalY = ctx.levelData.door.y - 96;
  const antiHueColor = Phaser.Display.Color.HexStringToColor(ctx.levelData.antiHue).color;
  ctx.portalSprite = ctx.physics.add.sprite(portalX, portalY, PORTAL_TEXTURE_KEY);
  // 128x128 procedural singularity scaled to ~72x72 matching legacy portal hitbox
  ctx.portalSprite.setScale(0.56, 0.56);
  ctx.portalSprite.setTint?.(antiHueColor);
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
      const gateRect = ctx.add.rectangle(
        g.x + g.width / 2,
        g.y + g.height / 2,
        g.width,
        g.height,
        0xef4444
      );
      gateRect.setStrokeStyle(2, 0xff7777);
      ctx.physics.add.existing(gateRect, true);
      ctx.gatesGroup.add(gateRect);
      ctx.gatesMap.set(g.id, { rect: gateRect, data: g });
    }
  }

  ctx.pressurePlatesList = [];
  if (ctx.levelData.pressurePlates && ctx.levelData.pressurePlates.length > 0) {
    for (const pl of ctx.levelData.pressurePlates) {
      const baseRect = ctx.add.rectangle(
        pl.x + pl.width / 2,
        pl.y + pl.height - 2,
        pl.width + 6,
        5,
        0x0f172a
      );
      const padRect = ctx.add.rectangle(
        pl.x + pl.width / 2,
        pl.y + pl.height / 2,
        pl.width,
        pl.height,
        PRESSURE_PLATE_IDLE_COLOR
      );
      padRect.setStrokeStyle(1.5, 0xfef08a);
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
      ctx.betaPortalSprite.setTint(0xec4899);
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
            gameEvents.emit('tunnel:use', { remaining: hero.tunnelCharges });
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
            gameEvents.emit('hero:death', { remaining: 0, entangledCollapse: ctx.isEntangled });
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
