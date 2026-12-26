import type Phaser from 'phaser';
import { beatPulseTracker, isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { soundManager } from '../../audio/SoundManager';
import { getCalibratedSpectralLines, getElementSpectroscopy } from '../../data/spectroscopy';
import {
  QUANTUM_ACTION_GLYPHS,
  resolveContextualQuantumAction,
  resolveQuantumActions
} from '../../mechanics/contextualQuantumAction';
import { push } from '../../shims/navigation';
import { useGameStore } from '../../store';
import { hapticFeedback } from '../../tools/HapticFeedback';
import type { IsotopeMedal } from '../../types';
import {
  destroyPauseModalOverlay,
  showLevelCompleteOverlay as renderLevelCompleteOverlay,
  showLevelTitle as renderLevelTitle,
  showPauseModalOverlay as renderPauseModalOverlay,
  showRetroToast as renderRetroToast
} from './HudOverlayRenderer';
import { hexToNumber } from './MaquetteRenderer';
import type { GameSceneContext } from './types';

export const HUD_TOP_BAR_HEIGHT = 60;
export const HUD_BOTTOM_FRAME_HEIGHT = 24;

export interface ObjectiveChipState {
  label: string;
  color: string;
}

export interface ObjectiveBadgeStates {
  clear: ObjectiveChipState;
  gold: ObjectiveChipState;
  challenge: ObjectiveChipState;
}

export function formatHudChrono(ms: number): string {
  const safeMs = Number.isFinite(ms) && ms > 0 ? ms : 0;
  const seconds = (safeMs / 1000).toFixed(2);
  return `${seconds.padStart(5, '0')}s`;
}

export function formatLevelIdentifier(ctx: GameSceneContext): string {
  const symbol = ctx.levelData?.symbol || '?';
  const rawId = String(ctx.levelData?.id ?? '');
  const locale = useGameStore.getState().locale ?? 'en';
  if (rawId.startsWith('daily:')) {
    return `${locale === 'fr' ? 'DU JOUR' : 'DAILY'} · ${symbol}`;
  }
  const numericZ = Number.parseInt(rawId, 10);
  if (!Number.isNaN(numericZ) && String(numericZ) === rawId) {
    return `${symbol} · Z=${numericZ}`;
  }
  return `${symbol} · ${rawId || 'LAB'}`;
}

export function getObjectiveBadgeStates(
  ctx: GameSceneContext,
  compactLabels = false
): ObjectiveBadgeStates {
  const rawId = String(ctx.levelData?.id ?? '');
  const numericZ = Number.parseInt(rawId, 10);
  const scores = useGameStore.getState().scores ?? {};
  const score = !Number.isNaN(numericZ) ? scores[numericZ] : undefined;
  const locale = useGameStore.getState().locale ?? 'en';
  const isFr = locale === 'fr';

  const hasClear = Boolean(score && score.best > 0);
  const parTimeMs = ctx.levelData?.parTimeMs;
  const liveGoldActive =
    typeof parTimeMs === 'number' && parTimeMs > 0 ? ctx.dilatedElapsedMs <= parTimeMs : false;
  const hasGold = score?.medal === 'gold' || liveGoldActive;

  const challengeSpec = ctx.levelData?.quantumChallenge;
  let challengeActive = false;
  let challengeFailed = false;
  if (!challengeSpec) {
    challengeActive = Boolean(score?.challengeCleared || score?.coherentRun || score?.bellSync);
  } else {
    const tier = ctx.coherenceSystem?.getTier?.() ?? 'x1';
    const liveStatus = ctx.challengeTracker
      ? ctx.challengeTracker.getLiveStatus(challengeSpec, tier)
      : 'pending';
    const challengeCleared = Boolean(score?.challengeCleared) || liveStatus === 'succeeded';
    challengeFailed = liveStatus === 'failed' && !score?.challengeCleared;
    challengeActive = challengeCleared || liveStatus === 'active';
  }

  return {
    clear: {
      label: compactLabels ? '✓' : isFr ? '✓ Fait' : '✓ Clear',
      color: hasClear ? '#2E8B6E' : '#9B958B'
    },
    gold: {
      label: compactLabels ? '★' : isFr ? '★ Or' : '★ Gold',
      color: hasGold ? '#D9A13B' : '#9B958B'
    },
    challenge: {
      label: compactLabels ? '◆' : isFr ? '◆ Défi' : '◆ Challenge',
      color: challengeFailed ? '#C94B32' : challengeActive ? '#52C4D6' : '#9B958B'
    }
  };
}

export function formatObjectiveIcons(ctx: GameSceneContext): { text: string; color: string } {
  const rawId = String(ctx.levelData?.id ?? '');
  const numericZ = Number.parseInt(rawId, 10);
  const scores = useGameStore.getState().scores ?? {};
  const score = !Number.isNaN(numericZ) ? scores[numericZ] : undefined;

  const hasClear = Boolean(score && score.best > 0);
  const parTimeMs = ctx.levelData?.parTimeMs;
  const liveGoldActive =
    typeof parTimeMs === 'number' && parTimeMs > 0 ? ctx.dilatedElapsedMs <= parTimeMs : false;
  const hasGold = score?.medal === 'gold' || liveGoldActive;

  const challengeSpec = ctx.levelData?.quantumChallenge;
  const clearIcon = hasClear ? '●' : '○';
  const goldIcon = hasGold ? '★' : '☆';

  if (!challengeSpec) {
    const hasLegacyChallenge = Boolean(
      score?.challengeCleared || score?.coherentRun || score?.bellSync
    );
    const challengeIcon = hasLegacyChallenge ? '◆' : '◇';
    const color = hasGold
      ? '#D9A13B'
      : hasLegacyChallenge
        ? '#52C4D6'
        : hasClear
          ? '#2E8B6E'
          : '#9B958B';
    return {
      text: `${clearIcon} ${goldIcon} ${challengeIcon}`,
      color
    };
  }

  const tier = ctx.coherenceSystem?.getTier?.() ?? 'x1';
  const liveStatus = ctx.challengeTracker
    ? ctx.challengeTracker.getLiveStatus(challengeSpec, tier)
    : 'pending';
  const challengeCleared = Boolean(score?.challengeCleared) || liveStatus === 'succeeded';
  const challengeFailed = liveStatus === 'failed' && !score?.challengeCleared;
  const challengeIcon = challengeCleared || liveStatus === 'active' ? '◆' : '◇';

  const color = challengeFailed
    ? '#C94B32'
    : hasGold
      ? '#D9A13B'
      : challengeCleared || liveStatus === 'active'
        ? '#52C4D6'
        : hasClear
          ? '#2E8B6E'
          : '#9B958B';
  return {
    text: `${clearIcon} ${goldIcon} ${challengeIcon}`,
    color
  };
}

function drawElevatedHudCard(
  gfx: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  w: number,
  h: number,
  fillHex: number,
  borderHex: number,
  radius = 4,
  highlightHex = 0xffffff,
  highlightAlpha = 0.92
): void {
  const g = gfx as unknown as {
    fillRoundedRect?: (x: number, y: number, w: number, h: number, r: number) => unknown;
    strokeRoundedRect?: (x: number, y: number, w: number, h: number, r: number) => unknown;
  };
  if (typeof g.fillRoundedRect === 'function') {
    gfx.fillStyle(0x262a36, 0.14);
    g.fillRoundedRect(x + 1.5, y + 2.5, w, h, radius);
    gfx.fillStyle(fillHex, 1);
    g.fillRoundedRect(x, y, w, h, radius);
    gfx.lineStyle(1, highlightHex, highlightAlpha);
    gfx.lineBetween(x + radius, y + 1, x + w - radius, y + 1);
    gfx.lineBetween(x + 1, y + radius, x + 1, y + h - radius);
    gfx.lineStyle(1, borderHex, 0.95);
    g.strokeRoundedRect?.(x, y, w, h, radius);
  } else {
    gfx.fillStyle(0x262a36, 0.14);
    gfx.fillRect(x + 1.5, y + 2.5, w, h);
    gfx.fillStyle(fillHex, 1);
    gfx.fillRect(x, y, w, h);
    gfx.lineStyle(1, highlightHex, highlightAlpha);
    gfx.lineBetween(x, y + 1, x + w, y + 1);
    gfx.lineStyle(1, borderHex, 0.95);
    gfx.lineBetween(x, y + h, x + w, y + h);
  }
}

function drawChamferDockPolygon(
  gfx: Phaser.GameObjects.Graphics,
  pts: ReadonlyArray<readonly [number, number]>,
  fillHex: number,
  shadowDx: number,
  shadowDy: number,
  fallbackRect: { x: number; y: number; w: number; h: number }
): void {
  const g = gfx as unknown as {
    beginPath?: () => unknown;
    moveTo?: (x: number, y: number) => unknown;
    lineTo?: (x: number, y: number) => unknown;
    closePath?: () => unknown;
    fillPath?: () => unknown;
  };
  if (
    typeof g.beginPath === 'function' &&
    typeof g.moveTo === 'function' &&
    typeof g.lineTo === 'function' &&
    typeof g.fillPath === 'function'
  ) {
    gfx.fillStyle(0x262a36, 0.14);
    g.beginPath();
    g.moveTo(pts[0][0] + shadowDx, pts[0][1] + shadowDy);
    for (let i = 1; i < pts.length; i++) {
      g.lineTo(pts[i][0] + shadowDx, pts[i][1] + shadowDy);
    }
    g.closePath?.();
    g.fillPath();

    gfx.fillStyle(fillHex, 1);
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      g.lineTo(pts[i][0], pts[i][1]);
    }
    g.closePath?.();
    g.fillPath();
  } else {
    gfx.fillStyle(fillHex, 1);
    gfx.fillRect(fallbackRect.x, fallbackRect.y, fallbackRect.w, fallbackRect.h);
  }
}

/**
 * Manages the Maquette Épurée portrait HUD (`60px` cream top bar with `#F6F3EC`
 * elevated card, Section 6.1 / V1.7 geometric tokens), right slate Pause Modal `[≡]`,
 * bottom-left 45° chamfered Restart `[↻]` dock, conditional bottom-right Quantum Action `[⚡]` dock,
 * bottom `24px` cream frame with recessed Flow groove, tower gauge, clone edge pips, and overlays.
 */
export class HudController {
  private displayedCoherence = 0;
  private spectralWaveStartMs = 0;
  private spectralWaveUntilMs = 0;
  private lastActionVisible: boolean | null = null;
  private lastObjectiveSignature = '';
  private lastSpectralStaticKey = '';
  private lastTowerGaugeKey = '';

  constructor(private readonly ctx: GameSceneContext) {}

  public triggerSpectralWave(nowMs: number): void {
    this.spectralWaveUntilMs = Math.max(this.spectralWaveUntilMs, nowMs + 420);
  }

  public notifyLevelStart(nowMs: number): void {
    this.spectralWaveStartMs = nowMs;
    this.spectralWaveUntilMs = nowMs + 900;
    this.displayedCoherence = 0;
    this.lastActionVisible = null;
    this.lastObjectiveSignature = '';
  }

  private getLayoutMetrics(camW: number): {
    isCompact: boolean;
    dividerX: number;
    pauseX: number;
    pauseY: number;
    centerLeft: number;
    centerRight: number;
    troughY: number;
    troughH: number;
  } {
    const isCompact = camW < 460;
    const dividerX = isCompact ? 108 : 148;
    const pauseX = camW - 33;
    const pauseY = 30;
    const centerLeft = dividerX + 10;
    const centerRight = Math.max(centerLeft + 64, pauseX - 28);
    return {
      isCompact,
      dividerX,
      pauseX,
      pauseY,
      centerLeft,
      centerRight,
      troughY: 33,
      troughH: 11
    };
  }

  private layoutObjectiveChips(camW: number): void {
    const ctx = this.ctx;
    const { isCompact, centerLeft, centerRight } = this.getLayoutMetrics(camW);
    const compactChips = camW < 420;
    const states = getObjectiveBadgeStates(ctx, compactChips);
    const timerW = isCompact ? 56 : 72;
    const chipsStartX = centerLeft + timerW;
    const gap = compactChips ? 8 : 10;

    const syncChip = (
      chip: Phaser.GameObjects.Text | null | undefined,
      state: ObjectiveChipState,
      x: number
    ): number => {
      if (!chip?.active) return compactChips ? 14 : 44;
      if (chip.text !== state.label) {
        chip.setText(state.label);
      }
      chip.setColor(state.color);
      chip.setPosition(x, 12.5);
      const measured = Number((chip as unknown as { width?: number }).width);
      return Number.isFinite(measured) && measured > 0
        ? Math.ceil(measured)
        : state.label.length * (compactChips ? 7.5 : 6.2);
    };

    const clearW = syncChip(ctx.objectiveClearText, states.clear, chipsStartX);
    const maxGoldX = Math.max(chipsStartX + 12, centerRight - (compactChips ? 30 : 58));
    const goldX = Math.min(maxGoldX, chipsStartX + clearW + gap);
    const goldW = syncChip(ctx.objectiveGoldText, states.gold, goldX);
    const maxChalX = Math.max(goldX + 12, centerRight - (compactChips ? 12 : 34));
    const chalX = Math.min(maxChalX, goldX + goldW + gap);
    syncChip(ctx.objectiveChallengeText, states.challenge, chalX);
  }

  private drawBottomRightActionDock(camW: number, camH: number, visible: boolean): void {
    this.lastActionVisible = visible;
    const gfx = this.ctx.quantumActionDockGraphics;
    if (!gfx) return;
    gfx.clear?.();
    gfx.setVisible?.(visible && !this.ctx.acceleratorMode);
    if (!visible || this.ctx.acceleratorMode) return;

    const botFrameY = camH - HUD_BOTTOM_FRAME_HEIGHT;
    const dockTopY = camH - 84;
    const chamferY = camH - 66;
    drawChamferDockPolygon(
      gfx,
      [
        [camW, dockTopY],
        [camW - 46, dockTopY],
        [camW - 64, chamferY],
        [camW - 64, botFrameY],
        [camW, botFrameY]
      ],
      0xece7dc,
      -2,
      -2,
      { x: camW - 64, y: dockTopY, w: 64, h: 60 }
    );
    gfx.lineStyle(1, 0xd4cec2, 0.9);
    gfx.lineBetween(camW - 46, dockTopY, camW - 64, chamferY);
    gfx.lineBetween(camW - 64, chamferY, camW - 64, botFrameY);
    gfx.lineBetween(camW, dockTopY, camW - 46, dockTopY);

    drawElevatedHudCard(gfx, camW - 51, camH - 73, 38, 38, 0x2f3a4d, 0x52c4d6, 4, 0x52c4d6, 0.85);
  }

  private exitToMenu(): void {
    const ctx = this.ctx;
    this.setPaused(false);
    soundManager.stopBgm();
    useGameStore.getState().setSharedLevel(null);
    try {
      ctx.game.destroy(true);
    } catch {
      // safe
    }
    window.game = null;
    const rawId = String(ctx.levelData?.id ?? '');
    const isQuantumModeLevel = /^(?:chrono|schrodinger|accelerator)-/i.test(rawId);
    push(isQuantumModeLevel ? '/modes' : '/');
  }

  public setPaused(paused: boolean): void {
    const ctx = this.ctx;
    if (paused && (ctx.isLevelCompleted || ctx.isTransitioningLevel)) {
      return;
    }
    if (Boolean(ctx.isPaused) === paused) {
      return;
    }

    ctx.isPaused = paused;
    soundManager.setPaused(paused);
    soundManager.playUiClick(paused ? 'press' : 'toggle');
    hapticFeedback.triggerUiTap();
    const now = ctx.time?.now ?? 0;

    if (paused) {
      ctx.pauseStartedAtMs = now;
      ctx.physics?.world?.pause?.();
      ctx.touchController?.reset?.();
      renderPauseModalOverlay(ctx, {
        onResume: () => this.setPaused(false),
        onRestart: () => {
          this.setPaused(false);
          if (!ctx.isLevelCompleted && !ctx.isTransitioningLevel) {
            ctx.quickRespawn(undefined, { fullRestart: true });
          }
        },
        onExit: () => this.exitToMenu()
      });
    } else {
      const pauseDelta = Math.max(0, now - (ctx.pauseStartedAtMs ?? now));
      if (ctx.timerStarted) {
        ctx.startTime += pauseDelta;
      }
      if (ctx.isTimeDilationActive) {
        ctx.timeDilationUntil += pauseDelta;
      }
      ctx.pauseStartedAtMs = 0;
      destroyPauseModalOverlay(ctx);
      ctx.physics?.world?.resume?.();
    }
  }

  public togglePause(): void {
    this.setPaused(!this.ctx.isPaused);
  }

  public createHUD(): void {
    const ctx = this.ctx;
    const camW = ctx.cameras.main.width;
    const camH = ctx.cameras.main.height;
    const metrics = this.getLayoutMetrics(camW);
    const hideTopHud = Boolean(ctx.acceleratorMode);

    ctx.hudContainer = ctx.add.container(0, 0);
    ctx.hudContainer.setScrollFactor(0);
    ctx.hudContainer.setDepth(100);

    // Diegetic screen-edge coherence borders & thumb ribbon
    ctx.coherenceBarGraphics = ctx.add.graphics();
    ctx.coherenceBarGraphics.setVisible(!hideTopHud);
    ctx.hudContainer.add(ctx.coherenceBarGraphics);

    ctx.towerProgressGraphics = ctx.add.graphics();
    ctx.towerProgressGraphics.setVisible(!hideTopHud && ctx.levelData?.roomCameraMode === 'tower');
    ctx.hudContainer.add(ctx.towerProgressGraphics);

    ctx.thumbRibbonGraphics = ctx.add.graphics();
    ctx.hudContainer.add(ctx.thumbRibbonGraphics);

    const hudBar = ctx.add.graphics();
    ctx.hudBarGraphics = hudBar;
    this.drawHudBar(camW, camH);
    ctx.hudContainer.add(hudBar);

    const qaDockGfx = ctx.add.graphics();
    qaDockGfx.setScrollFactor?.(0);
    ctx.quantumActionDockGraphics = qaDockGfx;
    ctx.hudContainer.add(qaDockGfx);

    const spectralBarsGfx = ctx.add.graphics();
    spectralBarsGfx.setVisible(!hideTopHud);
    spectralBarsGfx.setScrollFactor?.(0);
    ctx.spectralBarsGraphics = spectralBarsGfx;
    ctx.hudContainer.add(spectralBarsGfx);
    this.notifyLevelStart(ctx.time?.now ?? 0);

    // Clear legacy Row 2 text indicators (replaced by diegetic visuals + Pause Modal)
    ctx.ghostButton = null;
    ctx.duelBadgeText = null;
    ctx.phaseIndicatorText = null;
    ctx.dilationIndicatorText = null;
    ctx.timeLoopIndicatorText = null;

    // Top-right: 38x38 Slate Pause Modal button [≡] inside ivory HUD card
    const pauseBg = ctx.add.rectangle(metrics.pauseX, metrics.pauseY, 44, 44, 0x2f3a4d, 0);
    pauseBg.setScrollFactor?.(0);
    const pauseLabel = ctx.add.text(metrics.pauseX, metrics.pauseY, '≡', {
      fontFamily: "'Space Grotesk', sans-serif",
      fontSize: '21px',
      color: '#F6F3EC'
    });
    pauseLabel.setOrigin(0.5);
    pauseLabel.setScrollFactor?.(0);
    const pauseZone = ctx.add.zone(metrics.pauseX, metrics.pauseY, 44, 44);
    pauseZone.setScrollFactor?.(0);
    pauseZone.setInteractive({ useHandCursor: true });
    const setPauseOffset = (dy: number, scale: number) => {
      const m = this.getLayoutMetrics(ctx.cameras?.main?.width ?? camW);
      pauseLabel.setPosition?.(m.pauseX, m.pauseY + dy);
      pauseLabel.setScale?.(scale);
    };
    pauseZone.on('pointerover', () => setPauseOffset(-1, 1.04));
    pauseZone.on('pointerout', () => setPauseOffset(0, 1));
    pauseZone.on('pointerup', () => setPauseOffset(0, 1));
    pauseZone.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        setPauseOffset(1.5, 0.92);
        this.togglePause();
      }
    );
    pauseBg.setVisible(!hideTopHud);
    pauseLabel.setVisible(!hideTopHud);
    pauseZone.setVisible(!hideTopHud);
    ctx.pauseButtonBg = pauseBg;
    ctx.pauseButtonLabel = pauseLabel;
    ctx.pauseButtonZone = pauseZone;
    ctx.hudContainer.add(pauseBg);
    ctx.hudContainer.add(pauseLabel);
    ctx.hudContainer.add(pauseZone);

    // Top-left column inside ivory card: QUANTUM HERO eyebrow + Ne · Z=10
    const eyebrowText = ctx.add.text(18, 12, 'QUANTUM HERO', {
      fontFamily: "'Inter', sans-serif",
      fontSize: '8px',
      fontStyle: 'bold',
      color: '#6E7785'
    });
    eyebrowText.setOrigin(0, 0);
    eyebrowText.setScrollFactor?.(0);
    eyebrowText.setVisible(!hideTopHud);
    ctx.hudEyebrowText = eyebrowText;
    ctx.hudContainer.add(eyebrowText);

    const levelIdText = ctx.add.text(18, 25, formatLevelIdentifier(ctx), {
      fontFamily: "'Space Grotesk', sans-serif",
      fontSize: metrics.isCompact ? '13px' : '14px',
      fontStyle: 'bold',
      color: '#1F2733'
    });
    levelIdText.setOrigin(0, 0);
    levelIdText.setScrollFactor?.(0);
    levelIdText.setVisible(!hideTopHud);
    ctx.levelIdentifierText = levelIdText;
    ctx.hudContainer.add(levelIdText);
    if (!hideTopHud && !useGameStore.getState().reducedEffects && ctx.tweens?.add) {
      levelIdText.setY?.(33);
      levelIdText.setAlpha?.(0);
      ctx.tweens.add({
        targets: levelIdText,
        y: 25,
        alpha: 1,
        duration: 160,
        ease: 'Cubic.easeOut'
      });
    }

    // Center telemetry row 1: Chrono (00.00s) + 3 colored objective chips
    ctx.timerText = ctx.add.text(metrics.centerLeft, 11, '00.00s', {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: metrics.isCompact ? '13.5px' : '15px',
      fontStyle: 'bold',
      color: '#1F2733'
    });
    ctx.timerText.setOrigin(0, 0);
    ctx.timerText.setScrollFactor?.(0);
    ctx.timerText.setVisible(!hideTopHud);
    ctx.hudContainer.add(ctx.timerText);

    const compactChips = camW < 420;
    const objBadges = getObjectiveBadgeStates(ctx, compactChips);
    const chipFont = metrics.isCompact ? '10px' : '11px';
    const clearChip = ctx.add.text(metrics.centerLeft + 56, 12.5, objBadges.clear.label, {
      fontFamily: "'Inter', sans-serif",
      fontSize: chipFont,
      fontStyle: 'bold',
      color: objBadges.clear.color
    });
    clearChip.setOrigin(0, 0);
    clearChip.setScrollFactor?.(0);
    clearChip.setVisible(!hideTopHud);
    ctx.objectiveClearText = clearChip;
    ctx.hudContainer.add(clearChip);

    const goldChip = ctx.add.text(metrics.centerLeft + 98, 12.5, objBadges.gold.label, {
      fontFamily: "'Inter', sans-serif",
      fontSize: chipFont,
      fontStyle: 'bold',
      color: objBadges.gold.color
    });
    goldChip.setOrigin(0, 0);
    goldChip.setScrollFactor?.(0);
    goldChip.setVisible(!hideTopHud);
    ctx.objectiveGoldText = goldChip;
    ctx.hudContainer.add(goldChip);

    const chalChip = ctx.add.text(metrics.centerLeft + 140, 12.5, objBadges.challenge.label, {
      fontFamily: "'Inter', sans-serif",
      fontSize: chipFont,
      fontStyle: 'bold',
      color: objBadges.challenge.color
    });
    chalChip.setOrigin(0, 0);
    chalChip.setScrollFactor?.(0);
    chalChip.setVisible(!hideTopHud);
    ctx.objectiveChallengeText = chalChip;
    ctx.hudContainer.add(chalChip);

    this.layoutObjectiveChips(camW);

    // Sync hidden legacy objectiveIconsText so existing telemetry assertions stay valid
    const objState = formatObjectiveIcons(ctx);
    const objText = ctx.add.text(metrics.centerLeft + 56, 12, objState.text, {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '10px',
      color: objState.color,
      align: 'center'
    });
    objText.setOrigin(0, 0);
    objText.setScrollFactor?.(0);
    objText.setVisible(false);
    ctx.objectiveIconsText = objText;
    ctx.hudContainer.add(objText);

    const initialActiveDuel = useGameStore.getState().activeDuel;
    const currentMode =
      useGameStore.getState().ghostMode ?? (useGameStore.getState().ghostEnabled ? 'swarm' : 'off');
    ctx.splitDeltaText = ctx.add.text(metrics.centerRight, 46, '--', {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '10px',
      color: '#596270'
    });
    ctx.splitDeltaText.setOrigin(1, 0);
    ctx.splitDeltaText.setScrollFactor?.(0);
    ctx.splitDeltaText.setVisible(
      !hideTopHud &&
        (Boolean(initialActiveDuel?.ghostTrajectory) || currentMode !== 'off') &&
        ctx.ghostFrames.length > 0
    );
    ctx.hudContainer.add(ctx.splitDeltaText);

    ctx.coherenceTierText = ctx.add.text(metrics.centerLeft + 6, 46, 'HYPER', {
      fontFamily: "'Space Grotesk', sans-serif",
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#D9A13B'
    });
    ctx.coherenceTierText.setOrigin(0, 0);
    ctx.coherenceTierText.setScrollFactor?.(0);
    ctx.coherenceTierText.setVisible(false);
    ctx.hudContainer.add(ctx.coherenceTierText);

    if (ctx.unsubHudStore) {
      ctx.unsubHudStore();
    }
    ctx.unsubHudStore = useGameStore.subscribe(() => {
      if (ctx.objectiveIconsText?.active) {
        const nextObj = formatObjectiveIcons(ctx);
        ctx.objectiveIconsText.setText(nextObj.text);
        ctx.objectiveIconsText.setColor(nextObj.color);
      }
      this.layoutObjectiveChips(ctx.cameras?.main?.width ?? camW);
      this.updateCoherenceGauge(true);
    });

    // Bottom-left 45° chamfered corner dock hit zone & Restart [↻] icon
    const restartX = 32;
    const restartY = camH - 54;
    const thumbRestartBg = ctx.add.rectangle(restartX, restartY, 44, 44, 0xf6f3ec, 0);
    thumbRestartBg.setAlpha(0);
    thumbRestartBg.setScrollFactor?.(0);
    const thumbRestartLabel = ctx.add.text(restartX, restartY, '↻', {
      fontFamily: "'Space Grotesk', sans-serif",
      fontSize: '22px',
      fontStyle: 'bold',
      color: '#1F2733'
    });
    thumbRestartLabel.setOrigin(0.5);
    thumbRestartLabel.setAlpha(1);
    thumbRestartLabel.setScrollFactor?.(0);
    const thumbRestartZone = ctx.add.zone(restartX, restartY, 52, 52);
    thumbRestartZone.setScrollFactor?.(0);
    thumbRestartZone.setInteractive({ useHandCursor: true });
    const setRestartOffset = (dy: number, scale: number) => {
      const liveH = ctx.cameras?.main?.height ?? camH;
      thumbRestartLabel.setPosition?.(32, liveH - 54 + dy);
      thumbRestartLabel.setScale?.(scale);
    };
    thumbRestartZone.on('pointerover', () => setRestartOffset(-1, 1.05));
    thumbRestartZone.on('pointerout', () => setRestartOffset(0, 1));
    thumbRestartZone.on('pointerup', () => setRestartOffset(0, 1));
    thumbRestartZone.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        setRestartOffset(1.5, 0.9);
        if (!ctx.isPaused && !ctx.isLevelCompleted && !ctx.isTransitioningLevel) {
          ctx.quickRespawn(undefined, { fullRestart: true });
        }
      }
    );
    ctx.thumbRestartBg = thumbRestartBg;
    ctx.thumbRestartLabel = thumbRestartLabel;
    ctx.thumbRestartZone = thumbRestartZone;
    ctx.hudContainer.add(thumbRestartBg);
    ctx.hudContainer.add(thumbRestartLabel);
    ctx.hudContainer.add(thumbRestartZone);

    // Bottom-right Thumb Zone (52x52 inside 45° corner dock): Contextual Quantum Action [⚡], hidden when 'none'
    const qaX = camW - 32;
    const qaY = camH - 54;
    const initialAction = resolveContextualQuantumAction(ctx);
    const qaVisible = initialAction !== 'none';
    const qaBg = ctx.add.rectangle(qaX, qaY, 44, 44, 0x2f3a4d, 0);
    qaBg.setScrollFactor?.(0);
    const qaLabel = ctx.add.text(qaX, qaY, QUANTUM_ACTION_GLYPHS[initialAction], {
      fontFamily: "'Space Grotesk', sans-serif",
      fontSize: '22px',
      color: '#52C4D6'
    });
    qaLabel.setOrigin(0.5);
    qaLabel.setScrollFactor?.(0);
    const qaZone = ctx.add.zone(qaX, qaY, 56, 56);
    qaZone.setScrollFactor?.(0);
    qaZone.setInteractive({ useHandCursor: true });
    const setQaOffset = (dy: number, scale: number) => {
      const liveW = ctx.cameras?.main?.width ?? camW;
      const liveH = ctx.cameras?.main?.height ?? camH;
      qaLabel.setPosition?.(liveW - 32, liveH - 54 + dy);
      qaLabel.setScale?.(scale);
    };
    qaZone.on('pointerover', () => setQaOffset(-1, 1.06));
    qaZone.on('pointerout', () => setQaOffset(0, 1));
    qaZone.on('pointerup', () => setQaOffset(0, 1));
    qaZone.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        setQaOffset(1.5, 0.9);
        if (!ctx.isPaused && !ctx.isLevelCompleted && !ctx.isTransitioningLevel) {
          ctx.triggerQuantumAction?.();
        }
      }
    );
    this.drawBottomRightActionDock(camW, camH, qaVisible);
    qaBg.setVisible(qaVisible);
    qaLabel.setVisible(qaVisible);
    qaZone.setVisible(qaVisible);
    ctx.quantumActionBtnBg = qaBg;
    ctx.quantumActionBtnLabel = qaLabel;
    ctx.quantumActionBtnZone = qaZone;
    ctx.hudContainer.add(qaBg);
    ctx.hudContainer.add(qaLabel);
    ctx.hudContainer.add(qaZone);

    // Optional discreet secondary satellite (shown ONLY when 2 distinct quantum actions coexist)
    const secX = camW - 92;
    const secY = camH - 54;
    const resolvedActions = resolveQuantumActions(ctx);
    const secVisible = resolvedActions.secondary !== null;
    const secGlyph = resolvedActions.secondary
      ? QUANTUM_ACTION_GLYPHS[resolvedActions.secondary]
      : '';
    const secBg = ctx.add.rectangle(secX, secY, 40, 40, 0x2f3a4d, 0.92);
    secBg.setStrokeStyle?.(1.5, 0xd9a13b, 0.92);
    secBg.setScrollFactor?.(0);
    const secLabel = ctx.add.text(secX, secY, secGlyph, {
      fontFamily: "'Space Grotesk', sans-serif",
      fontSize: '18px',
      color: '#D9A13B'
    });
    secLabel.setOrigin(0.5);
    secLabel.setScrollFactor?.(0);
    const secZone = ctx.add.zone(secX, secY, 46, 46);
    secZone.setScrollFactor?.(0);
    secZone.setInteractive({ useHandCursor: true });
    const setSecScale = (s: number) => {
      secBg.setScale?.(s);
      secLabel.setScale?.(s);
    };
    secZone.on('pointerover', () => setSecScale(1.06));
    secZone.on('pointerout', () => setSecScale(1));
    secZone.on('pointerup', () => setSecScale(1));
    secZone.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        setSecScale(0.92);
        if (!ctx.isPaused && !ctx.isLevelCompleted && !ctx.isTransitioningLevel) {
          const sec = resolveQuantumActions(ctx).secondary;
          if (sec) {
            soundManager.playUiClick('press');
            hapticFeedback.triggerUiTap();
            ctx.triggerQuantumAction?.(sec);
          }
        }
      }
    );
    secBg.setVisible(secVisible);
    secLabel.setVisible(secVisible);
    secZone.setVisible(secVisible);
    ctx.quantumSecondaryBtnBg = secBg;
    ctx.quantumSecondaryBtnLabel = secLabel;
    ctx.quantumSecondaryBtnZone = secZone;
    ctx.hudContainer.add(secBg);
    ctx.hudContainer.add(secLabel);
    ctx.hudContainer.add(secZone);

    if (ctx.betaPipCamera) {
      ctx.betaPipCamera.ignore?.(ctx.hudContainer);
      if (ctx.betaPipFrame) {
        ctx.hudContainer.add(ctx.betaPipFrame);
      }
      if (ctx.betaPipLabel) {
        ctx.hudContainer.add(ctx.betaPipLabel);
      }
    }

    this.updateCoherenceGauge(true);
    this.updateTowerProgressGauge();
    this.updateEdgePips();
    this.syncHudTransform();
  }

  public updateEdgePips(): void {
    const ctx = this.ctx;
    for (const pip of ctx.edgePips) {
      pip.bg.destroy();
      pip.label.destroy();
      pip.hitArea.destroy();
    }
    ctx.edgePips = [];

    if (!ctx.hudContainer || ctx.isEntangled || ctx.heroes.length <= 1) {
      return;
    }

    const camH = ctx.cameras.main.height;
    const pipY = camH - 116;
    const subscripts = ['ψ₁', 'ψ₂', 'ψ₃'];

    ctx.heroes.slice(0, 3).forEach((hero, index) => {
      const pipX = 36 + index * 60;
      const isFocused = hero.isFocused;
      const bg = ctx.add.rectangle(
        pipX,
        pipY,
        48,
        48,
        isFocused ? 0x2f3a4d : 0xf6f3ec,
        isFocused ? 0.96 : 0.9
      );
      bg.setStrokeStyle?.(2, isFocused ? 0x52c4d6 : 0xcbc4b5, 0.95);

      const label = ctx.add.text(pipX, pipY, subscripts[index] ?? `ψ${index + 1}`, {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: '19px',
        color: isFocused ? '#F6F3EC' : '#1F2733'
      });
      label.setOrigin(0.5);

      const hitArea = ctx.add.zone(pipX, pipY, 52, 52);
      hitArea.setInteractive({ useHandCursor: true });
      hitArea.on('pointerover', () => {
        if (bg.active) bg.setScale?.(1.06);
        if (label.active) label.setScale?.(1.06);
      });
      hitArea.on('pointerout', () => {
        if (bg.active) bg.setScale?.(1);
        if (label.active) label.setScale?.(1);
      });
      hitArea.on(
        'pointerdown',
        (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
          ctx.uiPointerConsumed = true;
          ev?.stopPropagation?.();
          if (bg.active) bg.setScale?.(0.92);
          if (label.active) label.setScale?.(0.92);
          soundManager.playUiClick('press');
          hapticFeedback.triggerUiTap();
          ctx.switchFocusTo(hero);
        }
      );
      hitArea.on('pointerup', () => {
        if (bg.active) bg.setScale?.(1);
        if (label.active) label.setScale?.(1);
      });

      ctx.hudContainer?.add(bg);
      ctx.hudContainer?.add(label);
      ctx.hudContainer?.add(hitArea);
      ctx.edgePips.push({ bg, label, hitArea });
    });
  }

  public drawHudBar(camW: number, camHOverride?: number): void {
    const hudBar = this.ctx.hudBarGraphics;
    if (!hudBar || !hudBar.active) return;
    hudBar.clear();
    if (this.ctx.acceleratorMode) return;

    const camH = camHOverride ?? this.ctx.cameras?.main?.height ?? 600;
    const metrics = this.getLayoutMetrics(camW);

    // 1. Top cream frame band (#ECE7DC)
    hudBar.fillStyle(0xece7dc, 1);
    hudBar.fillRect(0, 0, camW, HUD_TOP_BAR_HEIGHT);

    // 2. Elevated matte ivory HUD card (#F6F3EC, 4 px chamfer, +1.5/+2.5 soft shadow)
    drawElevatedHudCard(hudBar, 8, 6, Math.max(80, camW - 16), 48, 0xf6f3ec, 0xd4cec2, 4);

    // 3. Column divider inside card
    hudBar.lineStyle(1, 0xddd6c8, 1);
    hudBar.lineBetween(metrics.dividerX, 13, metrics.dividerX, 47);

    // 4. Recessed Fraunhofer spectral trough under center row 1
    const troughW = Math.max(36, metrics.centerRight - metrics.centerLeft);
    hudBar.fillStyle(0xe6e1d6, 1);
    hudBar.fillRect(metrics.centerLeft, metrics.troughY, troughW, metrics.troughH);
    hudBar.fillStyle(0x262a36, 0.16);
    hudBar.fillRect(metrics.centerLeft, metrics.troughY, troughW, 1);
    hudBar.fillStyle(0xffffff, 0.85);
    hudBar.fillRect(metrics.centerLeft, metrics.troughY + metrics.troughH, troughW, 1);

    // 5. Right sculpted dark slate [≡] Pause button (38x38 inside card)
    drawElevatedHudCard(
      hudBar,
      metrics.pauseX - 19,
      metrics.pauseY - 19,
      38,
      38,
      0x2f3a4d,
      0x1f2733,
      4,
      0x4b5970,
      0.8
    );

    // 6. Bottom-left 45° chamfered Restart [↻] dock + embossed ivory button
    const botFrameY = camH - HUD_BOTTOM_FRAME_HEIGHT;
    const dockTopY = camH - 84;
    const chamferY = camH - 66;
    drawChamferDockPolygon(
      hudBar,
      [
        [0, dockTopY],
        [46, dockTopY],
        [64, chamferY],
        [64, botFrameY],
        [0, botFrameY]
      ],
      0xece7dc,
      2,
      -2,
      { x: 0, y: dockTopY, w: 64, h: 60 }
    );
    hudBar.lineStyle(1, 0xd4cec2, 0.9);
    hudBar.lineBetween(46, dockTopY, 64, chamferY);
    hudBar.lineBetween(64, chamferY, 64, botFrameY);
    hudBar.lineStyle(1, 0xffffff, 0.78);
    hudBar.lineBetween(0, dockTopY + 1, 46, dockTopY + 1);

    drawElevatedHudCard(hudBar, 13, camH - 73, 38, 38, 0xf6f3ec, 0xd4cec2, 4);
  }

  public syncHudTransform(): void {
    const ctx = this.ctx;
    if (!ctx.cameras?.main) return;
    const z = ctx.cameras.main.zoom;
    if (z <= 0) return;
    const inv = 1 / z;
    const offsetX = (ctx.cameras.main.width / 2) * (1 - inv);
    const offsetY = (ctx.cameras.main.height / 2) * (1 - inv);
    if (ctx.hudContainer) {
      ctx.hudContainer.setScale(inv);
      ctx.hudContainer.setPosition(offsetX, offsetY);
    }
    if (ctx.levelCompleteOverlay?.active) {
      ctx.levelCompleteOverlay.setScale?.(inv);
      ctx.levelCompleteOverlay.setPosition?.(offsetX, offsetY);
    }
    if (ctx.pauseModalOverlay?.active) {
      ctx.pauseModalOverlay.setScale?.(inv);
      ctx.pauseModalOverlay.setPosition?.(offsetX, offsetY);
    }
  }

  public repositionOnResize(camW: number, camH: number): void {
    const ctx = this.ctx;
    const metrics = this.getLayoutMetrics(camW);
    this.drawHudBar(camW, camH);

    if (ctx.pauseButtonBg?.active) {
      ctx.pauseButtonBg.setPosition(metrics.pauseX, metrics.pauseY);
    }
    if (ctx.pauseButtonLabel?.active) {
      ctx.pauseButtonLabel.setPosition(metrics.pauseX, metrics.pauseY);
    }
    if (ctx.pauseButtonZone?.active) {
      ctx.pauseButtonZone.setPosition(metrics.pauseX, metrics.pauseY);
    }
    if (ctx.hudEyebrowText?.active) {
      ctx.hudEyebrowText.setPosition(18, 12);
    }
    if (ctx.levelIdentifierText?.active) {
      ctx.levelIdentifierText.setPosition(18, 25);
      ctx.levelIdentifierText.setFontSize?.(metrics.isCompact ? '13px' : '14px');
    }
    if (ctx.timerText?.active) {
      ctx.timerText.setPosition(metrics.centerLeft, 11);
      ctx.timerText.setFontSize?.(metrics.isCompact ? '13.5px' : '15px');
    }
    const chipFont = metrics.isCompact ? '9.5px' : '11px';
    ctx.objectiveClearText?.setFontSize?.(chipFont);
    ctx.objectiveGoldText?.setFontSize?.(chipFont);
    ctx.objectiveChallengeText?.setFontSize?.(chipFont);
    this.layoutObjectiveChips(camW);
    if (ctx.objectiveIconsText?.active) {
      ctx.objectiveIconsText.setPosition(metrics.centerLeft + 56, 12);
    }
    if (ctx.splitDeltaText?.active) {
      ctx.splitDeltaText.setPosition(metrics.centerRight, 33);
    }
    if (ctx.coherenceTierText?.active) {
      ctx.coherenceTierText.setPosition(metrics.centerRight, 33);
    }

    this.updateCoherenceGauge(true, camW, camH);
    this.updateTowerProgressGauge(camW, camH);

    // Bottom-left 45° corner dock Restart [↻]
    const restartX = 32;
    const restartY = camH - 54;
    if (ctx.thumbRestartBg?.active) {
      ctx.thumbRestartBg.setPosition(restartX, restartY);
    }
    if (ctx.thumbRestartLabel?.active) {
      ctx.thumbRestartLabel.setPosition(restartX, restartY);
    }
    if (ctx.thumbRestartZone?.active) {
      ctx.thumbRestartZone.setPosition(restartX, restartY);
    }

    // Bottom-right Contextual Quantum Action [⚡] inside 45° dock
    const qaX = camW - 32;
    const qaY = camH - 54;
    const qaVisible = resolveContextualQuantumAction(ctx) !== 'none';
    this.drawBottomRightActionDock(camW, camH, qaVisible);
    if (ctx.quantumActionBtnBg?.active) {
      ctx.quantumActionBtnBg.setPosition(qaX, qaY);
    }
    if (ctx.quantumActionBtnLabel?.active) {
      ctx.quantumActionBtnLabel.setPosition(qaX, qaY);
    }
    if (ctx.quantumActionBtnZone?.active) {
      ctx.quantumActionBtnZone.setPosition(qaX, qaY);
    }
    const secX = camW - 92;
    const secY = camH - 54;
    if (ctx.quantumSecondaryBtnBg?.active) {
      ctx.quantumSecondaryBtnBg.setPosition(secX, secY);
    }
    if (ctx.quantumSecondaryBtnLabel?.active) {
      ctx.quantumSecondaryBtnLabel.setPosition(secX, secY);
    }
    if (ctx.quantumSecondaryBtnZone?.active) {
      ctx.quantumSecondaryBtnZone.setPosition(secX, secY);
    }

    const pipY = camH - 116;
    ctx.edgePips.forEach((pip, index) => {
      const pipX = 36 + index * 60;
      if (pip.bg.active) pip.bg.setPosition(pipX, pipY);
      if (pip.label.active) pip.label.setPosition(pipX, pipY);
      if (pip.hitArea.active) pip.hitArea.setPosition(pipX, pipY);
    });

    if (ctx.isPaused) {
      renderPauseModalOverlay(ctx, {
        onResume: () => this.setPaused(false),
        onRestart: () => {
          this.setPaused(false);
          if (!ctx.isLevelCompleted && !ctx.isTransitioningLevel) {
            ctx.quickRespawn(undefined, { fullRestart: true });
          }
        },
        onExit: () => this.exitToMenu()
      });
    }

    this.syncHudTransform();
  }

  public updateCoherenceGauge(
    force = false,
    widthOverride?: number,
    heightOverride?: number
  ): void {
    const ctx = this.ctx;
    if (ctx.acceleratorMode) {
      if (ctx.coherenceBarGraphics?.active) {
        ctx.coherenceBarGraphics.clear();
      }
      if (ctx.coherenceTierText?.active) {
        ctx.coherenceTierText.setVisible(false);
      }
      return;
    }

    const value = Math.max(0, Math.min(1, ctx.coherenceSystem?.getValue?.() ?? 0));
    const tier = ctx.coherenceSystem?.getTier?.() ?? 'x1';
    const reducedEffects = isReducedMotionActive(useGameStore.getState().reducedEffects);
    let isMuted = false;
    try {
      isMuted = Boolean(useGameStore.getState?.()?.isMuted);
    } catch {
      isMuted = false;
    }
    const beatEnv = reducedEffects || isMuted ? 0 : beatPulseTracker.getBeatEnvelope();
    const shouldBeatPulse = tier !== 'x1' && beatEnv > 0.05 && !reducedEffects && !isMuted;

    if (force || value === 0 || Math.abs(value - this.displayedCoherence) > 0.45) {
      this.displayedCoherence = value;
    } else {
      this.displayedCoherence += (value - this.displayedCoherence) * 0.22;
    }
    const drawValue = Math.max(0, Math.min(1, this.displayedCoherence));

    if (
      !force &&
      !shouldBeatPulse &&
      Math.abs(drawValue - value) < 0.004 &&
      Math.abs(value - (ctx.lastCoherenceValue ?? -1)) < 0.005 &&
      tier === ctx.lastCoherenceTier
    ) {
      return;
    }

    ctx.lastCoherenceValue = value;
    ctx.lastCoherenceTier = tier;

    const camW = widthOverride ?? ctx.cameras?.main?.width ?? 800;
    const camH = heightOverride ?? ctx.cameras?.main?.height ?? 600;
    const gfx = ctx.coherenceBarGraphics;

    if (gfx?.active) {
      gfx.clear();
      if (camH > HUD_TOP_BAR_HEIGHT) {
        // Section 3.4 & 8.3: Recessed full-width bottom Flow groove inside HUD_BOTTOM_FRAME_HEIGHT
        const trackX = 18;
        const trackW = Math.max(96, camW - 36);
        const trackH = 7;
        const pulseH = shouldBeatPulse ? trackH + 1.5 * beatEnv : trackH;
        const trackY = camH - 15;
        const fillRectOrRounded = (x: number, y: number, w: number, h: number, r: number) => {
          const g = gfx as unknown as {
            fillRoundedRect?: (rx: number, ry: number, rw: number, rh: number, rr: number) => void;
          };
          if (typeof g.fillRoundedRect === 'function') {
            g.fillRoundedRect(x, y, w, h, Math.min(r, h * 0.5, w * 0.5));
          } else {
            gfx.fillRect(x, y, w, h);
          }
        };

        // Crisp 1.5 px white outer catch-light below trough & dark carved slate body (#2F3A4D @ 0.72)
        gfx.fillStyle(0xffffff, 0.88);
        fillRectOrRounded(trackX, trackY + 1, trackW, trackH, 3.5);
        gfx.fillStyle(0x2f3a4d, 0.72);
        fillRectOrRounded(trackX, trackY, trackW, trackH, 3.5);
        gfx.fillStyle(0x1f2733, 0.45);
        gfx.fillRect(trackX + 2, trackY, Math.max(0, trackW - 4), 1.5);

        if (drawValue > 0.01) {
          const fillW = Math.max(6, Math.round(trackW * drawValue));
          const flowColor = tier === 'HYPER' ? 0xd9a13b : 0x52c4d6;
          const fillAlpha = reducedEffects ? 0.65 : tier === 'HYPER' ? 0.96 : 0.92;
          gfx.fillStyle(flowColor, fillAlpha);
          fillRectOrRounded(trackX, trackY - (pulseH - trackH) * 0.5, fillW, pulseH, 3.5);
        }
      }
    }

    if (ctx.coherenceTierText?.active) {
      const showHyper = tier === 'HYPER';
      ctx.coherenceTierText.setVisible(showHyper);
      if (showHyper) {
        ctx.coherenceTierText.setText('HYPER');
        ctx.coherenceTierText.setColor('#D9A13B');
      } else {
        ctx.coherenceTierText.setScale?.(1);
      }
    }
  }

  public updateSpectralBars(timeMs: number): void {
    const ctx = this.ctx;
    const gfx = ctx.spectralBarsGraphics;
    if (!gfx?.active) return;

    if (ctx.acceleratorMode) {
      if (this.lastSpectralStaticKey !== 'accel') {
        this.lastSpectralStaticKey = 'accel';
        gfx.setVisible?.(false);
        gfx.clear();
      }
      return;
    }

    const rawId = ctx.levelData?.symbol || ctx.levelData?.id || 1;
    const z = getElementSpectroscopy(rawId).z;
    const lines = getCalibratedSpectralLines(z);
    if (lines.length === 0) {
      if (this.lastSpectralStaticKey !== 'empty') {
        this.lastSpectralStaticKey = 'empty';
        gfx.clear();
      }
      return;
    }

    const reduced = isReducedMotionActive(useGameStore.getState().reducedEffects);
    let isMuted = false;
    try {
      isMuted = Boolean(useGameStore.getState?.()?.isMuted);
    } catch {
      isMuted = false;
    }

    const collectWave =
      this.spectralWaveUntilMs > timeMs
        ? Math.max(0, Math.min(1, (this.spectralWaveUntilMs - timeMs) / 420))
        : 0;
    const entryElapsed = timeMs - this.spectralWaveStartMs;
    const entryWave =
      isMuted && entryElapsed >= 0 && entryElapsed < 900
        ? Math.sin((entryElapsed / 900) * Math.PI)
        : 0;
    const beatEnv = reduced || isMuted ? 0 : beatPulseTracker.getBeatEnvelope();
    const camW = ctx.cameras?.main?.width ?? 800;

    const isStatic = reduced || (isMuted && entryWave === 0 && collectWave === 0);
    if (isStatic) {
      const staticKey = `${z}:${camW}:${reduced ? 1 : 0}:${isMuted ? 1 : 0}`;
      if (this.lastSpectralStaticKey === staticKey) return;
      this.lastSpectralStaticKey = staticKey;
    } else {
      this.lastSpectralStaticKey = '';
    }

    gfx.setVisible?.(true);
    gfx.clear();

    const metrics = this.getLayoutMetrics(camW);
    const barW = 2.5;
    const spanLeft = metrics.centerLeft + 6;
    const spanRight = Math.max(spanLeft + 24, metrics.centerRight - 6);
    const spanW = Math.max(12, spanRight - spanLeft - barW);
    const baseH = Math.max(7, metrics.troughH - 2);
    const centerY = metrics.troughY + metrics.troughH / 2;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      let deltaH = 0;
      if (!reduced) {
        if (isMuted) {
          deltaH =
            entryWave * Math.max(0.2, Math.sin(entryElapsed * 0.015 + i * 1.1) * 0.5 + 0.5) * 1.5;
        } else {
          const waveMask = Math.sin(i * 1.15 + timeMs * 0.008) * 0.3 + 0.7;
          deltaH = Math.min(2.5, (beatEnv * 0.7 + collectWave * 0.8) * waveMask * 2.5);
        }
      }
      const h = baseH + deltaH;
      const ratio = Number.isFinite(line.position)
        ? Math.max(0, Math.min(1, line.position))
        : (i + 0.5) / Math.max(1, lines.length);
      const x = Math.round((spanLeft + ratio * spanW) * 2) / 2;
      gfx.fillStyle(hexToNumber(line.color), 0.94);
      gfx.fillRect(x, centerY - h / 2, barW, h);
    }
  }

  public updateTowerProgressGauge(widthOverride?: number, heightOverride?: number): void {
    const ctx = this.ctx;
    const gfx = ctx.towerProgressGraphics;
    if (!gfx?.active) return;

    const isTower = !ctx.acceleratorMode && ctx.levelData?.roomCameraMode === 'tower';
    if (!isTower) {
      if (this.lastTowerGaugeKey !== 'hidden') {
        this.lastTowerGaugeKey = 'hidden';
        gfx.setVisible(false);
        gfx.clear();
      }
      return;
    }

    const camW = widthOverride ?? ctx.cameras?.main?.width ?? 800;
    const camH = heightOverride ?? ctx.cameras?.main?.height ?? 600;
    const levelH = Math.max(1, ctx.levelData.height || 1);
    const hero = ctx.heroes.find((h) => h.isFocused && h.active) || ctx.heroes[0];
    const heroYQuantized = hero?.active ? Math.round(hero.y) : -1;
    const towerKey = `${ctx.levelData.id}:${camW}:${camH}:${ctx.activeCheckpointIndex}:${heroYQuantized}`;
    if (this.lastTowerGaugeKey === towerKey) return;
    this.lastTowerGaugeKey = towerKey;

    gfx.setVisible(true);
    gfx.clear();

    const trackX = Math.max(4, camW - 7);
    const topY = HUD_TOP_BAR_HEIGHT + 12;
    const bottomY = Math.max(topY + 40, camH - 96);
    const trackH = bottomY - topY;
    const mapY = (worldY: number) => topY + Math.max(0, Math.min(1, worldY / levelH)) * trackH;

    // Discrete 3px vertical track
    gfx.fillStyle(0x334155, 0.45);
    gfx.fillRect(trackX, topY, 3, trackH);

    // Door / portal marker (ochre)
    if (ctx.levelData.door) {
      const doorY = mapY(ctx.levelData.door.y);
      gfx.fillStyle(0xd9a13b, 0.95);
      gfx.fillRect(trackX - 2, doorY - 2, 7, 4);
    }

    // Checkpoint markers (slate-cyan / sage if active)
    const checkpoints = ctx.levelData.checkpoints ?? [];
    checkpoints.forEach((cp, idx) => {
      const cpY = mapY(cp.y);
      const isActive = ctx.activeCheckpointIndex === idx;
      gfx.fillStyle(isActive ? 0x2e8b6e : 0x52c4d6, 0.9);
      gfx.fillRect(trackX - 1, cpY - 1, 5, 3);
    });

    // Current focused hero height marker
    if (hero?.active) {
      const heroY = mapY(hero.y);
      gfx.fillStyle(0x2f3a4d, 1);
      gfx.fillCircle(trackX + 1.5, heroY, 4.2);
      gfx.fillStyle(0x52c4d6, 1);
      gfx.fillCircle(trackX + 1.5, heroY, 2.8);
    }
  }

  public updateTimerAndIndicators(): void {
    const ctx = this.ctx;
    const camW = ctx.cameras?.main?.width ?? 800;
    const camH = ctx.cameras?.main?.height ?? 600;

    if (ctx.timerText) {
      const nextTimerStr = formatHudChrono(ctx.dilatedElapsedMs);
      if (nextTimerStr !== ctx.lastTimerString) {
        ctx.lastTimerString = nextTimerStr;
        ctx.timerText.setText(nextTimerStr);
      }
      const nextTimerColor = ctx.isTimeDilationActive ? '#2B9EB3' : '#1F2733';
      if (nextTimerColor !== ctx.lastTimerColor) {
        ctx.lastTimerColor = nextTimerColor;
        ctx.timerText.setColor(nextTimerColor);
      }
    }

    const resolvedActions = resolveQuantumActions(ctx);
    const action = resolvedActions.primary;
    const showAction = action !== 'none';
    if (this.lastActionVisible !== showAction) {
      this.drawBottomRightActionDock(camW, camH, showAction);
    }
    if (ctx.quantumActionBtnBg?.active) {
      ctx.quantumActionBtnBg.setVisible(showAction);
    }
    if (ctx.quantumActionBtnLabel?.active) {
      ctx.quantumActionBtnLabel.setVisible(showAction);
      const nextGlyph = QUANTUM_ACTION_GLYPHS[action];
      if (ctx.quantumActionBtnLabel.text !== nextGlyph) {
        ctx.quantumActionBtnLabel.setText(nextGlyph);
      }
    }
    if (ctx.quantumActionBtnZone?.active) {
      ctx.quantumActionBtnZone.setVisible(showAction);
    }

    const secAction = resolvedActions.secondary;
    const showSec = secAction !== null;
    if (ctx.quantumSecondaryBtnBg?.active) {
      ctx.quantumSecondaryBtnBg.setVisible(showSec);
    }
    if (ctx.quantumSecondaryBtnLabel?.active) {
      ctx.quantumSecondaryBtnLabel.setVisible(showSec);
      const nextSecGlyph = secAction ? QUANTUM_ACTION_GLYPHS[secAction] : '';
      if (ctx.quantumSecondaryBtnLabel.text !== nextSecGlyph) {
        ctx.quantumSecondaryBtnLabel.setText(nextSecGlyph);
      }
    }
    if (ctx.quantumSecondaryBtnZone?.active) {
      ctx.quantumSecondaryBtnZone.setVisible(showSec);
    }

    const objBadges = getObjectiveBadgeStates(ctx, camW < 350);
    const objSig = `${objBadges.clear.label}|${objBadges.clear.color}|${objBadges.gold.label}|${objBadges.gold.color}|${objBadges.challenge.label}|${objBadges.challenge.color}`;
    if (objSig !== this.lastObjectiveSignature) {
      this.lastObjectiveSignature = objSig;
      this.layoutObjectiveChips(camW);
    }

    if (ctx.objectiveIconsText?.active) {
      const nextObj = formatObjectiveIcons(ctx);
      if (ctx.objectiveIconsText.text !== nextObj.text) {
        ctx.objectiveIconsText.setText(nextObj.text);
      }
      ctx.objectiveIconsText.setColor(nextObj.color);
    }

    this.updateCoherenceGauge();
    this.updateTowerProgressGauge();

    const nowMs = ctx.time?.now ?? Date.now();
    this.updateSpectralBars(nowMs);

    const reducedEffects = isReducedMotionActive(useGameStore.getState().reducedEffects);
    if (ctx.coherenceTierText?.active && ctx.lastCoherenceTier === 'HYPER') {
      if (reducedEffects) {
        ctx.coherenceTierText.setScale?.(1);
      } else {
        const pulse = 1 + 0.1 * Math.sin(nowMs * 0.012);
        ctx.coherenceTierText.setScale?.(pulse);
      }
    }
  }

  public updateThumbRibbon(nowOverride?: number): void {
    const ctx = this.ctx;
    if (!ctx.thumbRibbonGraphics) return;
    const g = ctx.thumbRibbonGraphics;
    g.clear();
    if (isReducedMotionActive(useGameStore.getState().reducedEffects)) return;

    const tc = ctx.touchController;
    const now =
      nowOverride ?? ctx.time?.now ?? (typeof performance !== 'undefined' ? performance.now() : 0);
    const fadeAge = tc.isPointerDown ? 0 : Math.max(0, now - tc.lastReleaseAtMs);
    const fadeAlpha = tc.isPointerDown ? 1 : Math.max(0, 1 - fadeAge / 120);

    if (fadeAlpha > 0.02) {
      const ax = tc.anchorX;
      const ay = tc.anchorY;
      const px = tc.isPointerDown ? tc.pointerX : tc.lastReleaseX;
      const py = tc.isPointerDown ? tc.pointerY : tc.lastReleaseY;
      g.lineStyle(2, 0x2f3a4d, 0.22 * fadeAlpha);
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(px, py);
      g.strokePath();
      g.fillStyle(0x52c4d6, 0.28 * fadeAlpha);
      g.fillCircle(ax, ay, 4);
      g.lineStyle(1.5, 0x2f3a4d, 0.28 * fadeAlpha);
      g.strokeCircle(px, py, 7 + (1 - fadeAlpha) * 6);
    }

    const upAge = now - tc.lastFlickUpAtMs;
    if (upAge >= 0 && upAge < 160) {
      const t = upAge / 160;
      g.lineStyle(2 * (1 - t * 0.5), 0x52c4d6, (1 - t) * 0.65);
      g.strokeCircle(
        tc.lastFlickUpX ?? tc.lastFlickX,
        tc.lastFlickUpY ?? tc.lastFlickY,
        8 + t * 20
      );
    }
    const downAge = now - tc.lastFlickDownAtMs;
    if (downAge >= 0 && downAge < 160) {
      const t = downAge / 160;
      g.lineStyle(2 * (1 - t * 0.5), 0xd9a13b, (1 - t) * 0.72);
      g.strokeCircle(
        tc.lastFlickDownX ?? tc.lastFlickX,
        tc.lastFlickDownY ?? tc.lastFlickY,
        8 + t * 20
      );
    }
  }

  public showLevelTitle(): void {
    renderLevelTitle(this.ctx);
  }

  public showRetroToast(message: string): void {
    renderRetroToast(this.ctx, message);
  }

  public showLevelCompleteOverlay(
    elapsedMs: number,
    bestMs: number,
    prevBestMs: number,
    nextLevelNumber: number | null,
    medal: IsotopeMedal = 'bronze',
    challengeCleared?: boolean
  ): void {
    renderLevelCompleteOverlay(
      this.ctx,
      elapsedMs,
      bestMs,
      prevBestMs,
      nextLevelNumber,
      medal,
      challengeCleared
    );
  }
}
