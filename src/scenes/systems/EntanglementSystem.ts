import type Phaser from 'phaser';
import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { getStrings } from '../../i18n/strings';
import { PHYSICS } from '../../physics/constants';
import {
  findHookedTetherPylon,
  getScreenWrapAxes,
  isParticleSweptByTether,
  resolveTetherPylonConstraint
} from '../../physics/entanglementTether';
import { useGameStore } from '../../store';
import { gameEvents } from '../../tools/gameEvents';
import type { ParticleType } from '../../types';
import type Hero from '../Hero';
import { PLUM_BETA_HEX, SLATE_DARK_HEX, WALL_KICK_FACE, hexToNumber } from './MaquetteRenderer';
import type { GameSceneContext } from './types';

/**
 * Handles quantum entanglement gameplay: synchronized dual/single portal arrivals
 * (with Bell Sync detection), physical tether pulley & lasso particle sweep,
 * animated laser beam rendering, magnetic tether pylons, and boundary checks.
 */
export class EntanglementSystem {
  constructor(private readonly ctx: GameSceneContext) {}

  public handleEntangledPortalArrival(
    hero: Hero,
    portal: Phaser.Physics.Arcade.Sprite,
    isBetaPortal: boolean
  ): void {
    const ctx = this.ctx;
    if (hero.enteredPortal || ctx.isLevelCompleted) return;

    const entanglement = ctx.levelData.entanglement;
    const isDual = entanglement?.portalMode === 'dual' || Boolean(entanglement?.betaDoor);

    if (isDual) {
      if (hero.isBeta && !isBetaPortal) return;
      if (!hero.isBeta && isBetaPortal) return;
    }

    hero.enteredPortal = true;
    ctx.hookedTetherPylon = null;
    if (hero.body) {
      (hero.body as Phaser.Physics.Arcade.Body).enable = false;
      hero.setVelocity(0, 0);
    }
    hero.setPosition(portal.x + 48, portal.y + 96);
    hero.setAlpha(0.7);

    const nowMs = ctx.time?.now ?? Date.now();
    if (hero.isBeta) {
      ctx.betaEnteredPortal = true;
      ctx.betaArrivalTimeMs = nowMs;
    } else {
      ctx.alphaEnteredPortal = true;
      ctx.alphaArrivalTimeMs = nowMs;
    }

    gameEvents.emit('hero:portal_docked', { isBeta: hero.isBeta });

    if (ctx.alphaArrivalTimeMs !== null && ctx.betaArrivalTimeMs !== null) {
      const deltaMs = Math.abs(ctx.alphaArrivalTimeMs - ctx.betaArrivalTimeMs);
      if (deltaMs <= 50) {
        const levelNum = Number(ctx.levelData.id);
        gameEvents.emit('bell:violation', { level: levelNum, deltaMs });
        if (!Number.isNaN(levelNum) && levelNum > 0) {
          useGameStore.getState().unlockBellSync(levelNum);
        }
        if (!isReducedMotionActive() && ctx.add?.graphics && ctx.tweens?.add) {
          const ringGfx = ctx.add.graphics();
          ringGfx.setDepth(35);
          const state = { radius: 14, alpha: 0.92 };
          const drawSync = () => {
            ringGfx.clear();
            ringGfx.lineStyle(3, 0xd9a13b, state.alpha);
            ringGfx.strokeCircle(hero.x, hero.y, state.radius);
            ringGfx.lineStyle(1.5, 0xf6f3ec, state.alpha * 0.8);
            ringGfx.strokeCircle(hero.x, hero.y, Math.max(4, state.radius * 0.72));
          };
          drawSync();
          ctx.tweens.add({
            targets: state,
            radius: 140,
            alpha: 0,
            duration: 420,
            ease: 'Cubic.easeOut',
            onUpdate: drawSync,
            onComplete: () => ringGfx.destroy()
          });
        }
        ctx.showRetroToast(getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.bellSync);
      }
    }

    if (ctx.alphaEnteredPortal && ctx.betaEnteredPortal) {
      ctx.time.delayedCall(120, () => {
        ctx.completeLevel();
      });
    }
  }

  public updateEntanglementFrame(time: number): boolean {
    const ctx = this.ctx;
    if (!ctx.isEntangled) return false;

    const wrapAxes = getScreenWrapAxes(ctx.levelData.screenWrap);
    for (const h of ctx.heroes) {
      if (h.active && !h.enteredPortal) {
        const outY = !wrapAxes.vertical && (h.y > ctx.levelData.height + 60 || h.y < -60);
        const outX = !wrapAxes.horizontal && (h.x < -60 || h.x > ctx.levelData.width + 60);
        if (outY || outX) {
          ctx.killHero(h);
          return true;
        }
      }
    }
    this.updateEntanglementTether(time);
    this.drawEntanglementBeam(time);
    return false;
  }

  public updateEntanglementTether(_time: number): void {
    const ctx = this.ctx;
    if (!ctx.isEntangled) return;
    const alpha = ctx.heroes.find((h) => !h.isBeta && h.active);
    const beta = ctx.heroes.find((h) => h.isBeta && h.active);
    if (!alpha || !beta) return;

    const tetherEnabled = ctx.levelData.entanglement?.tetherPhysical !== false;

    if (alpha.enteredPortal || beta.enteredPortal) {
      ctx.hookedTetherPylon = null;
      return;
    }

    const pylons = ctx.levelData.tetherPylons;
    if (pylons && pylons.length > 0) {
      if (!ctx.hookedTetherPylon) {
        const found = findHookedTetherPylon(alpha, beta, pylons);
        if (found) {
          const maxLen =
            found.maxLength ??
            ctx.levelData.entanglement?.tetherMaxLength ??
            PHYSICS.TETHER_DEFAULT_MAX_LENGTH;
          const dAlpha = Math.hypot(alpha.x - found.x, alpha.y - found.y);
          if (dAlpha <= maxLen * 0.8) {
            ctx.hookedTetherPylon = found;
            gameEvents.emit('tether:pylon_hook', { x: found.x, y: found.y });
          }
        }
      }

      if (ctx.hookedTetherPylon) {
        const maxLen =
          ctx.hookedTetherPylon.maxLength ??
          ctx.levelData.entanglement?.tetherMaxLength ??
          PHYSICS.TETHER_DEFAULT_MAX_LENGTH;
        const dAlpha = Math.hypot(
          alpha.x - ctx.hookedTetherPylon.x,
          alpha.y - ctx.hookedTetherPylon.y
        );
        if (dAlpha > maxLen * 0.85) {
          // Release magnetic pylon hook cleanly instead of pinning Beta permanently on top of the pylon
          ctx.hookedTetherPylon = null;
        } else {
          const betaBody = beta.body as Phaser.Physics.Arcade.Body | null;
          const betaVel = betaBody?.velocity ?? { x: 0, y: 0 };
          const constraint = resolveTetherPylonConstraint(
            alpha,
            beta,
            betaVel,
            ctx.hookedTetherPylon,
            maxLen
          );
          if (constraint.constrained) {
            beta.x = constraint.betaPos.x;
            beta.y = constraint.betaPos.y;
            if (betaBody) {
              beta.setVelocity(constraint.betaVel.x, constraint.betaVel.y);
            }
          }
        }
      }
    }

    if (tetherEnabled && ctx.particles?.getChildren) {
      for (const child of ctx.particles.getChildren()) {
        const sprite = child as Phaser.Physics.Arcade.Sprite;
        if (!sprite.active) continue;
        const swept = ctx.hookedTetherPylon
          ? isParticleSweptByTether(sprite, alpha, ctx.hookedTetherPylon) ||
            isParticleSweptByTether(sprite, ctx.hookedTetherPylon, beta)
          : isParticleSweptByTether(sprite, alpha, beta);
        if (swept) {
          const sx = sprite.x;
          const sy = sprite.y;
          const pType = sprite.getData('type') as ParticleType;
          ctx.collectParticle(alpha, sprite);
          this.spawnTetherSweepSparks(sx, sy, alpha, beta);
          gameEvents.emit('tether:collect', { x: sx, y: sy, type: pType });
        }
      }
    }
  }

  public drawTetherPylons(): void {
    const ctx = this.ctx;
    if (!ctx.tetherPylonGraphics || !ctx.levelData.tetherPylons) return;
    const g = ctx.tetherPylonGraphics;
    g.clear();
    const slateDark = hexToNumber(SLATE_DARK_HEX);
    const rot = (ctx.time?.now ?? 0) * 0.0012;
    for (const pylon of ctx.levelData.tetherPylons) {
      // Ground shadow collar
      g.fillStyle(0x262a36, 0.22);
      g.fillCircle(pylon.x + 2, pylon.y + 3, pylon.radius + 3);
      // Machined slate housing + brass bezel
      g.fillStyle(slateDark, 0.96);
      g.fillCircle(pylon.x, pylon.y, pylon.radius);
      g.lineStyle(2, 0xd9a13b, 0.9);
      g.strokeCircle(pylon.x, pylon.y, pylon.radius);
      g.lineStyle(1.4, WALL_KICK_FACE, 0.85);
      g.strokeCircle(pylon.x, pylon.y, Math.max(4, pylon.radius - 4));
      // Rotating magnetic tick marks
      for (let i = 0; i < 4; i++) {
        const a = rot + (i * Math.PI) / 2;
        const r0 = pylon.radius + 1;
        const r1 = pylon.radius + 5;
        g.lineStyle(1.5, 0xd9a13b, 0.65);
        g.lineBetween(
          pylon.x + Math.cos(a) * r0,
          pylon.y + Math.sin(a) * r0,
          pylon.x + Math.cos(a) * r1,
          pylon.y + Math.sin(a) * r1
        );
      }
      g.fillStyle(PLUM_BETA_HEX, 0.92);
      g.fillCircle(pylon.x, pylon.y, Math.max(4, pylon.radius * 0.34));
    }
  }

  public drawEntanglementBeam(time: number): void {
    const ctx = this.ctx;
    if (!ctx.entanglementGraphics) return;
    ctx.entanglementGraphics.clear();

    const alpha = ctx.heroes.find((h) => !h.isBeta);
    const beta = ctx.heroes.find((h) => h.isBeta);
    if (!alpha || !beta || !alpha.active || !beta.active) return;

    const maxLen = Math.max(1, ctx.levelData.entanglement?.tetherMaxLength ?? 360);
    const totalLen = ctx.hookedTetherPylon
      ? Math.hypot(ctx.hookedTetherPylon.x - alpha.x, ctx.hookedTetherPylon.y - alpha.y) +
        Math.hypot(beta.x - ctx.hookedTetherPylon.x, beta.y - ctx.hookedTetherPylon.y)
      : Math.hypot(beta.x - alpha.x, beta.y - alpha.y);
    const tension = Math.max(0, Math.min(1, totalLen / maxLen));

    if (ctx.hookedTetherPylon) {
      this.drawBeamSegment(
        alpha.x,
        alpha.y,
        ctx.hookedTetherPylon.x,
        ctx.hookedTetherPylon.y,
        time,
        tension
      );
      this.drawBeamSegment(
        ctx.hookedTetherPylon.x,
        ctx.hookedTetherPylon.y,
        beta.x,
        beta.y,
        time,
        tension
      );
      ctx.entanglementGraphics.lineStyle(2, tension > 0.78 ? 0xc94b32 : WALL_KICK_FACE, 0.92);
      ctx.entanglementGraphics.strokeCircle(
        ctx.hookedTetherPylon.x,
        ctx.hookedTetherPylon.y,
        ctx.hookedTetherPylon.radius + 5
      );
    } else {
      this.drawBeamSegment(alpha.x, alpha.y, beta.x, beta.y, time, tension);
    }

    // Machined anchor sockets on Alpha & Beta
    const socketColor = tension > 0.8 ? 0xc94b32 : 0xd9a13b;
    ctx.entanglementGraphics.fillStyle(socketColor, 0.9);
    ctx.entanglementGraphics.fillCircle(alpha.x, alpha.y, 4);
    ctx.entanglementGraphics.fillCircle(beta.x, beta.y, 4);
    ctx.entanglementGraphics.lineStyle(1, 0xf6f3ec, 0.85);
    ctx.entanglementGraphics.strokeCircle(alpha.x, alpha.y, 6);
    ctx.entanglementGraphics.strokeCircle(beta.x, beta.y, 6);
  }

  private drawBeamSegment(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    time: number,
    tension = 0
  ): void {
    const g = this.ctx.entanglementGraphics;
    if (!g) return;
    const dx = bx - ax;
    const dy = by - ay;
    const dist = Math.hypot(dx, dy);
    if (dist < 5) return;

    const nx = -dy / dist;
    const ny = dx / dist;
    const highTension = tension > 0.65;
    const strainFactor = highTension ? (tension - 0.65) / 0.35 : 0;
    const cordColor = highTension ? (tension > 0.85 ? 0xc94b32 : 0xd9a13b) : WALL_KICK_FACE;

    const isReduced = isReducedMotionActive();
    if (isReduced) {
      const pulse = 0.65 + 0.2 * Math.sin(time * 0.005);
      g.lineStyle(2, cordColor, pulse);
      g.beginPath();
      g.moveTo(ax + nx * 1.2, ay + ny * 1.2);
      g.lineTo(bx + nx * 1.2, by + ny * 1.2);
      g.strokePath();

      g.lineStyle(2, PLUM_BETA_HEX, pulse * 0.9);
      g.beginPath();
      g.moveTo(ax - nx * 1.2, ay - ny * 1.2);
      g.lineTo(bx - nx * 1.2, by - ny * 1.2);
      g.strokePath();
      return;
    }

    const steps = Math.max(24, Math.min(80, Math.floor(dist / 12)));
    const waveSpeed = time * (0.008 + strainFactor * 0.022);
    const waveFreq = 0.032 + strainFactor * 0.018;
    const baseAmp = 5 + 2.5 * Math.sin(time * 0.004) + strainFactor * 5.5;

    g.lineStyle(2, PLUM_BETA_HEX, 0.78);
    g.beginPath();
    g.moveTo(ax, ay);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const env = Math.sin(t * Math.PI);
      const offset = Math.sin(t * dist * waveFreq - waveSpeed) * baseAmp * env;
      g.lineTo(ax + dx * t + nx * offset, ay + dy * t + ny * offset);
    }
    g.strokePath();

    g.lineStyle(highTension ? 2.4 : 2, cordColor, 0.9);
    g.beginPath();
    g.moveTo(ax, ay);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const env = Math.sin(t * Math.PI);
      const offset =
        Math.sin(t * dist * waveFreq - waveSpeed + Math.PI / 3) * (baseAmp * 0.85) * env;
      g.lineTo(ax + dx * t + nx * offset, ay + dy * t + ny * offset);
    }
    g.strokePath();

    // Subtle harmonic brass node beads along the tether
    for (let n = 1; n <= 3; n++) {
      const t = n / 4;
      const env = Math.sin(t * Math.PI);
      const offset =
        Math.sin(t * dist * waveFreq - waveSpeed + Math.PI / 3) * (baseAmp * 0.4) * env;
      g.fillStyle(highTension ? cordColor : 0xd9a13b, 0.88);
      g.fillCircle(ax + dx * t + nx * offset, ay + dy * t + ny * offset, 2.4);
    }
  }

  private spawnTetherSweepSparks(
    px: number,
    py: number,
    alpha: { x: number; y: number },
    beta: { x: number; y: number }
  ): void {
    const ctx = this.ctx;
    if (!ctx.add?.circle || !ctx.tweens?.add) return;
    const targets = [
      { x: alpha.x, y: alpha.y, color: WALL_KICK_FACE },
      { x: beta.x, y: beta.y, color: PLUM_BETA_HEX }
    ];
    for (const target of targets) {
      for (let i = 0; i < 4; i++) {
        const spark = ctx.add.circle(px, py, 2.5, target.color, 0.75);
        spark.setDepth(23);
        ctx.tweens.add({
          targets: spark,
          x: target.x,
          y: target.y,
          alpha: 0,
          scale: 0.3,
          duration: 180 + i * 35,
          ease: 'Quad.easeOut',
          onComplete: () => spark.destroy()
        });
      }
    }
  }
}
