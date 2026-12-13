import { soundManager } from '../../audio/SoundManager';
import { getNextChronoLoopLevel } from '../../data/chronoLoopLevels';
import { getNarrativeForLevel } from '../../data/cosmicNarrative';
import { getLevelMetadata } from '../../data/levels';
import { getNextSchrodingerLevel } from '../../data/schrodingerLevels';
import { getStrings } from '../../i18n/strings';
import { getQuantumChallengeLabel } from '../../mechanics/quantumChallenges';
import { getMedalDisplayInfo } from '../../services/MedalService';
import { shareReplayCard } from '../../services/ReplayCardGenerator';
import { push } from '../../shims/navigation';
import { useGameStore } from '../../store';
import { formatScore } from '../../tools/formatScore';
import {
  DEFAULT_CHALLENGER_NAME,
  buildDuelFromLastRun,
  encodeDuelToUrl,
  formatDuelSeconds
} from '../../tools/levelCodec';
import type { IsotopeMedal } from '../../types';
import type { GameSceneContext } from './types';

/**
 * Renders HUD overlays: level entry title banner, diegetic retro toasts,
 * and the in-canvas Element Synthesized end-of-level summary overlay.
 */
const activeToastMap = new WeakMap<GameSceneContext, { destroy: () => void }>();
const activeLevelTitleMap = new WeakMap<GameSceneContext, { destroy: () => void }>();

export function clearActiveOverlays(ctx: GameSceneContext): void {
  const prevToast = activeToastMap.get(ctx);
  if (prevToast) {
    try {
      prevToast.destroy();
    } catch {
      // Ignore already-destroyed game objects
    }
    activeToastMap.delete(ctx);
  }

  const prevTitle = activeLevelTitleMap.get(ctx);
  if (prevTitle) {
    try {
      prevTitle.destroy();
    } catch {
      // Ignore already-destroyed game objects
    }
    activeLevelTitleMap.delete(ctx);
  }
}

export function showLevelTitle(ctx: GameSceneContext): void {
  if (ctx.lastShownLevelId === ctx.levelData.id) {
    return;
  }
  ctx.lastShownLevelId = ctx.levelData.id;

  const prevTitle = activeLevelTitleMap.get(ctx);
  if (prevTitle) {
    try {
      prevTitle.destroy();
    } catch {
      // Ignore already-destroyed game objects
    }
    activeLevelTitleMap.delete(ctx);
  }

  const camW = ctx.cameras.main.width;
  const camH = ctx.cameras.main.height;
  const rawId = String(ctx.levelData.id ?? '');
  const titleText = rawId.startsWith('daily:')
    ? `DAILY — ${ctx.levelData.symbol} ${ctx.levelData.atom}`
    : `${ctx.levelData.id} - ${ctx.levelData.atom}`;
  const titleY = ctx.levelData?.discoveryBox?.enabled
    ? Math.max(152, Math.round(camH * 0.24))
    : Math.round(camH * 0.28);

  const title = ctx.add.text(camW / 2, titleY, titleText, {
    fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
    fontSize: camW < 480 ? '30px' : '46px',
    color: ctx.levelData.antiHue,
    stroke: '#050814',
    strokeThickness: camW < 480 ? 5 : 7,
    align: 'center',
    wordWrap: { width: Math.max(240, camW - 32) }
  });
  title.setOrigin(0.5);
  title.setScrollFactor(0);
  title.setDepth(90);
  ctx.hudContainer?.add?.(title);

  const cleanup = () => {
    if (title?.active !== false) title.destroy?.();
    if (activeLevelTitleMap.get(ctx) === handle) {
      activeLevelTitleMap.delete(ctx);
    }
  };
  const handle = { destroy: cleanup };
  activeLevelTitleMap.set(ctx, handle);

  ctx.tweens.add({
    targets: title,
    alpha: 0,
    delay: 1100,
    duration: 500,
    onComplete: cleanup
  });
}

export function showRetroToast(ctx: GameSceneContext, message: string): void {
  if (!message) return;

  const prev = activeToastMap.get(ctx);
  if (prev) {
    try {
      prev.destroy();
    } catch {
      // Ignore already-destroyed game objects
    }
    activeToastMap.delete(ctx);
  }

  const camW = ctx.cameras?.main?.width || 800;
  const isCompact = camW < 480;
  const startX = camW / 2;
  const startY = 88;
  const accentHex = ctx.levelData?.antiHue || '#38bdf8';
  const accentColor = Number.parseInt(accentHex.replace('#', ''), 16) || 0x38bdf8;
  const maxTextW = Math.max(180, camW - 56);

  const toast = ctx.add.text(startX, startY, message, {
    fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
    fontSize: isCompact ? '15px' : '36px',
    fontStyle: 'bold',
    color: '#ffffff',
    stroke: '#050814',
    strokeThickness: isCompact ? 3 : 5,
    align: 'center',
    wordWrap: { width: isCompact ? maxTextW : maxTextW * 1.45 }
  });
  toast.setOrigin(0.5);
  toast.setScrollFactor?.(0);
  toast.setAlpha(1);
  toast.setDepth(121);

  if (typeof toast.setScale === 'function') {
    const targetScale = isCompact ? 1 : 0.65;
    const fitScale =
      typeof toast.width === 'number' && toast.width > 0 ? maxTextW / toast.width : 1;
    const finalScale = Math.min(targetScale, fitScale);
    if (finalScale < 1) {
      toast.setScale(finalScale);
    }
  }

  const measuredW =
    typeof toast.displayWidth === 'number' && toast.displayWidth > 0
      ? toast.displayWidth
      : typeof toast.width === 'number' && toast.width > 0
        ? toast.width
        : message.length * (isCompact ? 11 : 15);
  const measuredH =
    typeof toast.displayHeight === 'number' && toast.displayHeight > 0
      ? toast.displayHeight
      : typeof toast.height === 'number' && toast.height > 0
        ? toast.height
        : 24;

  const pillWidth = Math.min(camW - 20, Math.max(180, Math.ceil(measuredW + 32)));
  const pillHeight = Math.max(42, Math.ceil(measuredH + 18));
  const pill =
    typeof ctx.add.rectangle === 'function'
      ? ctx.add.rectangle(startX, startY, pillWidth, pillHeight, 0x050814, 0.88)
      : null;
  if (pill) {
    pill.setOrigin?.(0.5);
    pill.setScrollFactor?.(0);
    pill.setStrokeStyle?.(2, accentColor, 0.95);
    pill.setDepth?.(120);
    ctx.hudContainer?.add?.(pill);
  }
  ctx.hudContainer?.add?.(toast);

  const cleanup = () => {
    if (toast?.active !== false) toast.destroy?.();
    if (pill && pill.active !== false) pill.destroy?.();
    if (activeToastMap.get(ctx) === handle) {
      activeToastMap.delete(ctx);
    }
  };
  const handle = { destroy: cleanup };
  activeToastMap.set(ctx, handle);

  const targets = pill ? [pill, toast] : [toast];
  ctx.tweens.add({
    targets,
    y: startY - 12,
    alpha: 0,
    delay: 1600,
    duration: 600,
    ease: 'Cubic.easeOut',
    onComplete: cleanup
  });
}

export function showLevelCompleteOverlay(
  ctx: GameSceneContext,
  elapsedMs: number,
  bestMs: number,
  prevBestMs: number,
  nextLevelNumber: number | null,
  medal: IsotopeMedal = 'bronze',
  challengeCleared?: boolean
): void {
  if (!ctx.add?.container || !ctx.cameras?.main) return;

  const store = useGameStore.getState();
  const locale = store.locale ?? 'en';
  const t = getStrings(locale);
  const activeDuel = store.activeDuel;
  const camW = ctx.cameras.main.width;
  const camH = ctx.cameras.main.height;

  const overlay = ctx.add.container(0, 0);
  overlay.setScrollFactor(0);
  overlay.setDepth(200);
  overlay.setAlpha(0);
  const camZoom = ctx.cameras.main.zoom ?? 1;
  if (camZoom > 0) {
    const inv = 1 / camZoom;
    overlay.setScale?.(inv);
    overlay.setPosition?.((camW / 2) * (1 - inv), (camH / 2) * (1 - inv));
  }
  ctx.betaPipCamera?.ignore?.(overlay);
  ctx.levelCompleteOverlay = overlay;

  type PhaserPointerEvent = { stopPropagation?: () => void } | undefined;

  const backdrop = ctx.add.rectangle(camW / 2, camH / 2, camW, camH, 0x050814, 0.72);
  backdrop.setScrollFactor?.(0);
  backdrop.setInteractive();
  backdrop.on('pointerdown', () => {
    if (ctx.uiPointerConsumed) return;
    ctx.uiPointerConsumed = true;
    if (!activeDuel && ctx.canAdvanceLevel && nextLevelNumber !== null) {
      ctx.advanceToNextLevel();
    }
  });
  overlay.add(backdrop);

  const cardW = Math.min(620, camW - 36);
  const isCompact = cardW < 520;
  const cardH = activeDuel ? (isCompact ? 452 : 384) : isCompact ? 428 : 362;
  const cardBg = ctx.add.rectangle(camW / 2, camH / 2, cardW, cardH, 0x0b0f19, 0.94);
  cardBg.setScrollFactor?.(0);
  cardBg.setStrokeStyle(2, activeDuel ? 0xfbbf24 : 0x00e5ff, 0.9);
  cardBg.setInteractive();
  cardBg.on('pointerdown', (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
    ctx.uiPointerConsumed = true;
    ev?.stopPropagation?.();
  });
  overlay.add(cardBg);

  const buildCurrentDuelPayload = () => {
    const latestStore = useGameStore.getState();
    const run = latestStore.lastRun;
    return run
      ? buildDuelFromLastRun(run, DEFAULT_CHALLENGER_NAME)
      : buildDuelFromLastRun(
          {
            kind: 'campaign',
            levelId: Number(ctx.levelData.id) || 1,
            elapsedMs,
            jumps: ctx.jumpCount,
            ghostTrajectory: ctx.ghostRecorder?.getSerialized?.() ?? ''
          },
          DEFAULT_CHALLENGER_NAME
        );
  };

  const openDuelShare = (isRevenge: boolean) => {
    const latestStore = useGameStore.getState();
    latestStore.setPendingDuelShare({ duel: buildCurrentDuelPayload(), isRevenge });
  };

  const triggerShareCard = () => {
    const latestStore = useGameStore.getState();
    const latestLocale = latestStore.locale ?? 'en';
    const latestStrings = getStrings(latestLocale);
    const run = latestStore.lastRun;
    const isDuelWin = activeDuel ? elapsedMs < activeDuel.challengerTimeMs : false;
    const isDaily =
      run?.kind === 'daily' || /^daily:\d{4}-\d{2}-\d{2}$/.test(String(ctx.levelData.id ?? ''));
    const badge = isDuelWin ? 'DUEL VICTORY' : isDaily ? 'DAILY ISOTOPE' : undefined;
    const shareUrl = encodeDuelToUrl(buildCurrentDuelPayload());

    void shareReplayCard(
      {
        level: ctx.levelData,
        timeMs: elapsedMs,
        jumps: ctx.jumpCount,
        medal,
        coherenceTier: ctx.coherenceSystem?.getTier?.(),
        ghostTrajectory: run?.ghostTrajectory || ctx.ghostRecorder?.getSerialized?.() || undefined,
        badge,
        shareUrl,
        locale: latestLocale
      },
      { shareUrl }
    )
      .then((outcome) => {
        showRetroToast(
          ctx,
          outcome === 'shared'
            ? latestStrings.levelFinished.cardSharedToast
            : latestStrings.levelFinished.cardDownloadedToast
        );
      })
      .catch(() => {
        showRetroToast(ctx, latestStrings.levelFinished.cardErrorToast);
      });
  };

  if (activeDuel) {
    const deltaMs = elapsedMs - activeDuel.challengerTimeMs;
    const isVictory = elapsedMs < activeDuel.challengerTimeMs;
    const sign = deltaMs < 0 ? '-' : '+';
    const deltaStr = `${sign}${(Math.abs(deltaMs) / 1000).toFixed(2)}s`;

    const verdictText = ctx.add.text(
      camW / 2,
      camH / 2 - (isCompact ? 182 : 148),
      isVictory ? t.duel.victoryBadge(deltaStr) : t.duel.defeatBadge(deltaStr),
      {
        fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
        fontSize: isCompact ? '30px' : '38px',
        color: isVictory ? '#34d399' : '#f87171',
        align: 'center',
        wordWrap: { width: cardW - 24 }
      }
    );
    verdictText.setOrigin(0.5);
    verdictText.setScrollFactor?.(0);
    overlay.add(verdictText);

    const subtitleText = ctx.add.text(
      camW / 2,
      camH / 2 - (isCompact ? 142 : 108),
      isVictory
        ? t.duel.youBeat(activeDuel.challengerName, deltaStr)
        : t.duel.rivalTime(
            activeDuel.challengerName,
            formatDuelSeconds(activeDuel.challengerTimeMs)
          ),
      {
        fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
        fontSize: isCompact ? '18px' : '24px',
        color: '#fbbf24',
        align: 'center',
        wordWrap: { width: cardW - 24 }
      }
    );
    subtitleText.setOrigin(0.5);
    subtitleText.setScrollFactor?.(0);
    overlay.add(subtitleText);

    const medalInfo = getMedalDisplayInfo(medal, locale);
    const statsText = ctx.add.text(
      camW / 2,
      camH / 2 - (isCompact ? 102 : 70),
      `${formatScore(elapsedMs)}  •  ${t.hud.jumps(ctx.jumpCount)}  •  ${medalInfo.symbol} ${medalInfo.shortLabel}`,
      {
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: isCompact ? '16px' : '21px',
        color: '#f8fafc',
        align: 'center',
        wordWrap: { width: cardW - 24 }
      }
    );
    statsText.setOrigin(0.5);
    statsText.setScrollFactor?.(0);
    overlay.add(statsText);

    const revengeBtn = ctx.add.text(
      camW / 2,
      camH / 2 - (isCompact ? 22 : 8),
      isVictory ? `⚔ ${t.duel.sendRevengeLink}` : `⚔ ${t.duel.challengeFriend.toUpperCase()}`,
      {
        fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
        fontSize: isCompact ? '22px' : '28px',
        color: '#050814',
        backgroundColor: '#fbbf24',
        padding: { x: 18, y: 10 },
        wordWrap: { width: cardW - 32 }
      }
    );
    revengeBtn.setOrigin(0.5);
    revengeBtn.setScrollFactor?.(0);
    revengeBtn.setInteractive({ useHandCursor: true });
    revengeBtn.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        openDuelShare(isVictory);
      }
    );
    overlay.add(revengeBtn);

    const duelShareCardBtn = ctx.add.text(
      camW / 2,
      camH / 2 + (isCompact ? 54 : 58),
      `🖼 ${t.hud.shareCardButton}`,
      {
        fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
        fontSize: isCompact ? '19px' : '21px',
        color: '#00e5ff',
        backgroundColor: '#0c233c',
        padding: { x: 14, y: 6 },
        wordWrap: { width: cardW - 32 }
      }
    );
    duelShareCardBtn.setOrigin(0.5);
    duelShareCardBtn.setScrollFactor?.(0);
    duelShareCardBtn.setInteractive({ useHandCursor: true });
    duelShareCardBtn.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        triggerShareCard();
      }
    );
    overlay.add(duelShareCardBtn);

    const rematchBtn = ctx.add.text(
      camW / 2 - (isCompact ? 76 : 96),
      camH / 2 + (isCompact ? 132 : 124),
      `↻ ${t.duel.rematch.toUpperCase()}`,
      {
        fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
        fontSize: isCompact ? '20px' : '22px',
        color: '#00ffcc',
        backgroundColor: '#083344',
        padding: { x: 12, y: 6 }
      }
    );
    rematchBtn.setOrigin(0.5);
    rematchBtn.setScrollFactor?.(0);
    rematchBtn.setInteractive({ useHandCursor: true });
    rematchBtn.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        useGameStore.getState().setPendingDuelShare(null);
        if (ctx.levelCompleteOverlay) {
          ctx.levelCompleteOverlay.destroy();
          ctx.levelCompleteOverlay = null;
        }
        ctx.isLevelCompleted = false;
        ctx.canAdvanceLevel = false;
        ctx.quickRespawn();
      }
    );
    overlay.add(rematchBtn);

    const exitBtn = ctx.add.text(
      camW / 2 + (isCompact ? 76 : 96),
      camH / 2 + (isCompact ? 132 : 124),
      t.hud.levelsButton,
      {
        fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
        fontSize: isCompact ? '20px' : '22px',
        color: '#cbd5e1',
        backgroundColor: '#1e293b',
        padding: { x: 12, y: 6 }
      }
    );
    exitBtn.setOrigin(0.5);
    exitBtn.setScrollFactor?.(0);
    exitBtn.setInteractive({ useHandCursor: true });
    exitBtn.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        soundManager.stopBgm();
        const s = useGameStore.getState();
        s.setSharedLevel(null);
        s.setActiveDuel(null);
        s.setPendingDuelShare(null);
        try {
          ctx.game.destroy(true);
        } catch {
          // safe
        }
        window.game = null;
        push('/levels');
      }
    );
    overlay.add(exitBtn);
  } else {
    const symbol = ctx.levelData.symbol || '?';
    const atom = ctx.levelData.atom || 'Element';
    const wrapW = Math.max(200, cardW - 32);
    type StackedItem =
      | {
          kind: 'single';
          obj: Phaser.GameObjects.Text;
          fallbackH: number;
          gapAfter: number;
        }
      | {
          kind: 'row';
          left: Phaser.GameObjects.Text;
          right: Phaser.GameObjects.Text;
          fallbackH: number;
          gapAfter: number;
        }
      | {
          kind: 'map';
          obj: Phaser.GameObjects.Graphics;
          fallbackH: number;
          gapAfter: number;
        };
    const stacked: StackedItem[] = [];

    const headerText = ctx.add.text(
      camW / 2,
      camH / 2 - 140,
      t.hud.elementSynthesized(symbol, atom.toUpperCase()),
      {
        fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
        fontSize: isCompact ? '15px' : '21px',
        color: '#00e5ff',
        align: 'center',
        wordWrap: { width: wrapW }
      }
    );
    headerText.setOrigin(0.5);
    headerText.setScrollFactor?.(0);
    overlay.add(headerText);
    stacked.push({ kind: 'single', obj: headerText, fallbackH: isCompact ? 34 : 30, gapAfter: 8 });

    let deltaLabel = t.hud.newRecord;
    if (prevBestMs > 0) {
      const diffSec = (elapsedMs - prevBestMs) / 1000;
      const sign = diffSec <= 0 ? '-' : '+';
      deltaLabel = `${sign}${Math.abs(diffSec).toFixed(2)}s`;
    }

    const medalInfo = getMedalDisplayInfo(medal, locale);
    const statsText = ctx.add.text(
      camW / 2,
      camH / 2 - 102,
      `${formatScore(elapsedMs)} · ${t.hud.rec} ${formatScore(bestMs)} · ${deltaLabel}`,
      {
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: isCompact ? '12px' : '16px',
        color: prevBestMs === 0 || elapsedMs <= prevBestMs ? '#34d399' : '#f8fafc',
        align: 'center',
        wordWrap: { width: wrapW }
      }
    );
    statsText.setOrigin(0.5);
    statsText.setScrollFactor?.(0);
    overlay.add(statsText);
    stacked.push({ kind: 'single', obj: statsText, fallbackH: isCompact ? 26 : 22, gapAfter: 6 });

    const isCoherentRun = ctx.coherenceSystem?.isCoherentRun?.() ?? false;
    const styleScore = ctx.coherenceSystem?.getStyleScore?.() ?? 0;

    const medalText = ctx.add.text(
      camW / 2,
      camH / 2 - 74,
      `${medalInfo.symbol} ${medalInfo.label.toUpperCase()} · ${t.hud.jumps(ctx.jumpCount)}`,
      {
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: isCompact ? '11px' : '14px',
        color: medalInfo.color,
        align: 'center',
        wordWrap: { width: wrapW }
      }
    );
    medalText.setOrigin(0.5);
    medalText.setScrollFactor?.(0);
    overlay.add(medalText);
    stacked.push({
      kind: 'single',
      obj: medalText,
      fallbackH: 20,
      gapAfter: isCoherentRun ? 6 : 8
    });

    if (isCoherentRun) {
      const coherentLabel =
        styleScore > 0 ? `⚡ COHERENT RUN · FLOW ${styleScore}` : '⚡ COHERENT RUN';
      const coherentBadge = ctx.add.text(camW / 2, camH / 2 - 48, coherentLabel, {
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: isCompact ? '12px' : '15px',
        color: '#fbbf24',
        align: 'center',
        wordWrap: { width: wrapW }
      });
      coherentBadge.setOrigin(0.5);
      coherentBadge.setScrollFactor?.(0);
      overlay.add(coherentBadge);
      stacked.push({ kind: 'single', obj: coherentBadge, fallbackH: 20, gapAfter: 8 });
    }

    // Spec-04: 3 Objectives (Clear, Gold Medal, and optional localized Quantum Challenge)
    const numericLevelId = Number(ctx.levelData.id);
    const savedScore =
      Number.isFinite(numericLevelId) && numericLevelId > 0
        ? store.scores[numericLevelId]
        : undefined;
    const isGoldDone = medal === 'gold' || savedScore?.medal === 'gold';
    const challengeSpec = ctx.levelData.quantumChallenge;
    const isChallengeDone = Boolean(challengeCleared ?? savedScore?.challengeCleared);
    const parTimeFormatted =
      typeof ctx.levelData.parTimeMs === 'number' && ctx.levelData.parTimeMs > 0
        ? formatScore(ctx.levelData.parTimeMs)
        : undefined;

    const objectiveRows: Array<{ label: string; achieved: boolean; color: string }> = [
      {
        label: `✓ ● ${t.hud.objectiveClear}`,
        achieved: true,
        color: '#34d399'
      },
      {
        label: `${isGoldDone ? '✓' : '○'} ★ ${t.hud.objectiveGold(parTimeFormatted)}`,
        achieved: isGoldDone,
        color: isGoldDone ? '#fbbf24' : '#94a3b8'
      }
    ];
    if (challengeSpec) {
      const challengeLabel = getQuantumChallengeLabel(challengeSpec, locale);
      objectiveRows.push({
        label: `${isChallengeDone ? '✓' : '○'} ◆ ${t.hud.objectiveChallengePrefix} ${challengeLabel}`,
        achieved: isChallengeDone,
        color: isChallengeDone ? '#00e5ff' : '#94a3b8'
      });
    }

    objectiveRows.forEach((row, idx) => {
      const isLastRow = idx === objectiveRows.length - 1;
      const objText = ctx.add.text(camW / 2, camH / 2 - 20, row.label, {
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: isCompact ? '11px' : '13px',
        color: row.color,
        align: 'center',
        wordWrap: { width: wrapW }
      });
      objText.setOrigin(0.5);
      objText.setScrollFactor?.(0);
      overlay.add(objText);
      if (row.achieved && !store.reducedEffects && ctx.tweens?.add) {
        objText.setScale?.(0.85);
        ctx.tweens.add({
          targets: objText,
          scale: 1,
          delay: 120 + idx * 90,
          duration: 240,
          ease: 'Back.easeOut'
        });
      }
      stacked.push({
        kind: 'single',
        obj: objText,
        fallbackH: idx === 2 ? 26 : 18,
        gapAfter: isLastRow ? 10 : 4
      });
    });

    const currentLvl = Number(ctx.levelData.id) || 1;
    const narrativeLines = getNarrativeForLevel(currentLvl).slice(0, 2);

    const narrativeText = ctx.add.text(camW / 2, camH / 2 - 20, narrativeLines.join('\n'), {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: isCompact ? '11px' : '13px',
      color: '#cbd5e1',
      align: 'center',
      wordWrap: { width: wrapW }
    });
    narrativeText.setOrigin(0.5);
    narrativeText.setScrollFactor?.(0);
    overlay.add(narrativeText);
    stacked.push({
      kind: 'single',
      obj: narrativeText,
      fallbackH: isCompact ? 42 : 38,
      gapAfter: 10
    });

    // Quantum Trajectory Minimap
    const mapW = Math.max(180, wrapW);
    const mapH = isCompact ? 64 : 84;
    let mapGfx: Phaser.GameObjects.Graphics | null = null;
    if (typeof ctx.add.graphics === 'function') {
      mapGfx = ctx.add.graphics();
      mapGfx.setScrollFactor?.(0);
      overlay.add(mapGfx);
      stacked.push({
        kind: 'map',
        obj: mapGfx,
        fallbackH: mapH,
        gapAfter: 10
      });
    }

    const challengeBtn = ctx.add.text(
      camW / 2,
      camH / 2 + 98,
      `⚔ ${t.duel.challengeFriend.toUpperCase()}`,
      {
        fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
        fontSize: isCompact ? '11px' : '14px',
        color: '#fbbf24',
        backgroundColor: '#422006',
        align: 'center',
        padding: { x: isCompact ? 8 : 12, y: 7 },
        wordWrap: { width: isCompact ? Math.floor(wrapW * 0.48) : wrapW - 12 }
      }
    );
    challengeBtn.setOrigin(0.5);
    challengeBtn.setScrollFactor?.(0);
    challengeBtn.setInteractive({ useHandCursor: true });
    challengeBtn.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        openDuelShare(false);
      }
    );
    overlay.add(challengeBtn);

    const shareCardBtn = ctx.add.text(camW / 2, camH / 2 + 146, `🖼 ${t.hud.shareCardButton}`, {
      fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
      fontSize: isCompact ? '11px' : '14px',
      color: '#00e5ff',
      backgroundColor: '#0c233c',
      align: 'center',
      padding: { x: isCompact ? 8 : 12, y: 7 },
      wordWrap: { width: isCompact ? Math.floor(wrapW * 0.48) : wrapW - 12 }
    });
    shareCardBtn.setOrigin(0.5);
    shareCardBtn.setScrollFactor?.(0);
    shareCardBtn.setInteractive({ useHandCursor: true });
    shareCardBtn.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        triggerShareCard();
      }
    );
    overlay.add(shareCardBtn);
    stacked.push({
      kind: 'row',
      left: challengeBtn,
      right: shareCardBtn,
      fallbackH: 34,
      gapAfter: 12
    });

    // Ergonomic portrait bottom row: RETRY ↻ (secondary) + NEXT ▸ (primary)
    const rawId = String(ctx.levelData.id ?? '');
    const isChronoLevel = /^chrono-\d+$/i.test(rawId);
    const isSchrodingerLevel = /^schrodinger-\d+$/i.test(rawId);
    const isQuantumModeLevel = isChronoLevel || isSchrodingerLevel;
    const nextChronoEntry = isChronoLevel ? getNextChronoLoopLevel(rawId.toLowerCase()) : undefined;
    const nextSchrodingerEntry = isSchrodingerLevel
      ? getNextSchrodingerLevel(rawId.toLowerCase())
      : undefined;
    const nextModeEntry = nextChronoEntry ?? nextSchrodingerEntry;

    const nextLevelData = nextModeEntry
      ? nextModeEntry.levelData
      : nextLevelNumber !== null
        ? ctx.resolveLevelData(nextLevelNumber) || getLevelMetadata(nextLevelNumber)
        : undefined;
    const primaryLabel = nextLevelData
      ? isCompact
        ? t.hud.nextButtonCompact
        : `${t.hud.nextButtonCompact} ${nextLevelData.symbol}`
      : isQuantumModeLevel
        ? t.hud.modesButton
        : t.hud.levelsButton;

    const retryBtn = ctx.add.text(camW / 2, camH / 2 + 180, t.hud.retryButton, {
      fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
      fontSize: isCompact ? '14px' : '16px',
      color: '#fbbf24',
      backgroundColor: '#1e293b',
      align: 'center',
      padding: { x: isCompact ? 14 : 18, y: 11 }
    });
    retryBtn.setOrigin(0.5);
    retryBtn.setScrollFactor?.(0);
    retryBtn.setInteractive({ useHandCursor: true });
    retryBtn.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        if (ctx.levelCompleteOverlay) {
          ctx.levelCompleteOverlay.destroy();
          ctx.levelCompleteOverlay = null;
        }
        ctx.isLevelCompleted = false;
        ctx.canAdvanceLevel = false;
        ctx.quickRespawn(undefined, { fullRestart: true });
      }
    );
    overlay.add(retryBtn);

    const nextBtn = ctx.add.text(camW / 2, camH / 2 + 180, primaryLabel, {
      fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
      fontSize: isCompact ? '15px' : '17px',
      color: '#050814',
      backgroundColor: '#00e5ff',
      align: 'center',
      padding: { x: isCompact ? 18 : 22, y: 11 }
    });
    nextBtn.setOrigin(0.5);
    nextBtn.setScrollFactor?.(0);
    nextBtn.setInteractive({ useHandCursor: true });
    nextBtn.on(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        if (nextLevelNumber !== null || nextModeEntry) {
          ctx.advanceToNextLevel();
        } else {
          soundManager.stopBgm();
          const s = useGameStore.getState();
          s.setSharedLevel(null);
          s.setActiveDuel(null);
          s.setPendingDuelShare(null);
          try {
            ctx.game.destroy(true);
          } catch {
            // safe
          }
          window.game = null;
          push(isQuantumModeLevel ? '/modes' : '/levels');
        }
      }
    );
    overlay.add(nextBtn);
    stacked.push({
      kind: 'row',
      left: retryBtn,
      right: nextBtn,
      fallbackH: 44,
      gapAfter: 0
    });

    // Dynamically position stacked items vertically so nothing overlaps or clips the card border
    const heights = stacked.map((s) => {
      if (s.kind === 'row') {
        const lh =
          typeof s.left.height === 'number' && s.left.height > 0 ? s.left.height : s.fallbackH;
        const rh =
          typeof s.right.height === 'number' && s.right.height > 0 ? s.right.height : s.fallbackH;
        return Math.max(lh, rh);
      }
      if (s.kind === 'single') {
        return typeof s.obj.height === 'number' && s.obj.height > 0 ? s.obj.height : s.fallbackH;
      }
      return s.fallbackH;
    });
    const totalContentH = heights.reduce((sum, h, i) => sum + h + stacked[i].gapAfter, 0);
    const finalCardH = Math.min(camH - 40, Math.max(cardH, Math.ceil(totalContentH + 34)));
    if (typeof cardBg.setSize === 'function') {
      cardBg.setSize(cardW, finalCardH);
    }
    const rowOffset = Math.max(68, Math.floor(wrapW * 0.25));
    let cursorY = camH / 2 - totalContentH / 2;
    let mapCenterY = camH / 2;
    for (let i = 0; i < stacked.length; i++) {
      const item = stacked[i];
      const h = heights[i];
      const itemCenterY = Math.round(cursorY + h / 2);
      if (item.kind === 'map') {
        mapCenterY = itemCenterY;
      } else if (item.kind === 'row') {
        item.left.setPosition?.(camW / 2 - rowOffset, itemCenterY);
        item.right.setPosition?.(camW / 2 + rowOffset, itemCenterY);
      } else {
        item.obj.setPosition?.(camW / 2, itemCenterY);
      }
      cursorY += h + item.gapAfter;
    }

    // Draw the Quantum Trajectory Minimap at its resolved vertical slot
    if (mapGfx) {
      const left = Math.round(camW / 2 - mapW / 2);
      const top = Math.round(mapCenterY - mapH / 2);
      const accentHex = ctx.levelData.antiHue || '#00e5ff';
      const accentColor = Number.parseInt(accentHex.replace('#', ''), 16) || 0x00e5ff;

      mapGfx.fillStyle(0x050814, 0.92);
      mapGfx.fillRect(left, top, mapW, mapH);
      mapGfx.lineStyle(1.5, accentColor, 0.65);
      mapGfx.strokeRect?.(left, top, mapW, mapH);

      const lvlW = Math.max(1, ctx.levelData.width || 800);
      const lvlH = Math.max(1, ctx.levelData.height || 600);
      const pad = 10;
      const scale = Math.min((mapW - pad * 2) / lvlW, (mapH - pad * 2) / lvlH);
      const offX = left + (mapW - lvlW * scale) / 2;
      const offY = top + (mapH - lvlH * scale) / 2;
      const mx = (wx: number) => offX + wx * scale;
      const my = (wy: number) => offY + wy * scale;

      // Platforms
      for (const p of ctx.levelData.platforms ?? []) {
        const pColor =
          p.phase === 'cyan' ? 0x00e5ff : p.phase === 'magenta' ? 0xec4899 : accentColor;
        mapGfx.fillStyle(pColor, 0.45);
        mapGfx.fillRect(
          mx(p.x),
          my(p.y),
          Math.max(2, p.width * scale),
          Math.max(1.5, p.height * scale)
        );
      }

      // Past-attempt swarm trails (subtle)
      const attempts = ctx.swarmBuffer?.getAttempts?.() ?? [];
      for (const att of attempts) {
        if (att.isVictory || !att.frames || att.frames.length < 2) continue;
        mapGfx.lineStyle(1, accentColor, 0.22);
        mapGfx.beginPath();
        mapGfx.moveTo(mx(att.frames[0].x), my(att.frames[0].y));
        for (let i = 1; i < att.frames.length; i++) {
          mapGfx.lineTo(mx(att.frames[i].x), my(att.frames[i].y));
        }
        mapGfx.strokePath();
      }

      // Winning player trajectory (neon glow)
      const frames = ctx.ghostRecorder?.getFrames?.() ?? [];
      if (frames.length >= 2) {
        mapGfx.lineStyle(2.2, accentColor, 0.96);
        mapGfx.beginPath();
        mapGfx.moveTo(mx(frames[0].x), my(frames[0].y));
        for (let i = 1; i < frames.length; i++) {
          mapGfx.lineTo(mx(frames[i].x), my(frames[i].y));
        }
        mapGfx.strokePath();
      }

      // Start point & exit portal marker
      const startPos = ctx.levelData.player?.position;
      if (startPos) {
        mapGfx.fillStyle(0x38bdf8, 0.95);
        mapGfx.fillCircle(mx(startPos.x), my(startPos.y), 3);
      }
      const doorPos = ctx.levelData.door;
      if (doorPos) {
        mapGfx.lineStyle(1.8, 0xfbbf24, 0.95);
        mapGfx.strokeCircle(mx(doorPos.x - 48), my(doorPos.y - 64), 4.5);
        mapGfx.fillStyle(0xfbbf24, 0.9);
        mapGfx.fillCircle(mx(doorPos.x - 48), my(doorPos.y - 64), 2);
      }
    }
  }

  const isNewPb = prevBestMs === 0 || elapsedMs <= prevBestMs;
  const isGold = medal === 'gold';
  if ((isNewPb || isGold) && !store.reducedEffects) {
    if (isGold) {
      ctx.cameras.main.flash?.(260, 251, 191, 36, false);
    } else {
      ctx.cameras.main.flash?.(220, 0, 229, 255, false);
    }
    if (ctx.add?.circle && ctx.tweens?.add) {
      const palette = isGold
        ? [0xfbbf24, 0xfde047, 0x00e5ff, 0xec4899]
        : [0x00e5ff, 0x34d399, 0xc084fc, 0xfbbf24];
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10;
        const dist = 110 + (i % 3) * 45;
        const p = ctx.add.circle(
          camW / 2,
          camH / 2,
          4 + (i % 2) * 2,
          palette[i % palette.length],
          0.9
        );
        p.setScrollFactor?.(0);
        p.setDepth?.(205);
        overlay.add(p);
        ctx.tweens.add({
          targets: p,
          x: camW / 2 + Math.cos(angle) * dist,
          y: camH / 2 + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.25,
          duration: 620,
          ease: 'Cubic.easeOut',
          onComplete: () => p.destroy()
        });
      }
    }
  }

  if (ctx.tweens?.add) {
    ctx.tweens.add({
      targets: overlay,
      alpha: 1,
      duration: 280,
      ease: 'Sine.easeOut'
    });
  } else {
    overlay.setAlpha(1);
  }
}

export interface PauseModalCallbacks {
  onResume: () => void;
  onRestart: () => void;
  onExit: () => void;
}

export function destroyPauseModalOverlay(ctx: GameSceneContext): void {
  if (ctx.pauseModalOverlay) {
    try {
      ctx.pauseModalOverlay.destroy();
    } catch {
      // safe
    }
    ctx.pauseModalOverlay = null;
  }
}

export function showPauseModalOverlay(ctx: GameSceneContext, callbacks: PauseModalCallbacks): void {
  destroyPauseModalOverlay(ctx);
  if (!ctx.add?.container || !ctx.cameras?.main) return;

  type PhaserPointerEvent = { stopPropagation?: () => void } | undefined;

  const camW = ctx.cameras.main.width;
  const camH = ctx.cameras.main.height;
  const overlay = ctx.add.container(0, 0);
  overlay.setScrollFactor(0);
  overlay.setDepth(210);
  const camZoom = ctx.cameras.main.zoom ?? 1;
  if (camZoom > 0) {
    const inv = 1 / camZoom;
    overlay.setScale?.(inv);
    overlay.setPosition?.((camW / 2) * (1 - inv), (camH / 2) * (1 - inv));
  }
  ctx.betaPipCamera?.ignore?.(overlay);
  ctx.pauseModalOverlay = overlay;

  const backdrop = ctx.add.rectangle(camW / 2, camH / 2, camW, camH, 0x050814, 0.78);
  backdrop.setScrollFactor?.(0);
  backdrop.setInteractive();
  backdrop.on('pointerdown', (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
    ctx.uiPointerConsumed = true;
    ev?.stopPropagation?.();
  });
  overlay.add(backdrop);

  const cardW = Math.min(340, camW - 28);
  const cardH = Math.min(440, camH - 40);
  const cx = camW / 2;
  const cy = camH / 2;

  const cardBg = ctx.add.rectangle(cx, cy, cardW, cardH, 0x0b0f19, 0.96);
  cardBg.setScrollFactor?.(0);
  cardBg.setStrokeStyle?.(2, 0x00e5ff, 0.92);
  cardBg.setInteractive();
  cardBg.on('pointerdown', (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
    ctx.uiPointerConsumed = true;
    ev?.stopPropagation?.();
  });
  overlay.add(cardBg);

  const getHudStrings = () => getStrings(useGameStore.getState().locale ?? 'en');
  const getSoundLabel = () => {
    const s = getHudStrings().hud;
    return useGameStore.getState().isMuted ? s.soundOff : s.soundOn;
  };
  const getHapticLabel = () => {
    const s = getHudStrings().hud;
    return useGameStore.getState().hapticsEnabled ? s.hapticsOn : s.hapticsOff;
  };
  const getFxLabel = () => {
    const s = getHudStrings().hud;
    return useGameStore.getState().reducedEffects ? s.fxLo : s.fxHi;
  };
  const getGhostLabel = () => {
    const s = getHudStrings();
    const state = useGameStore.getState();
    const mode = state.ghostMode ?? (state.ghostEnabled ? 'swarm' : 'off');
    return s.ghost[mode];
  };
  const getSkinLabel = () => {
    const s = getHudStrings().hud;
    const skin = useGameStore.getState().heroSkin ?? 'nucleus';
    const labels: Record<string, string> = {
      nucleus: 'SKN:H4',
      pico: 'SKN:PIC',
      gameboy: s.skinGameboy,
      megabit: 'SKN:MEG',
      astronaut: 'SKN:AST',
      cybercat: 'SKN:CAT',
      hazmat: 'SKN:HAZ',
      samurai: 'SKN:SAM',
      bot: 'SKN:BOT',
      wizard: 'SKN:WIZ',
      ninja: 'SKN:NIN',
      neo: s.skinNeo,
      quantum: s.skinQuantum,
      classic: s.skinClassic
    };
    return labels[skin] ?? 'SKN:H4';
  };

  const locale = useGameStore.getState().locale ?? 'en';
  const titleText = ctx.add.text(cx, cy - cardH / 2 + 34, locale === 'fr' ? 'PAUSE' : 'PAUSED', {
    fontFamily: "'Silkscreen', 'JetBrains Mono', monospace",
    fontSize: '22px',
    color: '#00e5ff',
    align: 'center'
  });
  titleText.setOrigin(0.5);
  titleText.setScrollFactor?.(0);
  overlay.add(titleText);

  const addModalButton = (
    x: number,
    y: number,
    label: string,
    color: string,
    bgColor: string,
    onClick: (btn: Phaser.GameObjects.Text) => void
  ): Phaser.GameObjects.Text => {
    const btn = ctx.add.text(x, y, label, {
      fontFamily: "'JetBrains Mono', monospace",
      fontSize: '15px',
      color,
      backgroundColor: bgColor,
      align: 'center',
      padding: { x: 14, y: 10 }
    });
    btn.setOrigin(0.5);
    btn.setScrollFactor?.(0);
    btn.setInteractive({ useHandCursor: true });
    btn.on('pointerdown', (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
      ctx.uiPointerConsumed = true;
      ev?.stopPropagation?.();
      onClick(btn);
    });
    overlay.add(btn);
    return btn;
  };

  const topY = cy - cardH / 2 + 88;
  const rowStep = 56;
  const halfCol = Math.min(78, Math.floor(cardW * 0.24));

  addModalButton(cx, topY, '▶ RESUME', '#00ffcc', '#083344', () => {
    callbacks.onResume();
  });

  addModalButton(cx, topY + rowStep, '↻ RESTART', '#fbbf24', '#422006', () => {
    callbacks.onRestart();
  });

  addModalButton(cx - halfCol, topY + rowStep * 2, getSoundLabel(), '#00ffcc', '#0f172a', (btn) => {
    useGameStore.getState().toggleMute();
    btn.setText(getSoundLabel());
  });

  addModalButton(
    cx + halfCol,
    topY + rowStep * 2,
    getHapticLabel(),
    '#00ffcc',
    '#0f172a',
    (btn) => {
      useGameStore.getState().toggleHaptics();
      btn.setText(getHapticLabel());
    }
  );

  addModalButton(cx - halfCol, topY + rowStep * 3, getFxLabel(), '#00ffcc', '#0f172a', (btn) => {
    useGameStore.getState().toggleReducedEffects();
    btn.setText(getFxLabel());
  });

  addModalButton(cx + halfCol, topY + rowStep * 3, getGhostLabel(), '#38bdf8', '#0f172a', (btn) => {
    const hasBest = Boolean(ctx.personalTrajectory);
    useGameStore.getState().toggleGhost(hasBest, ctx.swarmBuffer.size > 0);
    ctx.applyGhostMode();
    btn.setText(getGhostLabel());
  });

  addModalButton(cx, topY + rowStep * 4, getSkinLabel(), '#38bdf8', '#0f172a', (btn) => {
    useGameStore.getState().toggleHeroSkin();
    btn.setText(getSkinLabel());
  });

  addModalButton(cx, topY + rowStep * 5, '◄ EXIT', '#f87171', '#3b1118', () => {
    callbacks.onExit();
  });
}
