import type Phaser from 'phaser';
import { beatPulseTracker, isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { soundManager } from '../../audio/SoundManager';
import { getCalibratedSpectralLines, getElementSpectroscopy } from '../../data/spectroscopy';
import {
  QUANTUM_ACTION_GLYPHS,
  resolveContextualQuantumAction
} from '../../mechanics/contextualQuantumAction';
import { push } from '../../shims/navigation';
import { useGameStore } from '../../store';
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

export const HUD_TOP_BAR_HEIGHT = 44;

export function formatHudChrono(ms: number): string {
  const safeMs = Number.isFinite(ms) && ms > 0 ? ms : 0;
  const seconds = (safeMs / 1000).toFixed(2);
  return `${seconds.padStart(5, '0')}s`;
}

export function formatLevelIdentifier(ctx: GameSceneContext): string {
  const symbol = ctx.levelData?.symbol || '?';
  const rawId = String(ctx.levelData?.id ?? '');
  if (rawId.startsWith('daily:')) {
    return `DAILY · ${symbol}`;
  }
  const numericZ = Number.parseInt(rawId, 10);
  if (!Number.isNaN(numericZ) && String(numericZ) === rawId) {
    return `${symbol} · Z=${numericZ}`;
  }
  return `${symbol} · ${rawId || 'LAB'}`;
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
      ? '#fbbf24'
      : hasLegacyChallenge
        ? '#00e5ff'
        : hasClear
          ? '#34d399'
          : '#64748b';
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
    ? '#ef4444'
    : hasGold
      ? '#fbbf24'
      : challengeCleared || liveStatus === 'active'
        ? '#00e5ff'
        : hasClear
          ? '#34d399'
          : '#64748b';
  return {
    text: `${clearIcon} ${goldIcon} ${challengeIcon}`,
    color
  };
}

/**
 * Manages the minimal mobile-first portrait HUD (`44px` top bar), Pause Modal `[≡]`,
 * Thumb Zone controls (`[↻]` bottom-left, `[⚡]` bottom-right), diegetic coherence
 * screen-edge borders, vertical tower progress gauge, clone edge pips, and overlays.
 */
export class HudController {
  private displayedCoherence = 0;
  private spectralWaveStartMs = 0;
  private spectralWaveUntilMs = 0;

  constructor(private readonly ctx: GameSceneContext) {}

  public triggerSpectralWave(nowMs: number): void {
    this.spectralWaveUntilMs = Math.max(this.spectralWaveUntilMs, nowMs + 420);
  }

  public notifyLevelStart(nowMs: number): void {
    this.spectralWaveStartMs = nowMs;
    this.spectralWaveUntilMs = nowMs + 900;
    this.displayedCoherence = 0;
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
    const isCompact = camW < 460;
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
    this.drawHudBar(camW);
    ctx.hudContainer.add(hudBar);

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

    // Top-left: 44x44 Pause Modal button [≡]
    const pauseBg = ctx.add.rectangle(22, 22, 44, 44, 0x0f172a, 0.9);
    pauseBg.setStrokeStyle?.(1, 0x334155, 0.9);
    pauseBg.setScrollFactor?.(0);
    const pauseLabel = ctx.add.text(22, 22, '≡', {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '24px',
      color: '#f8fafc'
    });
    pauseLabel.setOrigin(0.5);
    pauseLabel.setScrollFactor?.(0);
    const pauseZone = ctx.add.zone(22, 22, 44, 44);
    pauseZone.setScrollFactor?.(0);
    pauseZone.setInteractive({ useHandCursor: true });
    pauseZone.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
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

    // Top-center: Compact level identifier (H · Z=1) + 3 micro-objective icons (● ★ ◆)
    const levelIdText = ctx.add.text(camW / 2, 5, formatLevelIdentifier(ctx), {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: isCompact ? '13px' : '15px',
      color: '#e2e8f0',
      align: 'center'
    });
    levelIdText.setOrigin(0.5, 0);
    levelIdText.setScrollFactor?.(0);
    levelIdText.setVisible(!hideTopHud);
    ctx.levelIdentifierText = levelIdText;
    ctx.hudContainer.add(levelIdText);

    const objState = formatObjectiveIcons(ctx);
    const objText = ctx.add.text(camW / 2, 24, objState.text, {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: isCompact ? '12px' : '13px',
      color: objState.color,
      align: 'center'
    });
    objText.setOrigin(0.5, 0);
    objText.setScrollFactor?.(0);
    objText.setVisible(!hideTopHud);
    ctx.objectiveIconsText = objText;
    ctx.hudContainer.add(objText);

    // Top-right: Chrono (00.00s) + live Split Delta + HYPER micro-badge
    ctx.timerText = ctx.add.text(camW - 10, 4, '00.00s', {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: isCompact ? '16px' : '18px',
      color: '#ffffff'
    });
    ctx.timerText.setOrigin(1, 0);
    ctx.timerText.setScrollFactor?.(0);
    ctx.timerText.setVisible(!hideTopHud);
    ctx.hudContainer.add(ctx.timerText);

    const initialActiveDuel = useGameStore.getState().activeDuel;
    const currentMode =
      useGameStore.getState().ghostMode ?? (useGameStore.getState().ghostEnabled ? 'swarm' : 'off');
    ctx.splitDeltaText = ctx.add.text(camW - 10, 24, '--', {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: isCompact ? '12px' : '13px',
      color: '#94a3b8'
    });
    ctx.splitDeltaText.setOrigin(1, 0);
    ctx.splitDeltaText.setScrollFactor?.(0);
    ctx.splitDeltaText.setVisible(
      !hideTopHud &&
        (Boolean(initialActiveDuel?.ghostTrajectory) || currentMode !== 'off') &&
        ctx.ghostFrames.length > 0
    );
    ctx.hudContainer.add(ctx.splitDeltaText);

    const hyperX = isCompact ? camW - 84 : camW - 96;
    ctx.coherenceTierText = ctx.add.text(hyperX, 6, 'HYPER', {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: isCompact ? '11px' : '12px',
      color: '#fbbf24'
    });
    ctx.coherenceTierText.setOrigin(1, 0);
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
      this.updateCoherenceGauge(true);
    });

    // Bottom-left Thumb Zone (52x52px, alpha: 0.45): Full Restart [↻]
    const restartX = 38;
    const restartY = camH - 38;
    const thumbRestartBg = ctx.add.rectangle(restartX, restartY, 52, 52, 0x0b0f19, 0.45);
    thumbRestartBg.setStrokeStyle?.(1.5, 0xfbbf24, 0.45);
    thumbRestartBg.setAlpha(0.45);
    thumbRestartBg.setScrollFactor?.(0);
    const thumbRestartLabel = ctx.add.text(restartX, restartY, '↻', {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '26px',
      color: '#fbbf24'
    });
    thumbRestartLabel.setOrigin(0.5);
    thumbRestartLabel.setAlpha(0.45);
    thumbRestartLabel.setScrollFactor?.(0);
    const thumbRestartZone = ctx.add.zone(restartX, restartY, 52, 52);
    thumbRestartZone.setScrollFactor?.(0);
    thumbRestartZone.setInteractive({ useHandCursor: true });
    thumbRestartZone.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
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

    // Bottom-right Thumb Zone (64x64px): Contextual Quantum Action [⚡], hidden when 'none'
    const qaX = camW - 44;
    const qaY = camH - 44;
    const initialAction = resolveContextualQuantumAction(ctx);
    const qaVisible = initialAction !== 'none';
    const qaBg = ctx.add.rectangle(qaX, qaY, 64, 64, 0x083344, 0.88);
    qaBg.setStrokeStyle?.(2, 0x00e5ff, 0.95);
    qaBg.setScrollFactor?.(0);
    const qaLabel = ctx.add.text(qaX, qaY, QUANTUM_ACTION_GLYPHS[initialAction], {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '28px',
      color: '#00e5ff'
    });
    qaLabel.setOrigin(0.5);
    qaLabel.setScrollFactor?.(0);
    const qaZone = ctx.add.zone(qaX, qaY, 64, 64);
    qaZone.setScrollFactor?.(0);
    qaZone.setInteractive({ useHandCursor: true });
    qaZone.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        if (!ctx.isPaused && !ctx.isLevelCompleted && !ctx.isTransitioningLevel) {
          ctx.triggerQuantumAction?.();
        }
      }
    );
    qaBg.setVisible(qaVisible);
    qaLabel.setVisible(qaVisible);
    qaZone.setVisible(qaVisible);
    ctx.quantumActionBtnBg = qaBg;
    ctx.quantumActionBtnLabel = qaLabel;
    ctx.quantumActionBtnZone = qaZone;
    ctx.hudContainer.add(qaBg);
    ctx.hudContainer.add(qaLabel);
    ctx.hudContainer.add(qaZone);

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
    const pipY = camH - 104;
    const subscripts = ['ψ₁', 'ψ₂', 'ψ₃'];

    ctx.heroes.slice(0, 3).forEach((hero, index) => {
      const pipX = 40 + index * 70;
      const isFocused = hero.isFocused;
      const bg = ctx.add.rectangle(
        pipX,
        pipY,
        64,
        64,
        isFocused ? 0x083344 : 0x0b0f19,
        isFocused ? 0.85 : 0.45
      );
      bg.setStrokeStyle?.(2, isFocused ? 0x00e5ff : 0x64748b, isFocused ? 0.95 : 0.5);

      const label = ctx.add.text(pipX, pipY, subscripts[index] ?? `ψ${index + 1}`, {
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: '24px',
        color: isFocused ? '#00e5ff' : '#94a3b8'
      });
      label.setOrigin(0.5);

      const hitArea = ctx.add.zone(pipX, pipY, 64, 64);
      hitArea.setInteractive({ useHandCursor: true });
      hitArea.on(
        'pointerdown',
        (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
          ctx.uiPointerConsumed = true;
          ev?.stopPropagation?.();
          ctx.switchFocusTo(hero);
        }
      );

      ctx.hudContainer?.add(bg);
      ctx.hudContainer?.add(label);
      ctx.hudContainer?.add(hitArea);
      ctx.edgePips.push({ bg, label, hitArea });
    });
  }

  public drawHudBar(camW: number): void {
    const hudBar = this.ctx.hudBarGraphics;
    if (!hudBar || !hudBar.active) return;
    hudBar.clear();
    if (this.ctx.acceleratorMode) return;
    hudBar.fillStyle(0x0b0f19, 1);
    hudBar.fillRect(0, 0, camW, HUD_TOP_BAR_HEIGHT);
    hudBar.lineStyle(1, 0x334155, 0.9);
    hudBar.lineBetween(0, HUD_TOP_BAR_HEIGHT, camW, HUD_TOP_BAR_HEIGHT);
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
    const isCompact = camW < 460;
    this.drawHudBar(camW);

    if (ctx.levelIdentifierText?.active) {
      ctx.levelIdentifierText.setPosition(camW / 2, 5);
      ctx.levelIdentifierText.setFontSize?.(isCompact ? '13px' : '15px');
    }
    if (ctx.objectiveIconsText?.active) {
      ctx.objectiveIconsText.setPosition(camW / 2, 24);
      ctx.objectiveIconsText.setFontSize?.(isCompact ? '12px' : '13px');
    }
    if (ctx.timerText?.active) {
      ctx.timerText.setPosition(camW - 10, 4);
      ctx.timerText.setFontSize?.(isCompact ? '16px' : '18px');
    }
    if (ctx.splitDeltaText?.active) {
      ctx.splitDeltaText.setPosition(camW - 10, 24);
      ctx.splitDeltaText.setFontSize?.(isCompact ? '12px' : '13px');
    }
    if (ctx.coherenceTierText?.active) {
      ctx.coherenceTierText.setPosition(isCompact ? camW - 84 : camW - 96, 6);
      ctx.coherenceTierText.setFontSize?.(isCompact ? '11px' : '12px');
    }

    this.updateCoherenceGauge(true, camW, camH);
    this.updateTowerProgressGauge(camW, camH);

    // Bottom-left 52x52 Full Restart [↻]
    const restartX = 38;
    const restartY = camH - 38;
    if (ctx.thumbRestartBg?.active) {
      ctx.thumbRestartBg.setPosition(restartX, restartY);
    }
    if (ctx.thumbRestartLabel?.active) {
      ctx.thumbRestartLabel.setPosition(restartX, restartY);
    }
    if (ctx.thumbRestartZone?.active) {
      ctx.thumbRestartZone.setPosition(restartX, restartY);
    }

    // Bottom-right 64x64 Contextual Quantum Action [⚡]
    const qaX = camW - 44;
    const qaY = camH - 44;
    if (ctx.quantumActionBtnBg?.active) {
      ctx.quantumActionBtnBg.setPosition(qaX, qaY);
    }
    if (ctx.quantumActionBtnLabel?.active) {
      ctx.quantumActionBtnLabel.setPosition(qaX, qaY);
    }
    if (ctx.quantumActionBtnZone?.active) {
      ctx.quantumActionBtnZone.setPosition(qaX, qaY);
    }

    const pipY = camH - 104;
    ctx.edgePips.forEach((pip, index) => {
      const pipX = 40 + index * 70;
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
        // Section 3.4 & 8.3: Recessed bottom Flow groove with 4 -> 5.5 px beat pulse from x2 upward
        const trackW = Math.min(220, Math.max(96, camW - 180));
        const trackH = 4;
        const pulseH = shouldBeatPulse ? trackH + 1.5 * beatEnv : trackH;
        const trackX = Math.round((camW - trackW) / 2);
        const trackY = camH - 18;

        gfx.fillStyle(0x262a36, 0.14);
        gfx.fillRect(trackX, trackY, trackW, trackH);
        gfx.fillStyle(0xffffff, 0.65);
        gfx.fillRect(trackX, trackY + trackH, trackW, 1);

        if (drawValue > 0.01) {
          const fillW = Math.max(4, Math.round(trackW * drawValue));
          const flowColor = tier === 'HYPER' ? 0xd9a13b : 0x52c4d6;
          const fillAlpha = reducedEffects ? 0.65 : tier === 'HYPER' ? 0.96 : 0.88;
          gfx.fillStyle(flowColor, fillAlpha);
          gfx.fillRect(trackX, trackY - (pulseH - trackH) * 0.5, fillW, pulseH);
        }
      }
    }

    if (ctx.coherenceTierText?.active) {
      const showHyper = tier === 'HYPER';
      ctx.coherenceTierText.setVisible(showHyper);
      if (showHyper) {
        ctx.coherenceTierText.setText('HYPER');
        ctx.coherenceTierText.setColor('#fbbf24');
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
      gfx.setVisible?.(false);
      gfx.clear();
      return;
    }

    gfx.setVisible?.(true);
    gfx.clear();

    const rawId = ctx.levelData?.symbol || ctx.levelData?.id || 1;
    const z = getElementSpectroscopy(rawId).z;
    const lines = getCalibratedSpectralLines(z).slice(0, 4);
    if (lines.length === 0) return;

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

    const barW = 2.5;
    const startX = 56;
    const centerY = HUD_TOP_BAR_HEIGHT / 2;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      let deltaH = 0;
      if (!reduced) {
        if (isMuted) {
          deltaH =
            entryWave * Math.max(0.2, Math.sin(entryElapsed * 0.015 + i * 1.1) * 0.5 + 0.5) * 1.5;
        } else {
          const waveMask = Math.sin(i * 1.15 + timeMs * 0.008) * 0.3 + 0.7;
          deltaH = Math.min(3, (beatEnv * 0.8 + collectWave * 0.9) * waveMask * 3);
        }
      }
      const h = 14 + deltaH;
      const x = startX + i * 7;
      gfx.fillStyle(hexToNumber(line.color), 0.92);
      gfx.fillRect(x, centerY - h / 2, barW, h);
    }
  }

  public updateTowerProgressGauge(widthOverride?: number, heightOverride?: number): void {
    const ctx = this.ctx;
    const gfx = ctx.towerProgressGraphics;
    if (!gfx?.active) return;

    const isTower = !ctx.acceleratorMode && ctx.levelData?.roomCameraMode === 'tower';
    gfx.setVisible(isTower);
    gfx.clear();
    if (!isTower) return;

    const camW = widthOverride ?? ctx.cameras?.main?.width ?? 800;
    const camH = heightOverride ?? ctx.cameras?.main?.height ?? 600;
    const levelH = Math.max(1, ctx.levelData.height || 1);

    const trackX = Math.max(4, camW - 7);
    const topY = HUD_TOP_BAR_HEIGHT + 12;
    const bottomY = Math.max(topY + 40, camH - 96);
    const trackH = bottomY - topY;
    const mapY = (worldY: number) => topY + Math.max(0, Math.min(1, worldY / levelH)) * trackH;

    // Discrete 3px vertical track
    gfx.fillStyle(0x334155, 0.45);
    gfx.fillRect(trackX, topY, 3, trackH);

    // Door / portal marker (gold)
    if (ctx.levelData.door) {
      const doorY = mapY(ctx.levelData.door.y);
      gfx.fillStyle(0xfbbf24, 0.95);
      gfx.fillRect(trackX - 2, doorY - 2, 7, 4);
    }

    // Checkpoint markers (cyan / emerald if active)
    const checkpoints = ctx.levelData.checkpoints ?? [];
    checkpoints.forEach((cp, idx) => {
      const cpY = mapY(cp.y);
      const isActive = ctx.activeCheckpointIndex === idx;
      gfx.fillStyle(isActive ? 0x34d399 : 0x38bdf8, 0.9);
      gfx.fillRect(trackX - 1, cpY - 1, 5, 3);
    });

    // Current focused hero height marker
    const hero = ctx.heroes.find((h) => h.isFocused && h.active) || ctx.heroes[0];
    if (hero?.active) {
      const heroY = mapY(hero.y);
      gfx.fillStyle(0x00e5ff, 1);
      gfx.fillCircle(trackX + 1.5, heroY, 3.5);
    }
  }

  public updateTimerAndIndicators(): void {
    const ctx = this.ctx;
    if (ctx.timerText) {
      const nextTimerStr = formatHudChrono(ctx.dilatedElapsedMs);
      if (nextTimerStr !== ctx.lastTimerString) {
        ctx.lastTimerString = nextTimerStr;
        ctx.timerText.setText(nextTimerStr);
      }
      const nextTimerColor = ctx.isTimeDilationActive ? '#22d3ee' : '#ffffff';
      if (nextTimerColor !== ctx.lastTimerColor) {
        ctx.lastTimerColor = nextTimerColor;
        ctx.timerText.setColor(nextTimerColor);
      }
    }

    const action = resolveContextualQuantumAction(ctx);
    const showAction = action !== 'none';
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

  public updateThumbRibbon(): void {
    const ctx = this.ctx;
    if (!ctx.thumbRibbonGraphics) return;
    ctx.thumbRibbonGraphics.clear();
    if (ctx.touchController.isPointerDown && !useGameStore.getState().reducedEffects) {
      const ax = ctx.touchController.anchorX;
      const ay = ctx.touchController.anchorY;
      const px = ctx.touchController.pointerX;
      const py = ctx.touchController.pointerY;
      ctx.thumbRibbonGraphics.lineStyle(2, 0x00e5ff, 0.22);
      ctx.thumbRibbonGraphics.beginPath();
      ctx.thumbRibbonGraphics.moveTo(ax, ay);
      ctx.thumbRibbonGraphics.lineTo(px, py);
      ctx.thumbRibbonGraphics.strokePath();
      ctx.thumbRibbonGraphics.fillStyle(0x00e5ff, 0.22);
      ctx.thumbRibbonGraphics.fillCircle(ax, ay, 4);
      ctx.thumbRibbonGraphics.strokeCircle(px, py, 7);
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
