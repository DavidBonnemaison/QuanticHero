import Phaser from 'phaser';
import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { getStrings } from '../../i18n/strings';
import { PHYSICS } from '../../physics/constants';
import {
  type LiquidSurfaceState,
  createLiquidSurface,
  sampleLiquidSurfaceHeight,
  splashLiquidSurface,
  stepLiquidSurface
} from '../../physics/liquidSurface';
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
  BUMPER_FACE,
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

interface WormholeArc {
  inX: number;
  inY: number;
  outX: number;
  outY: number;
  untilMs: number;
}

/**
 * Handles matter states (spring-driven liquid buoyancy, gas diffuser updraft + wake),
 * wormhole teleportation with paired radial ticks & arc, and de Broglie crystal scaffolding.
 */
export class MatterAndFieldController {
  private liquidSurfaces = new WeakMap<Phaser.GameObjects.Rectangle, LiquidSurfaceState>();
  private prevHeroInLiquid = new WeakMap<object, boolean>();
  private wormholeArcs: WormholeArc[] = [];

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
    let writeIdx = 0;
    const mg = ctx.matterGraphics;
    const canDraw = Boolean(mg && typeof mg.fillRect === 'function');
    for (let i = 0; i < ctx.broglieCrystals.length; i++) {
      const item = ctx.broglieCrystals[i];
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
        ctx.broglieCrystals[writeIdx++] = item;
      }
    }
    ctx.broglieCrystals.length = writeIdx;
  }

  public updateMatterStates(time: number, delta: number): void {
    const ctx = this.ctx;
    const dt = delta / 1000;

    const isReduced = isReducedMotionActive(useGameStore.getState?.()?.reducedEffects);

    const mg = ctx.matterGraphics;
    if (mg && typeof mg.clear === 'function') {
      mg.clear();
      if (typeof mg.fillRect === 'function' && ctx.gasPlatforms.length > 0) {
        const indigo = hexToNumber(INDIGO_LAB_HEX);
        const scrollOffset = isReduced ? 0 : (time * 0.04) % 26;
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

          // Base recessed diffuser grille & updraft vents
          const slateDark = hexToNumber(SLATE_DARK_HEX);
          mg.fillStyle(slateDark, 0.85);
          mg.fillRect(gx, gy + gh - 7, gw, 7);
          const slatCount = Math.max(3, Math.floor(gw / 14));
          const slatW = gw / slatCount;
          mg.fillStyle(indigo, 0.55);
          for (let sl = 0; sl < slatCount; sl++) {
            mg.fillRect(gx + sl * slatW + 2, gy + gh - 5, Math.max(2, slatW - 4), 3);
          }

          // Rising updraft chevrons
          const centerX = gx + gw / 2;
          const chevHalfW = Math.min(18, Math.max(8, gw * 0.25));
          mg.lineStyle(1.5, indigo, 0.55);
          for (let y = gy + gh - 8 - scrollOffset; y >= gy + 8; y -= 26) {
            if (y <= gy + gh - 10) {
              mg.lineBetween?.(centerX - chevHalfW, y + 6, centerX, y);
              mg.lineBetween?.(centerX, y, centerX + chevHalfW, y + 6);
            }
          }

          // Staggered vertical mist streaks bending subtly around heroes inside the column
          if (!isReduced && gh > 24) {
            const heroInGas = ctx.heroes?.find(
              (h) => h?.active && isHeroOverlappingRect(h.x, h.y, gp, true)
            );
            mg.lineStyle(1.2, indigo, 0.32);
            const colOffsets = [0.22, 0.5, 0.78];
            const travelSpan = Math.max(12, gh - 26);
            for (let c = 0; c < colOffsets.length; c++) {
              const baseSx = gx + gw * colOffsets[c];
              const streakProgress = (((time * 0.00045 + c * 0.34) % 1) + 1) % 1;
              const streakLen = 14 + (c % 2) * 6;
              const botY = gy + gh - 9 - streakProgress * travelSpan;
              const topY = Math.max(gy + 4, botY - streakLen);
              let deflect = 0;
              if (heroInGas && Math.abs(botY - heroInGas.y) < 38) {
                const pushDir = baseSx >= heroInGas.x ? 1 : -1;
                deflect = pushDir * (1 - Math.abs(botY - heroInGas.y) / 38) * 10;
              }
              mg.lineBetween?.(baseSx + deflect * 0.35, botY, baseSx + deflect, topY);
            }

            mg.fillStyle(indigo, 0.48);
            for (let s = 0; s < 6; s++) {
              const speckProgress = (((time * 0.00052 + s * 0.17) % 1) + 1) % 1;
              const sx =
                gx + gw * (0.14 + ((s * 0.15) % 0.72)) + Math.sin(time * 0.003 + s * 1.9) * 3;
              const sy = gy + gh - 9 - speckProgress * Math.max(10, gh - 14);
              mg.fillCircle?.(sx, sy, 1.5);
            }
          }
        }
      }
    }

    for (let i = 0; i < ctx.liquidPlatforms.length; i++) {
      const lp = ctx.liquidPlatforms[i];
      if (lp.rect.active) {
        const lw = lp.rect.width || 120;
        const lh = lp.rect.height || 60;
        let surface = this.liquidSurfaces.get(lp.rect);
        if (!surface) {
          surface = createLiquidSurface(lw);
          this.liquidSurfaces.set(lp.rect, surface);
        }
        if (!isReduced) {
          // Gentle wake ripple when a hero swims through this basin
          for (const hero of ctx.heroes ?? []) {
            if (
              hero?.active &&
              hero.inLiquid &&
              isHeroOverlappingRect(hero.x, hero.y, lp.rect, true)
            ) {
              const localX = hero.x - (lp.rect.x - lw / 2);
              const vy = hero.body?.velocity?.y ?? 0;
              if (Math.abs(vy) > 40) {
                splashLiquidSurface(surface, localX, Math.max(-2.2, Math.min(2.2, vy * 0.008)));
              }
            }
          }
          stepLiquidSurface(surface, delta);
        }

        const bobOffset = isReduced ? 0 : Math.sin(time * 0.004 + i) * 1.2;
        lp.rect.y = lp.startY + bobOffset;
        if (lp.waveGfx?.active) {
          if (typeof lp.waveGfx.clear === 'function' && typeof lp.waveGfx.fillRect === 'function') {
            lp.waveGfx.y = 0;
            const lx = lp.rect.x - lw / 2;
            const ly = lp.rect.y - lh / 2;
            const wg = lp.waveGfx;
            wg.clear();
            wg.fillStyle?.(0x2b7a9b, 0.34);
            wg.fillRect(lx, ly, lw, lh);
            wg.lineStyle?.(1.5, 0x2b7a9b, 0.9);
            wg.strokeRect?.(lx, ly, lw, lh);

            // Subtle moving caustics shimmer along basin floor
            if (!isReduced && lh > 22) {
              wg.fillStyle?.(0xdcf6fa, 0.16);
              const caustStep = 26;
              const caustShift = (time * 0.018 + i * 9) % caustStep;
              for (let cx = caustShift; cx < lw - 10; cx += caustStep) {
                const cw = 9 + Math.sin(time * 0.004 + cx * 0.1) * 3;
                wg.fillRect(lx + cx, ly + lh - 7, Math.max(4, cw), 4);
              }
            }

            const wavePhase = isReduced ? 0 : time * 0.005 + i * 1.4;
            const stepX = Math.max(4, Math.min(8, lw / 14));
            if (
              typeof wg.beginPath === 'function' &&
              typeof wg.moveTo === 'function' &&
              typeof wg.lineTo === 'function' &&
              typeof wg.strokePath === 'function'
            ) {
              wg.lineStyle?.(1.9, 0x76cdd9, 0.94);
              wg.beginPath();
              for (let x = 0; x <= lw; x += stepX) {
                const wx = lx + Math.min(lw, x);
                const springH = isReduced ? 0 : sampleLiquidSurfaceHeight(surface, x);
                const wy = ly + Math.sin(wavePhase + x * 0.1) * 1.8 + springH;
                if (x === 0) wg.moveTo(wx, wy);
                else wg.lineTo(wx, wy);
              }
              wg.strokePath();

              wg.lineStyle?.(1.1, 0xdcf6fa, 0.78);
              wg.beginPath();
              for (let x = 0; x <= lw; x += stepX) {
                const wx = lx + Math.min(lw, x);
                const springH = isReduced ? 0 : sampleLiquidSurfaceHeight(surface, x);
                const wy = ly - 1.1 + Math.sin(wavePhase + x * 0.1) * 1.8 + springH;
                if (x === 0) wg.moveTo(wx, wy);
                else wg.lineTo(wx, wy);
              }
              wg.strokePath();
            }

            // Secondary interior ripple shimmer
            wg.lineStyle?.(1, 0x76cdd9, 0.42);
            const rippleShift = isReduced ? 0 : (time * 0.025 + i * 11) % 24;
            for (let rx = 8 + rippleShift; rx < lw - 14; rx += 24) {
              wg.lineBetween?.(lx + rx, ly + 11, lx + Math.min(rx + 14, lw - 6), ly + 11);
            }

            // 5 deterministic rising translucent bubbles
            if (!isReduced && lh > 18) {
              const bubbleCount = 5;
              const travelH = Math.max(8, lh - 12);
              for (let b = 0; b < bubbleCount; b++) {
                const progress = (((time * 0.00038 + b * 0.21 + i * 0.17) % 1) + 1) % 1;
                const bx =
                  lx + lw * (0.14 + ((b * 0.19) % 0.74)) + Math.sin(time * 0.004 + b * 2.1 + i) * 3;
                const by = ly + lh - 6 - progress * travelH;
                const br = 1.8 + (b % 3) * 0.6;
                wg.fillStyle?.(0xdcf6fa, 0.42);
                wg.fillCircle?.(bx, by, br);
                wg.lineStyle?.(1, 0x76cdd9, 0.72);
                wg.strokeCircle?.(bx, by, br);
              }
            }
          } else {
            lp.waveGfx.y = bobOffset;
          }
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

        const wasInLiquid = this.prevHeroInLiquid.get(hero) ?? false;
        if (overlappingLiquid && hero.inLiquid && !wasInLiquid) {
          const plungeSurface = this.liquidSurfaces.get(overlappingLiquid.rect);
          if (plungeSurface && !isReduced) {
            const lw = overlappingLiquid.rect.width || 120;
            const localX = hero.x - (overlappingLiquid.rect.x - lw / 2);
            const vy = Math.abs(hero.body.velocity.y);
            splashLiquidSurface(plungeSurface, localX, Math.min(10, Math.max(3.5, vy * 0.018)));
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
            hero.wetUntilMs = (ctx.time?.now ?? 0) + 2400;
            hero.setVelocityY(getLiquidEmergeVelocity(hero.upsideDown));
            hero.dolphinLeap = true;
            const emergeSurface = this.liquidSurfaces.get(overlappingLiquid.rect);
            if (
              emergeSurface &&
              !isReducedMotionActive(useGameStore.getState?.()?.reducedEffects)
            ) {
              const lw = overlappingLiquid.rect.width || 120;
              splashLiquidSurface(
                emergeSurface,
                hero.x - (overlappingLiquid.rect.x - lw / 2),
                -7.5
              );
            }
            gameEvents.emit('platform:liquid_emerge', { x: hero.x, y: hero.y });
          }
        } else if (!overlappingLiquid && hero.inLiquid) {
          hero.inLiquid = false;
          hero.wetUntilMs = (ctx.time?.now ?? 0) + 2400;
          if (hero.body.velocity.y * hero.upsideDown < 0) {
            hero.setVelocityY(getLiquidEmergeVelocity(hero.upsideDown));
            hero.dolphinLeap = true;
            gameEvents.emit('platform:liquid_emerge', { x: hero.x, y: hero.y });
          }
        }
        this.prevHeroInLiquid.set(hero, Boolean(hero.inLiquid));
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
    const reduced = isReducedMotionActive(useGameStore.getState?.()?.reducedEffects);

    // Prune expired traversal arcs in-place
    if (this.wormholeArcs.length > 0) {
      let writeIdx = 0;
      for (let i = 0; i < this.wormholeArcs.length; i++) {
        const arc = this.wormholeArcs[i];
        if (arc.untilMs > time) {
          this.wormholeArcs[writeIdx++] = arc;
        }
      }
      this.wormholeArcs.length = writeIdx;
    }

    if (ctx.wormholeGraphics) {
      const g = ctx.wormholeGraphics;
      g.clear();
      const slateDark = hexToNumber(SLATE_DARK_HEX);
      const pulse = reduced ? 0.78 : 0.72 + 0.16 * Math.sin(time * 0.005);
      const r = PHYSICS.WORMHOLE_RADIUS;
      const multiPair = wormholes.length > 1;

      // Transient 120ms distortion arcs linking inlet -> outlet
      if (!reduced && typeof g.lineBetween === 'function') {
        for (const arc of this.wormholeArcs) {
          const alpha = Math.max(0, Math.min(1, (arc.untilMs - time) / 120)) * 0.65;
          g.lineStyle(2.5, WALL_KICK_FACE, alpha);
          g.lineBetween(arc.inX, arc.inY, arc.outX, arc.outY);
          g.lineStyle(1.2, 0xffffff, alpha * 0.8);
          g.lineBetween(arc.inX, arc.inY, arc.outX, arc.outY);
        }
      }

      for (let wi = 0; wi < wormholes.length; wi++) {
        const wh = wormholes[wi];
        // Recessed entry (#52C4D6) with counter-rotating spiral arc
        g.fillStyle(SHADOW_TINT, 0.14);
        g.fillCircle(wh.inX, wh.inY, r + 2);
        g.fillStyle(WALL_KICK_FACE, 0.18);
        g.fillCircle(wh.inX, wh.inY, r);
        g.lineStyle(2.5, WALL_KICK_FACE, pulse);
        g.strokeCircle(wh.inX, wh.inY, r);
        g.lineStyle(1, 0xffffff, 0.55);
        g.strokeCircle(wh.inX, wh.inY, r * 0.62);
        if (!reduced && typeof g.arc === 'function') {
          const swirl = time * 0.0032 + wi;
          g.lineStyle(1.8, WALL_KICK_FACE, 0.72);
          g.beginPath();
          g.arc(wh.inX, wh.inY, r * 0.4, swirl, swirl + Math.PI * 1.15, false);
          g.strokePath();
        }

        // Extruded exit (#7E4E88) with drop shadow + #2F3A4D directional indicator
        g.fillStyle(SHADOW_TINT, 0.22);
        g.fillCircle(wh.outX + 3, wh.outY + 4, r);
        g.fillStyle(PLUM_BETA_HEX, 0.22);
        g.fillCircle(wh.outX, wh.outY, r);
        g.lineStyle(2.5, PLUM_BETA_HEX, 0.92);
        g.strokeCircle(wh.outX, wh.outY, r);

        // Paired radial index ticks when multiple wormhole pairs coexist
        if (multiPair) {
          const tickCount = Math.min(4, wi + 1);
          g.fillStyle(BUMPER_FACE, 0.95);
          for (let ti = 0; ti < tickCount; ti++) {
            const ang = -Math.PI / 2 + (ti - (tickCount - 1) / 2) * 0.36;
            g.fillCircle(wh.inX + Math.cos(ang) * (r + 5), wh.inY + Math.sin(ang) * (r + 5), 2);
            g.fillCircle(wh.outX + Math.cos(ang) * (r + 5), wh.outY + Math.sin(ang) * (r + 5), 2);
          }
        }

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
          this.wormholeArcs.push({
            inX: wh.inX,
            inY: wh.inY,
            outX: exit.x,
            outY: exit.y,
            untilMs: time + 120
          });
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
