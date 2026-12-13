import Phaser from 'phaser';
import { getStrings } from '../../i18n/strings';
import { PHYSICS } from '../../physics/constants';
import {
  buildBroglieScaffoldSegments,
  computeWormholeExit,
  getLiquidEmergeVelocity,
  isHeroInWormholeInlet,
  isHeroOverlappingRect,
  stepGasUpdraft,
  stepLiquidBuoyancy
} from '../../physics/matterStates';
import { useGameStore } from '../../store';
import { gameEvents } from '../../tools/gameEvents';
import {
  INDIGO_LAB_HEX,
  PLUM_BETA_HEX,
  SHADOW_TINT,
  SLATE_DARK_HEX,
  WALL_KICK_FACE,
  createExtrudedBlockTexture,
  hexToNumber
} from './MaquetteRenderer';
import { syncBodyAfterTeleport } from './QuantumSystems';
import type { BroglieCrystal, GameSceneContext } from './types';

/**
 * Handles matter states (liquid buoyancy, noble gas updraft),
 * wormhole teleportation, and de Broglie crystal scaffolding.
 */
export class MatterAndFieldController {
  constructor(private readonly ctx: GameSceneContext) {}

  private createCrystalImage(
    x: number,
    y: number,
    width: number,
    height: number
  ): { image: Phaser.GameObjects.Image | null; padLeft: number; padTop: number } {
    const ctx = this.ctx;
    if (typeof ctx.add?.image !== 'function') {
      return { image: null, padLeft: 0, padTop: 0 };
    }
    const tex = createExtrudedBlockTexture(ctx as unknown as Phaser.Scene, {
      width,
      height,
      frontHex: '#76CDD9',
      depthPx: 6,
      chamferSize: 2
    });
    if (!tex) {
      return { image: null, padLeft: 0, padTop: 0 };
    }
    const img = ctx.add.image(x - width / 2 - tex.padLeft, y - height / 2 - tex.padTop, tex.key);
    img.setOrigin?.(0, 0);
    img.setDisplaySize?.(tex.logicalWidth, tex.logicalHeight);
    img.setDepth?.(12);
    img.setAlpha?.(0.94);
    return { image: img, padLeft: tex.padLeft, padTop: tex.padTop };
  }

  public tryCrystallizeBroglieTrail(): boolean {
    const ctx = this.ctx;
    const hasCondenseInLevel = ctx.levelData?.particles?.some((p) => p.type === 'condense');
    if (ctx.heroes.length <= 1 && !ctx.hasCondenseAbility && !hasCondenseInLevel) {
      return false;
    }

    const focused = ctx.heroes.find((h) => h.isFocused && h.active) || ctx.heroes[0];
    if (!focused || !focused.body) return false;

    const touchingGround =
      focused.upsideDown === 1
        ? focused.body.touching.down || focused.body.blocked.down
        : focused.body.touching.up || focused.body.blocked.up;
    if (touchingGround) return false;

    const halfH = (focused.body?.height || PHYSICS.HERO_HEIGHT) / 2;
    const yOffset = (halfH + 10) * focused.upsideDown;
    const points =
      focused.trailPoints.length > 0 ? focused.trailPoints : [{ x: focused.x, y: focused.y }];
    const segments = buildBroglieScaffoldSegments(points, yOffset);
    const vx = focused.body?.velocity.x ?? 0;
    const forwardLead = vx > 20 ? 18 : vx < -20 ? -18 : 0;
    segments.push({
      x: focused.x + forwardLead,
      y: focused.y + yOffset,
      width: 112,
      height: 16
    });
    if (segments.length === 0) return false;

    if (focused.body && focused.body.velocity.y * focused.upsideDown > 120) {
      focused.setVelocityY(60 * focused.upsideDown);
    }

    const expiresAtMs = (ctx.time?.now ?? 0) + PHYSICS.BROGLIE_SCAFFOLD_DURATION_MS;
    for (const seg of segments) {
      const crystalRect = ctx.add.rectangle(seg.x, seg.y, seg.width, seg.height, 0x76cdd9, 0);
      crystalRect.setDepth(16);
      ctx.physics.add.existing(crystalRect, true);
      ctx.platforms.add(crystalRect);
      const { image, padLeft, padTop } = this.createCrystalImage(
        seg.x,
        seg.y,
        seg.width,
        seg.height
      );
      ctx.broglieCrystals.push({
        rect: crystalRect,
        expiresAtMs,
        width: seg.width,
        height: seg.height,
        image,
        padLeft,
        padTop
      });
    }

    gameEvents.emit('hero:broglie_crystallize', {
      count: segments.length,
      durationMs: PHYSICS.BROGLIE_SCAFFOLD_DURATION_MS
    });
    ctx.showRetroToast(
      getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.broglieCrystal
    );
    return true;
  }

  public spawnBroglieWallWake(x: number, y: number, durationMs = 2000): void {
    const ctx = this.ctx;
    if (!ctx.add?.rectangle || !ctx.physics?.add || !ctx.platforms) return;
    const clampedX = Phaser.Math.Clamp(x, 40, Math.max(40, ctx.levelData.width - 40));
    const clampedY = Phaser.Math.Clamp(y, 40, Math.max(40, ctx.levelData.height - 20));
    const crystalRect = ctx.add.rectangle(clampedX, clampedY, 72, 14, 0x76cdd9, 0);
    crystalRect.setDepth?.(16);
    ctx.physics.add.existing(crystalRect, true);
    ctx.platforms.add(crystalRect);
    const { image, padLeft, padTop } = this.createCrystalImage(clampedX, clampedY, 72, 14);
    ctx.broglieCrystals.push({
      rect: crystalRect,
      expiresAtMs: (ctx.time?.now ?? 0) + durationMs,
      width: 72,
      height: 14,
      image,
      padLeft,
      padTop
    });
    gameEvents.emit('hero:broglie_crystallize', {
      count: 1,
      durationMs
    });
  }

  public updateBroglieCrystals(time: number): void {
    const ctx = this.ctx;
    if (ctx.broglieCrystals.length === 0) return;
    const remaining: BroglieCrystal[] = [];
    const mg = ctx.matterGraphics;
    const canDraw = Boolean(mg && typeof mg.fillRect === 'function');
    for (const item of ctx.broglieCrystals) {
      if (time >= item.expiresAtMs) {
        item.image?.destroy?.();
        item.rect.destroy();
      } else {
        const timeLeft = item.expiresAtMs - time;
        const fadeRatio = timeLeft < 500 ? Math.max(0.15, timeLeft / 500) : 1;
        if (timeLeft < 500) {
          item.rect.setAlpha(fadeRatio * 0.85);
        }
        if (item.image?.active) {
          item.image.setAlpha?.(fadeRatio * 0.94);
        } else if (canDraw && mg) {
          const w = item.width ?? item.rect.width ?? 80;
          const h = item.height ?? item.rect.height ?? 16;
          const cx = item.rect.x - w / 2;
          const cy = item.rect.y - h / 2;
          const alpha = fadeRatio * 0.94;
          mg.fillStyle(0x76cdd9, alpha);
          mg.fillRect(cx, cy, w, h);
          mg.fillStyle(0xaee6ee, alpha);
          mg.fillRect(cx, cy, w, 2);
          mg.fillRect(cx, cy, 2, h);
          mg.fillStyle(0x4aa8b8, alpha);
          mg.fillRect(cx, cy + h - 2, w, 2);
        }
        remaining.push(item);
      }
    }
    ctx.broglieCrystals = remaining;
  }

  public updateMatterStates(time: number, delta: number): void {
    const ctx = this.ctx;
    const dt = delta / 1000;

    const mg = ctx.matterGraphics;
    if (mg && typeof mg.clear === 'function') {
      mg.clear();
      if (typeof mg.fillRect === 'function' && ctx.gasPlatforms.length > 0) {
        const indigo = hexToNumber(INDIGO_LAB_HEX);
        const scrollOffset = (time * 0.04) % 26;
        for (const gp of ctx.gasPlatforms) {
          if (!gp.active) continue;
          const gw = gp.width || 120;
          const gh = gp.height || 160;
          const gx = gp.x - gw / 2;
          const gy = gp.y - gh / 2;

          mg.fillStyle(indigo, 0.14);
          mg.fillRect(gx, gy, gw, gh);

          mg.lineStyle(1.5, indigo, 0.72);
          const dash = 8;
          const step = 14;
          for (let dy = 0; dy < gh; dy += step) {
            const yEnd = Math.min(gy + gh, gy + dy + dash);
            mg.lineBetween?.(gx, gy + dy, gx, yEnd);
            mg.lineBetween?.(gx + gw, gy + dy, gx + gw, yEnd);
          }
          for (let dx = 0; dx < gw; dx += step) {
            const xEnd = Math.min(gx + gw, gx + dx + dash);
            mg.lineBetween?.(gx + dx, gy, xEnd, gy);
            mg.lineBetween?.(gx + dx, gy + gh, xEnd, gy + gh);
          }

          // Rising updraft chevrons
          const centerX = gx + gw / 2;
          const chevHalfW = Math.min(18, Math.max(8, gw * 0.25));
          mg.lineStyle(1.5, indigo, 0.55);
          for (let y = gy + gh - scrollOffset; y >= gy + 8; y -= 26) {
            if (y <= gy + gh - 4) {
              mg.lineBetween?.(centerX - chevHalfW, y + 6, centerX, y);
              mg.lineBetween?.(centerX, y, centerX + chevHalfW, y + 6);
            }
          }
        }
      }
    }

    for (let i = 0; i < ctx.liquidPlatforms.length; i++) {
      const lp = ctx.liquidPlatforms[i];
      if (lp.rect.active) {
        const bobOffset = Math.sin(time * 0.004 + i) * 1.5;
        lp.rect.y = lp.startY + bobOffset;
        if (lp.waveGfx?.active) {
          lp.waveGfx.y = bobOffset;
        }
      }
    }

    for (const hero of ctx.heroes) {
      if (!hero.active || !hero.body) continue;

      if (ctx.liquidPlatforms.length > 0) {
        let overlappingLiquid: { rect: Phaser.GameObjects.Rectangle; startY: number } | null = null;
        for (const lp of ctx.liquidPlatforms) {
          if (isHeroOverlappingRect(hero.x, hero.y, lp.rect, true)) {
            overlappingLiquid = lp;
            break;
          }
        }

        if (overlappingLiquid && hero.inLiquid) {
          const dampedVy =
            hero.upsideDown === 1
              ? Math.min(hero.body.velocity.y, 280)
              : Math.max(hero.body.velocity.y, -280);
          let nextVy = stepLiquidBuoyancy(dampedVy, hero.upsideDown, dt);
          hero.isDiving = false;

          const topSurface = overlappingLiquid.rect.y - overlappingLiquid.rect.height / 2;
          const bottomSurface = overlappingLiquid.rect.y + overlappingLiquid.rect.height / 2;

          // Never fall through the bottom of a liquid basin
          if (hero.upsideDown === 1) {
            const maxDepthY = bottomSurface - 6;
            if (hero.y > maxDepthY) {
              hero.y = maxDepthY;
              if (nextVy > 0) {
                nextVy = -Math.max(140, Math.abs(nextVy));
              }
            }
          } else {
            const minDepthY = topSurface + 6;
            if (hero.y < minDepthY) {
              hero.y = minDepthY;
              if (nextVy < 0) {
                nextVy = Math.max(140, Math.abs(nextVy));
              }
            }
          }

          hero.setVelocityY(nextVy);

          const emerging =
            hero.upsideDown === 1
              ? nextVy < 0 && hero.y <= topSurface + 8
              : nextVy > 0 && hero.y >= bottomSurface - 8;
          if (emerging) {
            hero.inLiquid = false;
            hero.setVelocityY(getLiquidEmergeVelocity(hero.upsideDown));
            hero.dolphinLeap = true;
            gameEvents.emit('platform:liquid_emerge', { x: hero.x, y: hero.y });
          }
        } else if (!overlappingLiquid && hero.inLiquid) {
          hero.inLiquid = false;
          if (hero.body.velocity.y * hero.upsideDown < 0) {
            hero.setVelocityY(getLiquidEmergeVelocity(hero.upsideDown));
            hero.dolphinLeap = true;
            gameEvents.emit('platform:liquid_emerge', { x: hero.x, y: hero.y });
          }
        }
      }

      if (ctx.gasPlatforms.length > 0) {
        for (const gp of ctx.gasPlatforms) {
          if (gp.active && isHeroOverlappingRect(hero.x, hero.y, gp, true)) {
            hero.setVelocityY(stepGasUpdraft(hero.body.velocity.y, dt, hero.upsideDown));
            hero.isDiving = false;
            break;
          }
        }
      }
    }
  }

  public updateWormholes(time: number): void {
    const ctx = this.ctx;
    const wormholes = ctx.levelData?.wormholes;
    if (!wormholes || wormholes.length === 0) return;

    if (ctx.wormholeGraphics) {
      const g = ctx.wormholeGraphics;
      g.clear();
      const slateDark = hexToNumber(SLATE_DARK_HEX);
      const pulse = 0.72 + 0.16 * Math.sin(time * 0.005);
      const r = PHYSICS.WORMHOLE_RADIUS;
      for (const wh of wormholes) {
        // Recessed entry (#52C4D6)
        g.fillStyle(SHADOW_TINT, 0.14);
        g.fillCircle(wh.inX, wh.inY, r + 2);
        g.fillStyle(WALL_KICK_FACE, 0.18);
        g.fillCircle(wh.inX, wh.inY, r);
        g.lineStyle(2.5, WALL_KICK_FACE, pulse);
        g.strokeCircle(wh.inX, wh.inY, r);
        g.lineStyle(1, 0xffffff, 0.55);
        g.strokeCircle(wh.inX, wh.inY, r * 0.62);

        // Extruded exit (#7E4E88) with drop shadow + #2F3A4D directional indicator
        g.fillStyle(SHADOW_TINT, 0.22);
        g.fillCircle(wh.outX + 3, wh.outY + 4, r);
        g.fillStyle(PLUM_BETA_HEX, 0.22);
        g.fillCircle(wh.outX, wh.outY, r);
        g.lineStyle(2.5, PLUM_BETA_HEX, 0.92);
        g.strokeCircle(wh.outX, wh.outY, r);

        const outRad = (wh.outNormalAngleDeg * Math.PI) / 180;
        const tipX = wh.outX + Math.cos(outRad) * (r + 10);
        const tipY = wh.outY + Math.sin(outRad) * (r + 10);
        g.lineStyle(2.5, slateDark, 0.95);
        g.lineBetween(wh.outX, wh.outY, tipX, tipY);
        const headSize = 6;
        g.lineBetween(
          tipX,
          tipY,
          tipX - Math.cos(outRad - 0.55) * headSize,
          tipY - Math.sin(outRad - 0.55) * headSize
        );
        g.lineBetween(
          tipX,
          tipY,
          tipX - Math.cos(outRad + 0.55) * headSize,
          tipY - Math.sin(outRad + 0.55) * headSize
        );
      }
    }

    for (const hero of ctx.heroes) {
      if (!hero.active || !hero.body || time < hero.wormholeCooldownUntil) continue;
      for (const wh of wormholes) {
        if (isHeroInWormholeInlet(hero.x, hero.y, wh)) {
          const exit = computeWormholeExit(hero.body.velocity.x, hero.body.velocity.y, wh);
          hero.setPosition(exit.x, exit.y);
          syncBodyAfterTeleport(hero, 'both');
          hero.setVelocity(exit.vx, exit.vy);
          hero.isDiving = false;
          hero.wormholeCooldownUntil = time + PHYSICS.WORMHOLE_COOLDOWN_MS;
          gameEvents.emit('hero:wormhole', {
            wormholeId: wh.id,
            outX: exit.x,
            outY: exit.y,
            speed: exit.speed
          });
          break;
        }
      }
    }
  }
}
