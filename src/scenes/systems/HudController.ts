import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { soundManager } from '../../audio/SoundManager';
import { getNarrativeForLevel } from '../../data/cosmicNarrative';
import { getLocalizedElementName } from '../../data/elementNamesFr';
import { getLevelMetadata } from '../../data/levels';
import { getCalibratedSpectralLines, getElementSpectroscopy } from '../../data/spectroscopy';
import { resolveQuantumActions } from '../../mechanics/contextualQuantumAction';
import { push } from '../../shims/navigation';
import { useGameStore } from '../../store';
import { type LevelDiagramKind, useHudStore } from '../../store/hudBridge';
import { hapticFeedback } from '../../tools/HapticFeedback';
import { formatDuelSeconds } from '../../tools/levelCodec';
import type { IsotopeMedal } from '../../types';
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
    return { text: `${clearIcon} ${goldIcon} ${challengeIcon}`, color };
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
  return { text: `${clearIcon} ${goldIcon} ${challengeIcon}`, color };
}

/**
 * Retina React HUD bridge & lightweight diegetic Phaser overlay controller.
 * Drives `useHudStore` (throttled ~16 Hz for timer/coherence), manages `betaPipCamera`
 * visibility on Pause/Victory, and keeps only diegetic world-coupled visuals
 * (thumb ribbon, tower progress gauge, clone edge pips) inside Phaser.
 */
export class HudController {
  private spectralWaveStartMs = 0;
  private spectralWaveUntilMs = 0;
  private lastTowerGaugeKey = '';
  private lastHudPushAtMs = Number.NEGATIVE_INFINITY;
  private lastHudSignature = '';

  constructor(private readonly ctx: GameSceneContext) {}

  private getRenderDpr(): number {
    const reg = (this.ctx as unknown as { registry?: { get?: (k: string) => unknown } }).registry;
    const raw = Number(reg?.get?.('renderDpr'));
    return Number.isFinite(raw) && raw > 0 ? raw : 1;
  }

  public triggerSpectralWave(nowMs: number): void {
    this.spectralWaveUntilMs = Math.max(this.spectralWaveUntilMs, nowMs + 420);
  }

  public notifyLevelStart(nowMs: number): void {
    this.spectralWaveStartMs = nowMs;
    this.spectralWaveUntilMs = nowMs + 900;
    this.lastHudPushAtMs = Number.NEGATIVE_INFINITY;
    this.lastHudSignature = '';
    this.lastTowerGaugeKey = '';
  }

  private setBetaPipVisible(visible: boolean): void {
    const ctx = this.ctx;
    ctx.betaPipCamera?.setVisible?.(visible);
    ctx.betaPipFrameGraphics?.setVisible?.(visible);
    ctx.betaPipLabel?.setVisible?.(visible);
  }

  private exitToRoute(route: string): void {
    const ctx = this.ctx;
    this.setPaused(false);
    useHudStore.getState().reset();
    soundManager.stopBgm();
    useGameStore.getState().setSharedLevel(null);
    try {
      ctx.game.destroy(true);
    } catch {
      // safe
    }
    window.game = null;
    push(route);
  }

  private exitToMenu(): void {
    const rawId = String(this.ctx.levelData?.id ?? '');
    const isQuantumModeLevel = /^(?:chrono|schrodinger|accelerator)-/i.test(rawId);
    this.exitToRoute(isQuantumModeLevel ? '/accelerator' : '/');
  }

  private registerCallbacks(): void {
    const ctx = this.ctx;
    useHudStore.getState().setCallbacks({
      onPause: () => this.setPaused(true),
      onResume: () => this.setPaused(false),
      onRestart: () => {
        this.setPaused(false);
        if (!ctx.isLevelCompleted && !ctx.isTransitioningLevel) {
          ctx.quickRespawn();
        }
      },
      onFullRestart: () => {
        this.setPaused(false);
        useHudStore.getState().clearOverlays();
        if (ctx.isLevelCompleted || ctx.isTransitioningLevel) {
          ctx.isLevelCompleted = false;
          ctx.isTransitioningLevel = false;
        }
        ctx.quickRespawn(undefined, { fullRestart: true });
      },
      onContextualAction: () => {
        soundManager.playUiClick('press');
        hapticFeedback.triggerUiTap();
        ctx.triggerQuantumAction?.();
      },
      onSecondaryAction: () => {
        soundManager.playUiClick('press');
        hapticFeedback.triggerUiTap();
        ctx.triggerSecondaryQuantumAction?.();
      },
      onNextLevel: () => {
        const nextLevelNumber = useHudStore.getState().victory?.nextLevelNumber;
        useHudStore.getState().clearOverlays();
        soundManager.playUiClick('press');
        hapticFeedback.triggerUiTap();
        if (nextLevelNumber !== null && nextLevelNumber !== undefined) {
          const store = useGameStore.getState();
          store.setSharedLevel(null);
          store.updateCurrentLevel(nextLevelNumber);
          if (
            typeof ctx.advanceToNextLevel === 'function' &&
            (ctx.isLevelCompleted || ctx.canAdvanceLevel)
          ) {
            ctx.nextLevelNumberPending = nextLevelNumber;
            ctx.isTransitioningLevel = false;
            ctx.advanceToNextLevel();
            return;
          }
          ctx.isLevelCompleted = false;
          ctx.isTransitioningLevel = false;
          ctx.scene?.restart?.();
        } else {
          this.exitToRoute('/levels');
        }
      },
      onExitToLevels: () => this.exitToRoute('/levels'),
      onExitToMenu: () => this.exitToMenu(),
      onCycleGhost: () => {
        const state = useGameStore.getState();
        const mode = state.ghostMode ?? (state.ghostEnabled ? 'swarm' : 'off');
        this.showRetroToast(mode.toUpperCase());
      },
      onCycleSkin: () => {
        for (const h of ctx.heroes ?? []) {
          (h as unknown as { refreshVisuals?: () => void }).refreshVisuals?.();
        }
      }
    });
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
      this.setBetaPipVisible(false);
    } else {
      const pauseDelta = Math.max(0, now - (ctx.pauseStartedAtMs ?? now));
      if (ctx.timerStarted) {
        ctx.startTime += pauseDelta;
      }
      if (ctx.isTimeDilationActive) {
        ctx.timeDilationUntil += pauseDelta;
      }
      ctx.pauseStartedAtMs = 0;
      ctx.physics?.world?.resume?.();
      if (!ctx.isLevelCompleted) {
        this.setBetaPipVisible(true);
      }
    }

    useHudStore.getState().updateSnapshot({ isPaused: paused });
  }

  public togglePause(): void {
    this.setPaused(!this.ctx.isPaused);
  }

  public createHUD(): void {
    const ctx = this.ctx;
    const hideTopHud = Boolean(ctx.acceleratorMode);

    ctx.hudContainer = ctx.add.container(0, 0);
    ctx.hudContainer.setScrollFactor(0);
    ctx.hudContainer.setDepth(100);

    ctx.towerProgressGraphics = ctx.add.graphics();
    ctx.towerProgressGraphics.setVisible(!hideTopHud && ctx.levelData?.roomCameraMode === 'tower');
    ctx.hudContainer.add(ctx.towerProgressGraphics);

    ctx.thumbRibbonGraphics = ctx.add.graphics();
    ctx.hudContainer.add(ctx.thumbRibbonGraphics);

    // Legacy Phaser top-bar nodes stay null — rendered razor-sharp by React GameHudOverlay
    ctx.coherenceBarGraphics = null;
    ctx.hudBarGraphics = null;
    ctx.quantumActionDockGraphics = null;
    ctx.spectralBarsGraphics = null;
    ctx.ghostButton = null;
    ctx.duelBadgeText = null;
    ctx.pauseButtonBg = null;
    ctx.pauseButtonLabel = null;
    ctx.pauseButtonZone = null;
    ctx.hudEyebrowText = null;
    ctx.levelIdentifierText = null;
    ctx.timerText = null;
    ctx.objectiveClearText = null;
    ctx.objectiveGoldText = null;
    ctx.objectiveChallengeText = null;
    // objectiveIconsText removed (HUD rendered in React)
    ctx.splitDeltaText = null;
    ctx.coherenceTierText = null;
    ctx.thumbRestartBg = null;
    ctx.thumbRestartLabel = null;
    ctx.thumbRestartZone = null;
    ctx.quantumActionBtnBg = null;
    ctx.quantumActionBtnLabel = null;
    ctx.quantumActionBtnZone = null;
    ctx.quantumSecondaryBtnBg = null;
    ctx.quantumSecondaryBtnLabel = null;
    ctx.quantumSecondaryBtnZone = null;

    if (ctx.betaPipCamera) {
      ctx.betaPipCamera.ignore?.(ctx.hudContainer);
      if (ctx.betaPipFrameGraphics) {
        ctx.hudContainer.add(ctx.betaPipFrameGraphics);
      }
      if (ctx.betaPipLabel) {
        ctx.hudContainer.add(ctx.betaPipLabel);
      }
    }

    this.notifyLevelStart(ctx.time?.now ?? 0);
    this.registerCallbacks();
    this.updateTowerProgressGauge();
    this.updateEdgePips();
    this.syncHudTransform();
    this.pushReactSnapshot(true);
  }

  private pushReactSnapshot(force = false): void {
    const ctx = this.ctx;
    const nowMs = ctx.time?.now ?? (typeof performance !== 'undefined' ? performance.now() : 0);
    if (!force && nowMs - this.lastHudPushAtMs < 60) {
      return;
    }

    const dpr = this.getRenderDpr();
    const logicalW = (ctx.cameras?.main?.width ?? 800) / dpr;
    const timerText = formatHudChrono(ctx.dilatedElapsedMs);
    const objBadges = getObjectiveBadgeStates(ctx, logicalW < 360);
    const resolved = resolveQuantumActions(ctx);
    const coherencePct = Math.round(
      Math.max(0, Math.min(1, ctx.coherenceSystem?.getValue?.() ?? 0)) * 100
    );
    const coherenceTier = ctx.coherenceSystem?.getTier?.() ?? 'x1';
    const timeLoopStatus = ctx.timeLoopIndicatorText?.text || null;
    const phaseLabel = ctx.phaseIndicatorText?.text || null;
    const activeDuel = useGameStore.getState().activeDuel;
    const duelBadge = activeDuel
      ? `VS ${activeDuel.challengerName} ${formatDuelSeconds(activeDuel.challengerTimeMs)}`
      : null;

    const spectroSnap = (
      ctx as unknown as {
        spectroscopeSystem?: {
          getSnapshot: () => {
            litCount: number;
            isPureSpectrum: boolean;
            lines: Array<{ position: number; color: string; lit: boolean }>;
          };
        };
      }
    ).spectroscopeSystem?.getSnapshot?.();
    const rawId = ctx.levelData?.symbol || ctx.levelData?.id || 1;
    const z = getElementSpectroscopy(rawId).z;
    const sig = [
      ctx.levelData?.id ?? '',
      timerText,
      ctx.isTimeDilationActive ? '1' : '0',
      objBadges.clear.label,
      objBadges.clear.color,
      objBadges.gold.label,
      objBadges.gold.color,
      objBadges.challenge.label,
      objBadges.challenge.color,
      coherencePct,
      coherenceTier,
      resolved.primary,
      resolved.secondary ?? '',
      timeLoopStatus ?? '',
      phaseLabel ?? '',
      duelBadge ?? '',
      ctx.isPaused ? '1' : '0',
      ctx.acceleratorMode ? '1' : '0',
      spectroSnap?.litCount ?? -1
    ].join('|');

    if (!force && sig === this.lastHudSignature) {
      return;
    }
    this.lastHudPushAtMs = nowMs;
    this.lastHudSignature = sig;

    const spectralLines = spectroSnap
      ? spectroSnap.lines.map((l) => ({
          position: l.position,
          color: l.color,
          lit: l.lit
        }))
      : getCalibratedSpectralLines(z).map((l, idx, arr) => ({
          position: Number.isFinite(l.position)
            ? l.position
            : (idx + 0.5) / Math.max(1, arr.length),
          color: l.color,
          lit: false
        }));

    const locale = useGameStore.getState().locale ?? 'en';
    const rawHint =
      locale === 'fr' && z >= 1 && z <= 118
        ? (getNarrativeForLevel(z, 'fr')[0] ?? '')
        : (ctx.levelData?.explanations?.[0] ??
          (z >= 1 && z <= 118 ? (getNarrativeForLevel(z, locale)[0] ?? '') : ''));
    const levelHintText = rawHint.replace(/^(Ki|Shō|Sho|Ten|Ketsu)\s*[—–-]\s*/i, '').trim() || null;

    let levelDiagramKind: LevelDiagramKind = 'momentum';
    const ld = ctx.levelData;
    if ((ld?.directionalBumpers?.length ?? 0) > 0) {
      levelDiagramKind = 'bumper';
    } else if (ld?.entanglement) {
      levelDiagramKind = 'entanglement';
    } else if (ld?.platforms?.some((p) => Boolean(p.phase))) {
      levelDiagramKind = 'phase';
    } else if (ld?.particles?.some((p) => p.type === 'tunnel')) {
      levelDiagramKind = 'tunnel';
    } else if (
      (ld?.wormholes?.length ?? 0) > 0 ||
      (ld?.gravityWells?.length ?? 0) > 0 ||
      Boolean(ld?.timeLoop)
    ) {
      levelDiagramKind = 'resonance';
    }

    useHudStore.getState().updateSnapshot({
      active: true,
      hideTopBar: Boolean(ctx.acceleratorMode),
      levelIdentifier: formatLevelIdentifier(ctx),
      levelZ: z,
      levelHintText,
      levelDiagramKind,
      symbol: ctx.levelData?.symbol || '?',
      timerText,
      timerDilated: Boolean(ctx.isTimeDilationActive),
      objectives: {
        clear: {
          label: objBadges.clear.label,
          color: objBadges.clear.color,
          active: objBadges.clear.color !== '#9B958B'
        },
        gold: {
          label: objBadges.gold.label,
          color: objBadges.gold.color,
          active: objBadges.gold.color !== '#9B958B'
        },
        challenge: {
          label: objBadges.challenge.label,
          color: objBadges.challenge.color,
          active: objBadges.challenge.color === '#52C4D6',
          failed: objBadges.challenge.color === '#C94B32'
        }
      },
      spectralLines,
      pureSpectrum: Boolean(spectroSnap?.isPureSpectrum),
      coherencePct,
      coherenceTier,
      contextualAction: resolved.primary,
      secondaryAction: resolved.secondary,
      timeLoopStatus,
      phaseLabel,
      duelBadge,
      isPaused: Boolean(ctx.isPaused)
    });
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

    const dpr = this.getRenderDpr();
    const camH = ctx.cameras.main.height;
    const pipY = camH - Math.round(126 * dpr);
    const subscripts = ['ψ₁', 'ψ₂', 'ψ₃'];

    ctx.heroes.slice(0, 3).forEach((hero, index) => {
      const pipX = Math.round((36 + index * 60) * dpr);
      const isFocused = hero.isFocused;
      const size = Math.round(46 * dpr);
      const bg = ctx.add.rectangle(
        pipX,
        pipY,
        size,
        size,
        isFocused ? 0x2f3a4d : 0xf6f3ec,
        isFocused ? 0.96 : 0.9
      );
      bg.setStrokeStyle?.(2 * dpr, isFocused ? 0x52c4d6 : 0xcbc4b5, 0.95);

      const label = ctx.add.text(pipX, pipY, subscripts[index] ?? `ψ${index + 1}`, {
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: `${Math.round(18 * dpr)}px`,
        color: isFocused ? '#F6F3EC' : '#1F2733'
      });
      label.setOrigin(0.5);

      const hitArea = ctx.add.zone(pipX, pipY, size + 6 * dpr, size + 6 * dpr);
      hitArea.setInteractive({ useHandCursor: true });
      hitArea.on(
        'pointerdown',
        (_p: unknown, _lx: unknown, _ly: unknown, ev?: { stopPropagation?: () => void }) => {
          ctx.uiPointerConsumed = true;
          ev?.stopPropagation?.();
          soundManager.playUiClick('press');
          hapticFeedback.triggerUiTap();
          ctx.switchFocusTo(hero);
        }
      );

      ctx.hudContainer?.add(bg);
      ctx.hudContainer?.add(label);
      ctx.hudContainer?.add(hitArea);
      ctx.edgePips.push({ bg, label, hitArea });
    });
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
    const dpr = this.getRenderDpr();
    const pipY = camH - Math.round(126 * dpr);
    ctx.edgePips.forEach((pip, index) => {
      const pipX = Math.round((36 + index * 60) * dpr);
      if (pip.bg.active) pip.bg.setPosition(pipX, pipY);
      if (pip.label.active) pip.label.setPosition(pipX, pipY);
      if (pip.hitArea.active) pip.hitArea.setPosition(pipX, pipY);
    });

    this.updateTowerProgressGauge(camW, camH);
    this.syncHudTransform();
    this.pushReactSnapshot(true);
  }

  public updateCoherenceGauge(_force = false): void {
    // Rendered crisply in React GameHudOverlay
  }

  public updateSpectralBars(_timeMs: number): void {
    // Rendered crisply in React GameHudOverlay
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

    const dpr = this.getRenderDpr();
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

    const trackX = Math.max(4 * dpr, camW - 8 * dpr);
    const topY = (HUD_TOP_BAR_HEIGHT + 12) * dpr;
    const bottomY = Math.max(topY + 40 * dpr, camH - 96 * dpr);
    const trackH = bottomY - topY;
    const mapY = (worldY: number) => topY + Math.max(0, Math.min(1, worldY / levelH)) * trackH;

    gfx.fillStyle(0x334155, 0.45);
    gfx.fillRect(trackX, topY, 3 * dpr, trackH);

    if (ctx.levelData.door) {
      const doorY = mapY(ctx.levelData.door.y);
      gfx.fillStyle(0xd9a13b, 0.95);
      gfx.fillRect(trackX - 2 * dpr, doorY - 2 * dpr, 7 * dpr, 4 * dpr);
    }

    for (let idx = 0; idx < (ctx.levelData.checkpoints ?? []).length; idx++) {
      const cp = ctx.levelData.checkpoints?.[idx];
      if (!cp) continue;
      const cpY = mapY(cp.y);
      const isActive = ctx.activeCheckpointIndex === idx;
      gfx.fillStyle(isActive ? 0x2e8b6e : 0x52c4d6, 0.9);
      gfx.fillRect(trackX - 1 * dpr, cpY - 1 * dpr, 5 * dpr, 3 * dpr);
    }

    if (hero?.active) {
      const heroY = mapY(hero.y);
      gfx.fillStyle(0x2f3a4d, 1);
      gfx.fillCircle(trackX + 1.5 * dpr, heroY, 4.2 * dpr);
      gfx.fillStyle(0x52c4d6, 1);
      gfx.fillCircle(trackX + 1.5 * dpr, heroY, 2.8 * dpr);
    }
  }

  public updateTimerAndIndicators(): void {
    this.pushReactSnapshot(false);
    this.updateTowerProgressGauge();
  }

  public updateThumbRibbon(nowOverride?: number): void {
    const ctx = this.ctx;
    if (!ctx.thumbRibbonGraphics) return;
    const g = ctx.thumbRibbonGraphics;
    g.clear();
    if (isReducedMotionActive(useGameStore.getState().reducedEffects)) return;

    const dpr = this.getRenderDpr();
    const tc = ctx.touchController;
    const now =
      nowOverride ?? ctx.time?.now ?? (typeof performance !== 'undefined' ? performance.now() : 0);
    const fadeAge = tc.isPointerDown ? 0 : Math.max(0, now - tc.lastReleaseAtMs);
    const fadeAlpha = tc.isPointerDown ? 1 : Math.max(0, 1 - fadeAge / 120);

    if (fadeAlpha > 0.02) {
      const ax = tc.anchorX * dpr;
      const ay = tc.anchorY * dpr;
      const px = (tc.isPointerDown ? tc.pointerX : tc.lastReleaseX) * dpr;
      const py = (tc.isPointerDown ? tc.pointerY : tc.lastReleaseY) * dpr;
      g.lineStyle(2 * dpr, 0x2f3a4d, 0.22 * fadeAlpha);
      g.beginPath();
      g.moveTo(ax, ay);
      g.lineTo(px, py);
      g.strokePath();
      g.fillStyle(0x52c4d6, 0.28 * fadeAlpha);
      g.fillCircle(ax, ay, 4 * dpr);
      g.lineStyle(1.5 * dpr, 0x2f3a4d, 0.28 * fadeAlpha);
      g.strokeCircle(px, py, (7 + (1 - fadeAlpha) * 6) * dpr);
    }

    const upAge = now - tc.lastFlickUpAtMs;
    if (upAge >= 0 && upAge < 160) {
      const t = upAge / 160;
      g.lineStyle(2 * dpr * (1 - t * 0.5), 0x52c4d6, (1 - t) * 0.65);
      g.strokeCircle(
        (tc.lastFlickUpX ?? tc.lastFlickX) * dpr,
        (tc.lastFlickUpY ?? tc.lastFlickY) * dpr,
        (8 + t * 20) * dpr
      );
    }
    const downAge = now - tc.lastFlickDownAtMs;
    if (downAge >= 0 && downAge < 160) {
      const t = downAge / 160;
      g.lineStyle(2 * dpr * (1 - t * 0.5), 0xd9a13b, (1 - t) * 0.72);
      g.strokeCircle(
        (tc.lastFlickDownX ?? tc.lastFlickX) * dpr,
        (tc.lastFlickDownY ?? tc.lastFlickY) * dpr,
        (8 + t * 20) * dpr
      );
    }
  }

  public showLevelTitle(): void {
    const rawId = String(this.ctx.levelData?.id ?? '');
    if (this.ctx.lastShownLevelId === rawId) return;
    this.ctx.lastShownLevelId = rawId;
    const numericZ = Number.parseInt(rawId, 10);
    const z = !Number.isNaN(numericZ) && String(numericZ) === rawId ? numericZ : null;
    const locale = useGameStore.getState().locale ?? 'en';
    const rawAtom = this.ctx.levelData?.atom || '';
    const atom = z !== null ? getLocalizedElementName(z, rawAtom, locale) : rawAtom;
    useHudStore.getState().showLevelBanner(this.ctx.levelData?.symbol || '?', atom, z);
  }

  public showRetroToast(message: string): void {
    useHudStore.getState().showToast(message);
  }

  public showLevelCompleteOverlay(
    elapsedMs: number,
    bestMs: number,
    prevBestMs: number,
    nextLevelNumber: number | null,
    medal: IsotopeMedal = 'bronze',
    challengeCleared?: boolean
  ): void {
    const ctx = this.ctx;
    this.setBetaPipVisible(false);
    this.registerCallbacks();

    const rawId = String(ctx.levelData?.id ?? '');
    const isDaily = rawId.startsWith('daily:');
    const numericZ = Number.parseInt(rawId, 10);
    const z = !Number.isNaN(numericZ) && String(numericZ) === rawId ? numericZ : null;
    const nextMeta = nextLevelNumber !== null ? getLevelMetadata(nextLevelNumber) : null;
    const storeState = useGameStore.getState();
    const activeDuel = storeState.activeDuel;
    const isNewRecord = prevBestMs <= 0 || bestMs < prevBestMs;
    const pureSpectrum = Boolean(
      (
        ctx as unknown as {
          spectroscopeSystem?: { isPureSpectrum?: () => boolean };
        }
      ).spectroscopeSystem?.isPureSpectrum?.()
    );
    if (pureSpectrum && z !== null) {
      storeState.recordPureSpectrum?.(z);
    }

    const locale = storeState.locale ?? 'en';
    const rawAtom = ctx.levelData?.atom || '';
    const localizedAtom = z !== null ? getLocalizedElementName(z, rawAtom, locale) : rawAtom;
    const localizedNextAtom =
      nextLevelNumber !== null && nextMeta
        ? getLocalizedElementName(nextLevelNumber, nextMeta.atom, locale)
        : null;

    useHudStore.getState().updateSnapshot({
      isPaused: false,
      victory: {
        levelId: rawId,
        z,
        symbol: ctx.levelData?.symbol || '?',
        atom: localizedAtom,
        elapsedMs,
        bestMs: bestMs > 0 ? bestMs : elapsedMs,
        prevBestMs,
        jumps: ctx.jumpCount ?? 0,
        isNewRecord,
        medal,
        challengeCleared: Boolean(challengeCleared),
        pureSpectrum,
        nextLevelNumber,
        nextSymbol: nextMeta?.symbol ?? null,
        nextAtom: localizedNextAtom,
        isDaily,
        isDuel: Boolean(activeDuel),
        duelRivalName: activeDuel?.challengerName,
        duelRivalTimeMs: activeDuel?.challengerTimeMs,
        duelVictory: activeDuel ? elapsedMs < activeDuel.challengerTimeMs : undefined,
        levelData: ctx.levelData ?? null,
        ghostTrajectory: storeState.lastRun?.ghostTrajectory,
        rivalTrajectory: activeDuel?.ghostTrajectory
      }
    });
  }
}
