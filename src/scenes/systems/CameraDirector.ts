import Phaser from 'phaser';
import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { getElementAtmospherePalette, getElementSpectroscopy } from '../../data/spectroscopy';
import { getStrings } from '../../i18n/strings';
import { computeLookAheadOffset } from '../../physics/stepHeroPhysics';
import { useGameStore } from '../../store';
import { gameEvents } from '../../tools/gameEvents';
import type { RoomCameraMode } from '../../types';
import type Hero from '../Hero';
import type { HudController } from './HudController';
import { HUD_BOTTOM_FRAME_HEIGHT, HUD_TOP_BAR_HEIGHT } from './HudController';
import {
  IVORY_CARD_HEX,
  PLUM_BETA_HEX,
  SHADOW_TINT,
  WALL_KICK_FACE,
  createStudioBackdropTexture,
  createViewportAoTexture,
  drawStudioBackdrop,
  drawViewportFrame
} from './MaquetteRenderer';
import type { GameSceneContext } from './types';

/**
 * Directs camera framing (hybrid portrait 'fit' / 'tower' / 'follow'), predictive Look-Ahead,
 * dynamic multi-hero / entangled zoom & reveal-at-X zoom-out, viewport resize handling,
 * focus switching, screen-shake, and camera flashes.
 */
export class CameraDirector {
  private towerCamY = 0;
  private towerLookAheadY = 0;
  private revealHoldUntilMs = 0;
  private lastPipIgnoreHudId: unknown = null;
  private lastPipStateKey = '';

  constructor(
    private readonly ctx: GameSceneContext,
    private readonly hudController: HudController
  ) {}

  public static readonly MIN_FIT_ZOOM = 0.56;
  public static readonly MAX_FIT_ZOOM = 1.25;
  public static readonly MAX_TOWER_ZOOM = 1.15;
  public static readonly TOP_HUD_HEIGHT = HUD_TOP_BAR_HEIGHT;

  private static readonly ENTER_PIP_ZOOM = 0.42;
  private static readonly EXIT_PIP_ZOOM = 0.48;
  private static readonly MIN_DUAL_READABLE_ZOOM = CameraDirector.ENTER_PIP_ZOOM;
  private static readonly BETA_PIP_WIDTH = 124;
  private static readonly BETA_PIP_HEIGHT = 96;
  private static readonly BETA_PIP_MARGIN_X = 10;
  private static readonly BETA_PIP_TOP_Y = HUD_TOP_BAR_HEIGHT + 8;
  private static readonly BETA_PIP_ZOOM = 0.42;

  public getRenderDpr(): number {
    const reg = (this.ctx as unknown as { registry?: { get?: (k: string) => unknown } }).registry;
    const raw = Number(reg?.get?.('renderDpr'));
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  }

  public resolveCameraMode(): RoomCameraMode {
    return this.ctx.levelData?.roomCameraMode ?? 'follow';
  }

  public computeFitZoom(viewW: number, viewH: number, levelW: number, levelH: number): number {
    const availW = Math.max(1, viewW - 8);
    const availH = Math.max(1, viewH - CameraDirector.TOP_HUD_HEIGHT - 8);
    const rawZoom = Math.min(availW / Math.max(1, levelW), availH / Math.max(1, levelH));
    return Phaser.Math.Clamp(rawZoom, CameraDirector.MIN_FIT_ZOOM, CameraDirector.MAX_FIT_ZOOM);
  }

  public computeTowerZoom(viewW: number, levelW: number): number {
    return Math.max(
      0.4,
      Math.min((viewW - 8) / Math.max(1, levelW), CameraDirector.MAX_TOWER_ZOOM)
    );
  }

  private clampTowerY(targetY: number, viewH: number, zoom: number, levelH: number): number {
    const visibleH = viewH / Math.max(0.1, zoom);
    const halfH = visibleH / 2;
    if (levelH <= visibleH) {
      return levelH / 2;
    }
    return Phaser.Math.Clamp(targetY, halfH, levelH - halfH);
  }

  private applyFitFraming(viewW: number, viewH: number): void {
    const ctx = this.ctx;
    const cam = ctx.cameras.main;
    const dpr = this.getRenderDpr();
    const logicalW = viewW / dpr;
    const logicalH = viewH / dpr;
    const levelW = ctx.levelData.width;
    const levelH = ctx.levelData.height;
    const fitZoom = this.computeFitZoom(logicalW, logicalH, levelW, levelH);

    this.destroyBetaPipCamera();
    cam.stopFollow?.();
    cam.removeBounds?.();
    cam.setZoom(fitZoom * dpr);
    const topOffsetWorld = CameraDirector.TOP_HUD_HEIGHT / (2 * fitZoom);
    cam.centerOn(levelW / 2, levelH / 2 - topOffsetWorld);
    ctx.syncHudTransform?.();
  }

  private applyTowerInitialFraming(hero: Hero, viewW: number, viewH: number): void {
    const ctx = this.ctx;
    const cam = ctx.cameras.main;
    const dpr = this.getRenderDpr();
    const logicalW = viewW / dpr;
    const logicalH = viewH / dpr;
    const levelW = ctx.levelData.width;
    const levelH = ctx.levelData.height;
    const towerZoom = this.computeTowerZoom(logicalW, levelW);

    this.destroyBetaPipCamera();
    cam.stopFollow?.();
    cam.removeBounds?.();
    cam.setZoom(towerZoom * dpr);
    this.towerLookAheadY = 0;
    this.towerCamY = this.clampTowerY(hero.y, logicalH, towerZoom, levelH);
    cam.centerOn(levelW / 2, this.towerCamY);
    ctx.syncHudTransform?.();
  }

  private updateTowerFraming(delta: number): void {
    const ctx = this.ctx;
    const cam = ctx.cameras.main;
    const dpr = this.getRenderDpr();
    const logicalW = cam.width / dpr;
    const logicalH = cam.height / dpr;
    const levelW = ctx.levelData.width;
    const levelH = ctx.levelData.height;
    const towerZoom = this.computeTowerZoom(logicalW, levelW);
    const targetZoom = towerZoom * dpr;

    if (Math.abs(cam.zoom - targetZoom) > 0.001) {
      cam.setZoom(targetZoom);
      ctx.syncHudTransform?.();
    }

    const hero = ctx.heroes.find((h) => h.isFocused && h.active) || ctx.heroes[0];
    if (!hero?.active) return;

    const vy = hero.body?.velocity?.y ?? 0;
    let targetLookAheadY = 0;
    if (hero.isDiving) {
      targetLookAheadY = 150;
    } else if (vy < -40) {
      targetLookAheadY = Math.max(-130, vy * 0.24);
    } else if (vy > 40) {
      targetLookAheadY = Math.min(130, vy * 0.24);
    }

    const dt = Math.max(0.001, delta / 1000);
    const lookLerp = 1 - Math.exp(-6 * dt);
    this.towerLookAheadY = Phaser.Math.Linear(this.towerLookAheadY, targetLookAheadY, lookLerp);

    const desiredY = this.clampTowerY(hero.y + this.towerLookAheadY, logicalH, towerZoom, levelH);
    const followLerp = 1 - Math.exp(-8 * dt);
    this.towerCamY = this.clampTowerY(
      Phaser.Math.Linear(this.towerCamY, desiredY, followLerp),
      logicalH,
      towerZoom,
      levelH
    );

    cam.centerOn(levelW / 2, this.towerCamY);
  }

  private leapZoomScale = 1.0;

  public getSingleHeroZoom(viewW: number): number {
    return Phaser.Math.Clamp(viewW / 540, 0.68, 1.0);
  }

  public destroyBetaPipCamera(): void {
    const ctx = this.ctx;
    if (ctx.betaPipCamera) {
      ctx.cameras?.remove?.(ctx.betaPipCamera);
      ctx.betaPipCamera = null;
    }
    if (ctx.betaPipFrameGraphics) {
      ctx.betaPipFrameGraphics.destroy();
      ctx.betaPipFrameGraphics = null;
    }
    if (ctx.betaPipLabel) {
      ctx.betaPipLabel.destroy();
      ctx.betaPipLabel = null;
    }
    this.betaPipEnteredAtMs = null;
    this.lastPipIgnoreHudId = null;
    this.lastPipStateKey = '';
  }

  private betaPipEnteredAtMs: number | null = null;

  private drawBetaPipChamferFrame(
    g: Phaser.GameObjects.Graphics,
    pipX: number,
    pipY: number,
    pipW: number,
    pipH: number,
    dirAngleRad?: number
  ): void {
    const c = 4;
    g.clear?.();
    // Soft 315° offset drop shadow
    g.fillStyle?.(SHADOW_TINT, 0.16);
    g.fillRect?.(pipX + 3, pipY + 4, pipW, pipH);

    // Single crisp 3 px chamfered #F6F3EC outer rim + #7E4E88 plum border
    if (
      typeof g.beginPath === 'function' &&
      typeof g.moveTo === 'function' &&
      typeof g.lineTo === 'function' &&
      typeof g.strokePath === 'function'
    ) {
      g.lineStyle?.(4, IVORY_CARD_HEX, 0.98);
      g.beginPath();
      g.moveTo(pipX + c, pipY);
      g.lineTo(pipX + pipW - c, pipY);
      g.lineTo(pipX + pipW, pipY + c);
      g.lineTo(pipX + pipW, pipY + pipH - c);
      g.lineTo(pipX + pipW - c, pipY + pipH);
      g.lineTo(pipX + c, pipY + pipH);
      g.lineTo(pipX, pipY + pipH - c);
      g.lineTo(pipX, pipY + c);
      g.closePath?.();
      g.strokePath();

      g.lineStyle?.(2.5, PLUM_BETA_HEX, 0.96);
      g.beginPath();
      g.moveTo(pipX + c, pipY);
      g.lineTo(pipX + pipW - c, pipY);
      g.lineTo(pipX + pipW, pipY + c);
      g.lineTo(pipX + pipW, pipY + pipH - c);
      g.lineTo(pipX + pipW - c, pipY + pipH);
      g.lineTo(pipX + c, pipY + pipH);
      g.lineTo(pipX, pipY + pipH - c);
      g.lineTo(pipX, pipY + c);
      g.closePath?.();
      g.strokePath();

      // Engraved micro-arrow on rim indicating direction of Beta relative to Alpha
      if (dirAngleRad !== undefined && Number.isFinite(dirAngleRad)) {
        const cx = pipX + pipW / 2;
        const cy = pipY + pipH / 2;
        const cos = Math.cos(dirAngleRad);
        const sin = Math.sin(dirAngleRad);
        const tx =
          Math.abs(cos) > 0.001 ? (pipW / 2 + 5) / Math.abs(cos) : Number.POSITIVE_INFINITY;
        const ty =
          Math.abs(sin) > 0.001 ? (pipH / 2 + 5) / Math.abs(sin) : Number.POSITIVE_INFINITY;
        const dist = Math.min(tx, ty);
        const tipX = cx + cos * (dist + 5);
        const tipY = cy + sin * (dist + 5);
        const backX = cx + cos * (dist - 1);
        const backY = cy + sin * (dist - 1);
        const perpX = -sin * 4;
        const perpY = cos * 4;
        g.fillStyle?.(PLUM_BETA_HEX, 0.94);
        if (typeof g.fillTriangle === 'function') {
          g.fillTriangle(tipX, tipY, backX + perpX, backY + perpY, backX - perpX, backY - perpY);
        } else {
          g.beginPath();
          g.moveTo(backX + perpX, backY + perpY);
          g.lineTo(tipX, tipY);
          g.lineTo(backX - perpX, backY - perpY);
          g.strokePath();
        }
      }
    } else {
      g.lineStyle?.(2.5, PLUM_BETA_HEX, 0.96);
      g.strokeRect?.(pipX, pipY, pipW, pipH);
    }
  }

  private ensureBetaPipCamera(beta: Hero, viewW: number): void {
    const ctx = this.ctx;
    const dpr = this.getRenderDpr();
    const pipW = Math.round(CameraDirector.BETA_PIP_WIDTH * dpr);
    const pipH = Math.round(CameraDirector.BETA_PIP_HEIGHT * dpr);
    const targetPipX = Math.max(
      Math.round(8 * dpr),
      viewW - pipW - Math.round(CameraDirector.BETA_PIP_MARGIN_X * dpr)
    );
    const pipY = Math.round(CameraDirector.BETA_PIP_TOP_Y * dpr);
    const nowMs = ctx.time?.now ?? 0;

    if (!ctx.betaPipCamera) {
      this.betaPipEnteredAtMs = nowMs;
      this.lastPipIgnoreHudId = null;
      this.lastPipStateKey = '';
    }
    const reduced = isReducedMotionActive(useGameStore.getState?.()?.reducedEffects);
    const enterElapsed =
      this.betaPipEnteredAtMs === null ? 999 : Math.max(0, nowMs - this.betaPipEnteredAtMs);
    const enterT = reduced ? 1 : Math.min(1, enterElapsed / 120);
    const easedEnter = 1 - (1 - enterT) ** 3;
    const pipX = Math.round(targetPipX + (1 - easedEnter) * 28 * dpr);

    const createdNow = !ctx.betaPipCamera && typeof ctx.cameras?.add === 'function';
    if (createdNow) {
      const pipCam = ctx.cameras.add(pipX, pipY, pipW, pipH);
      pipCam.setZoom?.(CameraDirector.BETA_PIP_ZOOM * dpr);
      const z = getElementSpectroscopy(ctx.levelData?.symbol || ctx.levelData?.id || 1).z;
      pipCam.setBackgroundColor?.(getElementAtmospherePalette(z).z0Hex);
      if (ctx.levelData) {
        pipCam.setBounds?.(0, 0, ctx.levelData.width, ctx.levelData.height);
      }
      ctx.betaPipCamera = pipCam;
    }

    const alphaHero = ctx.heroes?.find?.((h) => !h.isBeta && h.active) ?? ctx.heroes?.[0];
    const dirAngleRad =
      alphaHero && alphaHero !== beta
        ? Math.atan2(beta.y - alphaHero.y, beta.x - alphaHero.x)
        : undefined;
    const dirBucket =
      dirAngleRad !== undefined && Number.isFinite(dirAngleRad)
        ? Math.round(dirAngleRad * 20)
        : 'none';
    const stateKey = `${pipX}|${pipY}|${Math.round(easedEnter * 100)}|${dirBucket}`;
    const geometryDirty = stateKey !== this.lastPipStateKey;

    if (ctx.betaPipCamera) {
      const hidePip = Boolean(ctx.isPaused || ctx.isLevelCompleted);
      ctx.betaPipCamera.setVisible?.(!hidePip);
      if (createdNow || geometryDirty) {
        ctx.betaPipCamera.setViewport?.(pipX, pipY, pipW, pipH);
        ctx.betaPipCamera.setZoom?.(CameraDirector.BETA_PIP_ZOOM * dpr);
      }
      if (createdNow || this.lastPipIgnoreHudId !== ctx.hudContainer) {
        this.lastPipIgnoreHudId = ctx.hudContainer ?? true;
        if (ctx.hudContainer) {
          ctx.betaPipCamera.ignore?.(ctx.hudContainer);
        }
        if (ctx.viewportAoOverlay) {
          ctx.betaPipCamera.ignore?.(ctx.viewportAoOverlay);
        }
        if (ctx.viewportFrameGraphics) {
          ctx.betaPipCamera.ignore?.(ctx.viewportFrameGraphics);
        }
        for (const obj of ctx.bohrBackground?.getViewportLockedObjects?.() ?? []) {
          ctx.betaPipCamera.ignore?.(obj);
        }
        if (ctx.arenaBackdrop) {
          const bg = ctx.arenaBackdrop as { scrollFactorX?: number };
          if (bg.scrollFactorX === 0) {
            ctx.betaPipCamera.ignore?.(ctx.arenaBackdrop);
          }
        }
        if (ctx.levelCompleteOverlay) {
          ctx.betaPipCamera.ignore?.(ctx.levelCompleteOverlay);
        }
      }
      ctx.betaPipCamera.centerOn?.(beta.x, beta.y);
    }

    if (typeof ctx.add?.graphics === 'function') {
      const createdFrame = !ctx.betaPipFrameGraphics;
      if (createdFrame) {
        const fg = ctx.add.graphics();
        fg.setScrollFactor?.(0);
        fg.setDepth?.(105);
        ctx.betaPipFrameGraphics = fg;
        if (ctx.hudContainer) {
          ctx.hudContainer.add(fg);
        } else {
          ctx.betaPipCamera?.ignore?.(fg);
        }
      }
      const hidePip = Boolean(ctx.isPaused || ctx.isLevelCompleted);
      ctx.betaPipFrameGraphics.setVisible?.(!hidePip);
      if (createdFrame || geometryDirty) {
        ctx.betaPipFrameGraphics.setAlpha?.(easedEnter);
        this.drawBetaPipChamferFrame(ctx.betaPipFrameGraphics, pipX, pipY, pipW, pipH, dirAngleRad);
      }
    }
    this.lastPipStateKey = stateKey;

    if (!ctx.betaPipLabel && typeof ctx.add?.text === 'function') {
      const label = ctx.add.text(pipX + Math.round(6 * dpr), pipY + Math.round(4 * dpr), 'β', {
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: `${Math.round(18 * dpr)}px`,
        color: '#7E4E88',
        backgroundColor: '#F6F3EC',
        padding: { x: Math.round(4 * dpr), y: Math.round(1 * dpr) }
      });
      label.setScrollFactor?.(0);
      label.setDepth?.(106);
      ctx.betaPipLabel = label;
      if (ctx.hudContainer) {
        ctx.hudContainer.add(label);
      } else {
        ctx.betaPipCamera?.ignore?.(label);
      }
    } else if (ctx.betaPipLabel?.active) {
      const hidePip = Boolean(ctx.isPaused || ctx.isLevelCompleted);
      ctx.betaPipLabel.setVisible?.(!hidePip);
      ctx.betaPipLabel.setPosition?.(pipX + Math.round(6 * dpr), pipY + Math.round(4 * dpr));
      ctx.betaPipLabel.setAlpha?.(easedEnter);
    }
  }

  public setupInitialFraming(initialHero: Hero): void {
    const ctx = this.ctx;
    const mode = this.resolveCameraMode();

    if (mode === 'fit') {
      this.applyFitFraming(ctx.cameras.main.width, ctx.cameras.main.height);
      return;
    }

    if (mode === 'tower') {
      this.applyTowerInitialFraming(initialHero, ctx.cameras.main.width, ctx.cameras.main.height);
      return;
    }

    const dpr = this.getRenderDpr();
    const logicalW = ctx.cameras.main.width / dpr;
    const logicalH = ctx.cameras.main.height / dpr;
    const entanglement = ctx.levelData.entanglement;

    if (entanglement && ctx.betaHero) {
      if (entanglement.revealAtX !== undefined) {
        ctx.entanglementRevealed = false;
        this.destroyBetaPipCamera();
        ctx.cameras.main.setZoom(1 * dpr);
        ctx.cameras.main.followOffset?.set?.(0, 0);
        ctx.cameras.main.centerOn(initialHero.x, initialHero.y);
        ctx.cameras.main.startFollow(initialHero, true, 0.1, 0.1);
      } else {
        const dx = Math.abs(initialHero.x - ctx.betaHero.x);
        const dy = Math.abs(initialHero.y - ctx.betaHero.y);
        const initZoomX = logicalW / (dx + 240);
        const initZoomY = logicalH / (dy + 200);
        const rawZoom = Math.min(initZoomX, initZoomY);

        if (rawZoom >= CameraDirector.ENTER_PIP_ZOOM) {
          this.destroyBetaPipCamera();
          const cx = (initialHero.x + ctx.betaHero.x) / 2;
          const cy = (initialHero.y + ctx.betaHero.y) / 2;
          const initZoom = Phaser.Math.Clamp(rawZoom, CameraDirector.MIN_DUAL_READABLE_ZOOM, 1.0);
          ctx.cameras.main.setZoom(initZoom * dpr);
          ctx.cameras.main.centerOn(cx, cy);
        } else {
          const singleZoom = this.getSingleHeroZoom(logicalW);
          ctx.cameras.main.setZoom(singleZoom * dpr);
          ctx.cameras.main.centerOn(initialHero.x, initialHero.y);
          this.ensureBetaPipCamera(ctx.betaHero, ctx.cameras.main.width);
        }
      }
    } else {
      this.destroyBetaPipCamera();
      const runnerZoom = this.getSingleHeroZoom(logicalW);
      const isPortrait = logicalW < logicalH;
      const initialLookAheadX = isPortrait ? -110 : 0;
      ctx.cameras.main.setZoom(runnerZoom * dpr);
      ctx.cameras.main.followOffset?.set?.(initialLookAheadX, 0);
      ctx.cameras.main.centerOn(initialHero.x - initialLookAheadX, initialHero.y);
      ctx.cameras.main.startFollow(initialHero, true, 0.14, 0.12);
      ctx.syncHudTransform?.();
    }
  }

  public updateFraming(delta: number): void {
    const ctx = this.ctx;
    const mode = this.resolveCameraMode();

    if (mode === 'fit') {
      // Zero scrolling in 1-screen 'fit' mode
      return;
    }

    if (mode === 'tower') {
      this.updateTowerFraming(delta);
      return;
    }

    const dpr = this.getRenderDpr();
    const viewW = ctx.cameras.main.width;
    const viewH = ctx.cameras.main.height;
    const logicalW = viewW / dpr;
    const logicalH = viewH / dpr;

    if (ctx.isEntangled && ctx.heroes.length >= 2) {
      const alpha = ctx.heroes.find((h) => !h.isBeta);
      const beta = ctx.heroes.find((h) => h.isBeta);
      if (alpha && beta && alpha.active && beta.active) {
        const hasPendingReveal =
          ctx.levelData.entanglement?.revealAtX !== undefined && !ctx.entanglementRevealed;
        if (hasPendingReveal) {
          this.destroyBetaPipCamera();
          return;
        }

        const currentZoom = ctx.cameras.main.zoom;
        const currentMid = ctx.cameras.main.midPoint;

        const dtSec = Math.max(0.001, Math.min(0.1, delta / 1000));
        const zoomLerp = 1 - Math.exp(-5.0 * dtSec);
        const posLerp = 1 - Math.exp(-7.6 * dtSec);
        const fastZoomLerp = 1 - Math.exp(-17.0 * dtSec);
        const inRevealHold = (ctx.time?.now ?? 0) < this.revealHoldUntilMs;

        if (alpha.enteredPortal && !beta.enteredPortal) {
          this.destroyBetaPipCamera();
          const targetZoom = this.getSingleHeroZoom(logicalW) * dpr;
          ctx.cameras.main.setZoom(Phaser.Math.Linear(currentZoom, targetZoom, zoomLerp));
          ctx.syncHudTransform();
          ctx.cameras.main.centerOn(
            Phaser.Math.Linear(currentMid.x, beta.x, posLerp),
            Phaser.Math.Linear(currentMid.y, beta.y, posLerp)
          );
          return;
        }
        if (beta.enteredPortal && !alpha.enteredPortal) {
          this.destroyBetaPipCamera();
          const targetZoom = this.getSingleHeroZoom(logicalW) * dpr;
          ctx.cameras.main.setZoom(Phaser.Math.Linear(currentZoom, targetZoom, zoomLerp));
          ctx.syncHudTransform();
          ctx.cameras.main.centerOn(
            Phaser.Math.Linear(currentMid.x, alpha.x, posLerp),
            Phaser.Math.Linear(currentMid.y, alpha.y, posLerp)
          );
          return;
        }

        if (inRevealHold) {
          return;
        }

        const dx = Math.abs(alpha.x - beta.x);
        const dy = Math.abs(alpha.y - beta.y);
        const requiredZoomX = logicalW / (dx + 240);
        const requiredZoomY = logicalH / (dy + 200);
        const rawZoom = Math.min(requiredZoomX, requiredZoomY);

        const wasPipActive = Boolean(ctx.betaPipCamera);
        const shouldUsePip = wasPipActive
          ? rawZoom < CameraDirector.EXIT_PIP_ZOOM
          : rawZoom < CameraDirector.ENTER_PIP_ZOOM;

        if (!shouldUsePip) {
          this.destroyBetaPipCamera();
          const targetZoom =
            Phaser.Math.Clamp(rawZoom, CameraDirector.MIN_DUAL_READABLE_ZOOM, 1.0) * dpr;
          const targetX = (alpha.x + beta.x) / 2;
          const targetY = (alpha.y + beta.y) / 2;

          const newZoom = Phaser.Math.Linear(currentZoom, targetZoom, zoomLerp);
          ctx.cameras.main.setZoom(newZoom);
          ctx.syncHudTransform();

          const newCamX = Phaser.Math.Linear(currentMid.x, targetX, posLerp);
          const newCamY = Phaser.Math.Linear(currentMid.y, targetY, posLerp);
          ctx.cameras.main.centerOn(newCamX, newCamY);
        } else {
          const targetZoom = this.getSingleHeroZoom(logicalW) * dpr;
          this.ensureBetaPipCamera(beta, viewW);

          const newZoom = Phaser.Math.Linear(
            currentZoom,
            targetZoom,
            wasPipActive ? posLerp : fastZoomLerp
          );
          ctx.cameras.main.setZoom(newZoom);
          ctx.syncHudTransform();

          const followLerp = wasPipActive ? 1 - Math.exp(-18 * dtSec) : 1;
          const lerpedX = Phaser.Math.Linear(currentMid.x, alpha.x, followLerp);
          const lerpedY = Phaser.Math.Linear(currentMid.y, alpha.y, followLerp);

          const safeZoom = Math.max(0.1, newZoom);
          const maxOffsetX = viewW / safeZoom / 6;
          const maxOffsetY = viewH / safeZoom / 6;
          const newCamX = Phaser.Math.Clamp(lerpedX, alpha.x - maxOffsetX, alpha.x + maxOffsetX);
          const newCamY = Phaser.Math.Clamp(lerpedY, alpha.y - maxOffsetY, alpha.y + maxOffsetY);
          ctx.cameras.main.centerOn(newCamX, newCamY);
        }
      }
    } else {
      this.destroyBetaPipCamera();
      const lookHero = ctx.heroes.find((h) => h.isFocused) || ctx.heroes[0];
      const baseZoom = this.getSingleHeroZoom(logicalW);
      const isPortrait = logicalW < logicalH;
      const reduced = isReducedMotionActive(useGameStore.getState?.()?.reducedEffects);
      const dtSec = Math.max(0.001, Math.min(0.1, delta / 1000));

      // Elastic Leap-Zoom: slightly pull back during fast airborne leaps on portrait
      let targetLeapScale = 1.0;
      if (isPortrait && !reduced && lookHero?.active && lookHero.body) {
        const grounded =
          lookHero.upsideDown === 1
            ? lookHero.body.touching?.down || lookHero.body.blocked?.down
            : lookHero.body.touching?.up || lookHero.body.blocked?.up;
        const speed = Math.hypot(lookHero.body.velocity.x, lookHero.body.velocity.y);
        if (!grounded && speed > 260) {
          targetLeapScale = 0.88;
        }
      }
      const leapLerp = 1 - Math.exp((targetLeapScale < this.leapZoomScale ? -6.5 : -4.2) * dtSec);
      this.leapZoomScale = reduced
        ? 1.0
        : Phaser.Math.Linear(this.leapZoomScale, targetLeapScale, leapLerp);
      const effectiveZoom = baseZoom * this.leapZoomScale;
      const runnerZoom = effectiveZoom * dpr;
      if (Math.abs(ctx.cameras.main.zoom - runnerZoom) > 0.002) {
        ctx.cameras.main.setZoom(runnerZoom);
        ctx.syncHudTransform?.();
      }

      if (lookHero?.active && lookHero.body) {
        const baseOffset = computeLookAheadOffset(
          lookHero.body.velocity.x,
          lookHero.body.velocity.y
        );
        let targetX = baseOffset.x;
        if (isPortrait) {
          // Keep hero anchored around ~26% from left edge when moving right (maximizing forward sightline)
          const visibleHalfW = logicalW / Math.max(0.1, effectiveZoom * 2);
          const asymOffset = Math.min(180, Math.max(96, visibleHalfW * 0.48));
          const vx = lookHero.body.velocity.x;
          if (vx > 25) {
            targetX = -asymOffset;
          } else if (vx < -25) {
            targetX = asymOffset;
          } else {
            targetX = lookHero.flipX ? asymOffset * 0.85 : -asymOffset * 0.85;
          }
        }
        const lerpFactor = 1 - Math.exp(-8 * dtSec);
        ctx.cameras.main.followOffset.x = Phaser.Math.Linear(
          ctx.cameras.main.followOffset.x,
          targetX,
          lerpFactor
        );
        ctx.cameras.main.followOffset.y = Phaser.Math.Linear(
          ctx.cameras.main.followOffset.y,
          baseOffset.y,
          lerpFactor
        );
      }
    }
  }

  public checkEntanglementReveal(): void {
    const ctx = this.ctx;
    const revealAtX = ctx.levelData.entanglement?.revealAtX;
    if (!ctx.isEntangled || revealAtX === undefined || ctx.entanglementRevealed) return;

    const alphaHero = ctx.heroes.find((h) => !h.isBeta && h.active);
    if (alphaHero && alphaHero.x >= revealAtX) {
      ctx.entanglementRevealed = true;
      this.revealHoldUntilMs = (ctx.time?.now ?? 0) + 950;
      const dpr = this.getRenderDpr();
      const cam = ctx.cameras?.main as unknown as {
        zoomTo?: (zoom: number, duration?: number, ease?: string) => void;
        setZoom?: (zoom: number) => void;
        centerOn?: (x: number, y: number) => void;
        stopFollow?: () => void;
      };
      if (typeof cam?.zoomTo === 'function') {
        cam.zoomTo(0.45 * dpr, 900, 'Sine.easeInOut');
      } else {
        cam?.setZoom?.(0.45 * dpr);
      }
      if (ctx.betaHero) {
        cam?.stopFollow?.();
        cam?.centerOn?.((alphaHero.x + ctx.betaHero.x) / 2, (alphaHero.y + ctx.betaHero.y) / 2);
      }
      gameEvents.emit('entanglement:reveal', { revealAtX });
      ctx.showRetroToast(
        getStrings(useGameStore.getState().locale ?? 'en').hud.toasts.entanglementRevealed
      );
    }
  }

  public handleResize(gameSize?: { width: number; height: number }): void {
    const ctx = this.ctx;
    if (!ctx.cameras?.main) return;

    const camW = gameSize?.width ?? ctx.cameras.main.width;
    const camH = gameSize?.height ?? ctx.cameras.main.height;
    if (!camW || !camH || camW <= 0 || camH <= 0) return;

    if (typeof ctx.cameras.main.setViewport === 'function') {
      ctx.cameras.main.setViewport(0, 0, camW, camH);
    } else {
      ctx.cameras.main.width = camW;
      ctx.cameras.main.height = camH;
    }

    const mode = this.resolveCameraMode();
    const dpr = this.getRenderDpr();
    const logicalW = camW / dpr;
    const logicalH = camH / dpr;

    if (ctx.levelData && mode === 'fit') {
      this.applyFitFraming(camW, camH);
    } else if (ctx.levelData && mode === 'tower') {
      const towerZoom = this.computeTowerZoom(logicalW, ctx.levelData.width);
      this.destroyBetaPipCamera();
      ctx.cameras.main.stopFollow?.();
      ctx.cameras.main.removeBounds?.();
      ctx.cameras.main.setZoom(towerZoom * dpr);
      const hero = ctx.heroes.find((h) => h.isFocused && h.active) || ctx.heroes[0];
      const baseY = hero?.active ? hero.y : this.towerCamY || ctx.levelData.height / 2;
      this.towerCamY = this.clampTowerY(baseY, logicalH, towerZoom, ctx.levelData.height);
      ctx.cameras.main.centerOn(ctx.levelData.width / 2, this.towerCamY);
    } else {
      if (ctx.levelData) {
        ctx.cameras.main.setBounds(0, 0, ctx.levelData.width, ctx.levelData.height);
      }

      if (ctx.isEntangled && ctx.heroes.length >= 2) {
        const alpha = ctx.heroes.find((h) => !h.isBeta);
        const beta = ctx.heroes.find((h) => h.isBeta);
        if (alpha?.active && beta?.active) {
          if (alpha.enteredPortal && !beta.enteredPortal) {
            this.destroyBetaPipCamera();
            ctx.cameras.main.setZoom(this.getSingleHeroZoom(logicalW) * dpr);
            ctx.cameras.main.centerOn(beta.x, beta.y);
          } else if (beta.enteredPortal && !alpha.enteredPortal) {
            this.destroyBetaPipCamera();
            ctx.cameras.main.setZoom(this.getSingleHeroZoom(logicalW) * dpr);
            ctx.cameras.main.centerOn(alpha.x, alpha.y);
          } else {
            const dx = Math.abs(alpha.x - beta.x);
            const dy = Math.abs(alpha.y - beta.y);
            const zoomX = logicalW / (dx + 240);
            const zoomY = logicalH / (dy + 200);
            const rawZoom = Math.min(zoomX, zoomY);
            const wasPipActive = Boolean(ctx.betaPipCamera);
            const shouldUsePip = wasPipActive
              ? rawZoom < CameraDirector.EXIT_PIP_ZOOM
              : rawZoom < CameraDirector.ENTER_PIP_ZOOM;
            if (!shouldUsePip) {
              this.destroyBetaPipCamera();
              const targetZoom =
                Phaser.Math.Clamp(rawZoom, CameraDirector.MIN_DUAL_READABLE_ZOOM, 1.0) * dpr;
              ctx.cameras.main.setZoom(targetZoom);
              ctx.cameras.main.centerOn((alpha.x + beta.x) / 2, (alpha.y + beta.y) / 2);
            } else {
              ctx.cameras.main.setZoom(this.getSingleHeroZoom(logicalW) * dpr);
              ctx.cameras.main.centerOn(alpha.x, alpha.y);
              this.ensureBetaPipCamera(beta, camW);
            }
          }
        }
      } else {
        this.destroyBetaPipCamera();
      }
    }

    this.hudController.repositionOnResize(camW, camH);

    ctx.bohrBackground?.resize(camW / 2, camH / 2);

    const topOffset = ctx.acceleratorMode ? 0 : Math.round(HUD_TOP_BAR_HEIGHT * dpr);
    const frameBorder = Math.round(12 * dpr);
    const z = getElementSpectroscopy(ctx.levelData?.symbol || ctx.levelData?.id || 1).z;
    const atmosphere = getElementAtmospherePalette(z);
    const bgTexKey = `maquette_bg_z${z}_${Math.round(camW)}x${Math.round(camH)}`;
    const updatedBgKey = createStudioBackdropTexture(
      ctx as unknown as Phaser.Scene,
      bgTexKey,
      camW,
      camH,
      atmosphere.z0GradientTopHex,
      atmosphere.z0Hex,
      atmosphere.z0GradientBotHex
    );
    const bgObj = ctx.arenaBackdrop as
      | (Phaser.GameObjects.Graphics & {
          scrollFactorX?: number;
          setTexture?: (k: string) => unknown;
          setDisplaySize?: (w: number, h: number) => unknown;
        })
      | null
      | undefined;
    if (updatedBgKey && bgObj && bgObj.active !== false && typeof bgObj.setTexture === 'function') {
      bgObj.setTexture(updatedBgKey);
      bgObj.setDisplaySize?.(camW, camH);
    } else if (
      bgObj &&
      bgObj.active !== false &&
      typeof bgObj.clear === 'function' &&
      typeof bgObj.fillRect === 'function'
    ) {
      bgObj.clear();
      drawStudioBackdrop(
        bgObj,
        camW,
        camH,
        atmosphere.z0GradientTopHex,
        atmosphere.z0Hex,
        atmosphere.z0GradientBotHex
      );
    }

    const bottomFrame = Math.round((ctx.acceleratorMode ? 12 : HUD_BOTTOM_FRAME_HEIGHT) * dpr);
    const aoKey = `maquette_ao_${Math.round(camW)}x${Math.round(camH)}_t${topOffset}_b${bottomFrame}_os${frameBorder}`;
    const updatedAoKey = createViewportAoTexture(
      ctx as unknown as Phaser.Scene,
      aoKey,
      camW,
      camH,
      frameBorder,
      topOffset,
      frameBorder,
      bottomFrame
    );
    if (updatedAoKey) {
      if (ctx.viewportAoOverlay?.active) {
        ctx.viewportAoOverlay.setTexture?.(updatedAoKey);
        ctx.viewportAoOverlay.setDisplaySize?.(camW + frameBorder * 2, camH + frameBorder * 2);
      } else if (typeof ctx.add?.image === 'function') {
        const aoImg = ctx.add.image(-frameBorder, -frameBorder, updatedAoKey);
        aoImg.setOrigin?.(0, 0);
        aoImg.setDisplaySize?.(camW + frameBorder * 2, camH + frameBorder * 2);
        aoImg.setDepth?.(89);
        aoImg.setScrollFactor?.(0);
        ctx.viewportAoOverlay = aoImg;
      }
    }

    if (
      ctx.viewportFrameGraphics &&
      ctx.viewportFrameGraphics.active !== false &&
      typeof ctx.viewportFrameGraphics.clear === 'function' &&
      typeof ctx.viewportFrameGraphics.fillRect === 'function'
    ) {
      ctx.viewportFrameGraphics.clear();
      drawViewportFrame(ctx.viewportFrameGraphics, camW, camH, frameBorder, topOffset, bottomFrame);
    }
    ctx.syncHudTransform?.();
  }

  public switchFocusTo(targetHero: Hero): void {
    const ctx = this.ctx;
    if (ctx.isEntangled || ctx.heroes.length <= 1) return;
    if (!targetHero || !targetHero.active) return;

    const prevHero = ctx.heroes.find((h) => h.isFocused) || ctx.heroes[0];
    if (targetHero === prevHero) return;

    for (const h of ctx.heroes) {
      h.setFocus(h === targetHero);
    }
    if (this.resolveCameraMode() === 'follow') {
      ctx.cameras.main.startFollow(targetHero, true, 0.1, 0.1);
    }

    ctx.switchCount += 1;
    ctx.focusBulletTimeUntil = ctx.time.now + 180;
    if (prevHero?.active) {
      this.drawFocusSwitchArc(prevHero.x, prevHero.y, targetHero.x, targetHero.y);
      gameEvents.emit('hero:focus_switch', { fromId: prevHero.id, toId: targetHero.id });
    }
    ctx.updateEdgePips();
  }

  public cycleFocusNext(): void {
    const ctx = this.ctx;
    if (ctx.isEntangled || ctx.heroes.length <= 1) return;
    const currentIdx = ctx.heroes.findIndex((h) => h.isFocused);
    const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % ctx.heroes.length : 0;
    this.switchFocusTo(ctx.heroes[nextIdx]);
  }

  public switchFocusByIndex(index: number): void {
    const ctx = this.ctx;
    if (ctx.isEntangled || ctx.heroes.length <= 1) return;
    if (index >= 0 && index < ctx.heroes.length) {
      this.switchFocusTo(ctx.heroes[index]);
    }
  }

  public flash(duration: number, r: number, g: number, b: number, force = false): void {
    this.ctx.cameras?.main?.flash?.(duration, r, g, b, force);
  }

  public shake(duration: number, intensity = 0.01): void {
    if (isReducedMotionActive(useGameStore.getState().reducedEffects)) return;
    this.ctx.cameras?.main?.shake?.(duration, intensity);
  }

  private drawFocusSwitchArc(x1: number, y1: number, x2: number, y2: number): void {
    const ctx = this.ctx;
    if (!ctx.focusArcGraphics) return;
    const g = ctx.focusArcGraphics;
    g.clear();

    const isReduced = useGameStore.getState().reducedEffects;
    g.lineStyle(isReduced ? 1.8 : 2.5, WALL_KICK_FACE, 0.85);
    g.beginPath();
    g.moveTo(x1, y1);
    if (!isReduced) {
      const midX = (x1 + x2) / 2 + (Math.random() * 20 - 10);
      const midY = (y1 + y2) / 2 + (Math.random() * 20 - 10);
      g.lineTo(midX, midY);
    }
    g.lineTo(x2, y2);
    g.strokePath();

    ctx.time.delayedCall(180, () => {
      if (ctx.focusArcGraphics) {
        ctx.focusArcGraphics.clear();
      }
    });
  }
}
