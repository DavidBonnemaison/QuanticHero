import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { soundManager } from '../../audio/SoundManager';
import { getNextChronoLoopLevel } from '../../data/chronoLoopLevels';
import { getNarrativeForLevel } from '../../data/cosmicNarrative';
import { getLevelMetadata } from '../../data/levels';
import { getNextSchrodingerLevel } from '../../data/schrodingerLevels';
import { getCalibratedSpectralLines, getElementSpectroscopy } from '../../data/spectroscopy';
import { getStrings } from '../../i18n/strings';
import { getQuantumChallengeLabel } from '../../mechanics/quantumChallenges';
import { getMedalDisplayInfo } from '../../services/MedalService';
import { shareReplayCard } from '../../services/ReplayCardGenerator';
import { push } from '../../shims/navigation';
import { useGameStore } from '../../store';
import { hapticFeedback } from '../../tools/HapticFeedback';
import { formatScore } from '../../tools/formatScore';
import {
  DEFAULT_CHALLENGER_NAME,
  buildDuelFromLastRun,
  encodeDuelToUrl,
  formatDuelSeconds
} from '../../tools/levelCodec';
import type { IsotopeMedal } from '../../types';
import { hexToNumber } from './MaquetteRenderer';
import type { GameSceneContext } from './types';

/**
 * Renders light Maquette Épurée HUD overlays (V1.4b / V1.7):
 * - subtle HUD pulse on level entry (zero central floating title)
 * - elevated #F6F3EC toast banner
 * - specimen-plate Element Synthesized victory overlay
 * - alabaster Pause modal with SKIN toggle
 */
const activeToastMap = new WeakMap<GameSceneContext, { destroy: () => void }>();
const activeLevelTitleMap = new WeakMap<GameSceneContext, { destroy: () => void }>();

const DISPLAY_FONT = "'Space Grotesk', 'Inter', sans-serif";
const MONO_FONT = "'JetBrains Mono', ui-monospace, monospace";

const COLOR_ALABASTER = 0xf3efe6;
const COLOR_CARD = 0xf6f3ec;
const COLOR_CAVITY = 0xe4dfd4;
const COLOR_STONE = 0xe3ddd0;
const COLOR_SLATE = 0x2f3a4d;
const COLOR_INK = 0x1f2733;
const COLOR_BORDER_LIGHT = 0xddd6c8;
const COLOR_SHADOW = 0x262a36;
const COLOR_CYAN = 0x52c4d6;
const COLOR_OCHRE = 0xd9a13b;
const COLOR_SAGE = 0x2e8b6e;
const COLOR_DANGER = 0xc94b32;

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

/**
 * Section 6.1 & Checklist 8: no central floating title banner in arena.
 * Triggers a discreet scale pulse on the Top HUD level identifier instead.
 */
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

  const reduced = isReducedMotionActive(useGameStore.getState().reducedEffects);
  const hudLevelObj = ctx.levelIdentifierText;
  if (!reduced && hudLevelObj && ctx.tweens?.add) {
    ctx.tweens.add({
      targets: hudLevelObj,
      scaleX: 1.06,
      scaleY: 1.06,
      duration: 90,
      yoyo: true,
      ease: 'Sine.easeOut'
    });
  }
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
  const startY = isCompact ? 76 : 84;
  const maxTextW = Math.max(180, camW - 56);

  const toast = ctx.add.text(startX, startY, message, {
    fontFamily: MONO_FONT,
    fontSize: isCompact ? '13px' : '15px',
    fontStyle: 'bold',
    color: '#1F2733',
    align: 'center',
    wordWrap: { width: maxTextW }
  });
  toast.setOrigin(0.5);
  toast.setScrollFactor?.(0);
  toast.setAlpha(1);
  toast.setDepth(121);

  const measuredW =
    typeof toast.displayWidth === 'number' && toast.displayWidth > 0
      ? toast.displayWidth
      : typeof toast.width === 'number' && toast.width > 0
        ? toast.width
        : message.length * (isCompact ? 9 : 11);
  const measuredH =
    typeof toast.displayHeight === 'number' && toast.displayHeight > 0
      ? toast.displayHeight
      : typeof toast.height === 'number' && toast.height > 0
        ? toast.height
        : 20;

  const pillWidth = Math.min(camW - 24, Math.max(180, Math.ceil(measuredW + 30)));
  const pillHeight = Math.max(36, Math.ceil(measuredH + 14));
  const pillShadow =
    typeof ctx.add.rectangle === 'function'
      ? ctx.add.rectangle(startX + 3, startY + 4, pillWidth, pillHeight, COLOR_SHADOW, 0.16)
      : null;
  if (pillShadow) {
    pillShadow.setOrigin?.(0.5);
    pillShadow.setScrollFactor?.(0);
    pillShadow.setDepth?.(119);
    ctx.hudContainer?.add?.(pillShadow);
  }

  const pill =
    typeof ctx.add.rectangle === 'function'
      ? ctx.add.rectangle(startX, startY, pillWidth, pillHeight, COLOR_CARD, 0.98)
      : null;
  if (pill) {
    pill.setOrigin?.(0.5);
    pill.setScrollFactor?.(0);
    pill.setStrokeStyle?.(2, COLOR_SLATE, 0.92);
    pill.setDepth?.(120);
    ctx.hudContainer?.add?.(pill);
  }
  ctx.hudContainer?.add?.(toast);

  const cleanup = () => {
    if (toast?.active !== false) toast.destroy?.();
    if (pill && pill.active !== false) pill.destroy?.();
    if (pillShadow && pillShadow.active !== false) pillShadow.destroy?.();
    if (activeToastMap.get(ctx) === handle) {
      activeToastMap.delete(ctx);
    }
  };
  const handle = { destroy: cleanup };
  activeToastMap.set(ctx, handle);

  const targets = [pillShadow, pill, toast].filter(Boolean);
  ctx.tweens.add({
    targets,
    y: startY - 8,
    alpha: 0,
    delay: 1100,
    duration: 420,
    ease: 'Cubic.easeOut',
    onComplete: cleanup
  });
}

function drawChamferedButton(
  ctx: GameSceneContext,
  overlay: Phaser.GameObjects.Container,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  opts: {
    bg: number;
    textHex: string;
    border?: number;
    fontSize?: string;
    onClick: (btn: Phaser.GameObjects.Text) => void;
  }
): Phaser.GameObjects.Text {
  type PhaserPointerEvent = { stopPropagation?: () => void } | undefined;

  let shadow: Phaser.GameObjects.Rectangle | null = null;
  let bgRect: Phaser.GameObjects.Rectangle | null = null;
  const setButtonOffset = (
    dx: number,
    dy: number,
    sdx: number,
    sdy: number,
    shadowAlpha: number
  ) => {
    bgRect?.setPosition?.(x + dx, y + dy);
    btn.setPosition?.(x + dx, y + dy);
    shadow?.setPosition?.(x + sdx, y + sdy);
    shadow?.setAlpha?.(shadowAlpha);
  };

  if (typeof ctx.add.rectangle === 'function') {
    shadow = ctx.add.rectangle(x + 2, y + 3, w, h, COLOR_SHADOW, 0.14);
    shadow.setScrollFactor?.(0);
    overlay.add(shadow);

    bgRect = ctx.add.rectangle(x, y, w, h, opts.bg, 1);
    bgRect.setScrollFactor?.(0);
    bgRect.setStrokeStyle?.(1.5, opts.border ?? COLOR_SLATE, opts.border ? 0.9 : 0.25);
    bgRect.setInteractive?.({ useHandCursor: true });
    bgRect.on?.('pointerover', () => setButtonOffset(-1, -1, 3.5, 4.5, 0.17));
    bgRect.on?.('pointerout', () => setButtonOffset(0, 0, 2, 3, 0.14));
    bgRect.on?.('pointerup', () => setButtonOffset(0, 0, 2, 3, 0.14));
    bgRect.on?.(
      'pointerdown',
      (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
        ctx.uiPointerConsumed = true;
        ev?.stopPropagation?.();
        setButtonOffset(2, 2, 1, 1, 0.1);
        soundManager.playUiClick('press');
        hapticFeedback.triggerUiTap();
        opts.onClick(btn);
      }
    );
    overlay.add(bgRect);
  }

  const btn = ctx.add.text(x, y, label, {
    fontFamily: DISPLAY_FONT,
    fontSize: opts.fontSize ?? '14px',
    fontStyle: 'bold',
    color: opts.textHex,
    align: 'center',
    wordWrap: { width: Math.max(80, w - 12) }
  });
  btn.setOrigin(0.5);
  btn.setScrollFactor?.(0);
  btn.setInteractive({ useHandCursor: true });
  btn.on?.('pointerover', () => setButtonOffset(-1, -1, 3.5, 4.5, 0.17));
  btn.on?.('pointerout', () => setButtonOffset(0, 0, 2, 3, 0.14));
  btn.on?.('pointerup', () => setButtonOffset(0, 0, 2, 3, 0.14));
  btn.on('pointerdown', (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
    ctx.uiPointerConsumed = true;
    ev?.stopPropagation?.();
    setButtonOffset(2, 2, 1, 1, 0.1);
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    opts.onClick(btn);
  });
  overlay.add(btn);
  return btn;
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

  const backdrop = ctx.add.rectangle(camW / 2, camH / 2, camW, camH, COLOR_ALABASTER, 0.84);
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

  const cardW = Math.min(540, camW - 28);
  const isCompact = cardW < 460;
  const cardH = Math.min(camH - 36, activeDuel ? (isCompact ? 480 : 420) : isCompact ? 500 : 440);
  const cx = camW / 2;
  const cy = camH / 2;

  const cardShadow = ctx.add.rectangle(cx + 5, cy + 7, cardW, cardH, COLOR_SHADOW, 0.16);
  cardShadow.setScrollFactor?.(0);
  overlay.add(cardShadow);

  const cardBg = ctx.add.rectangle(cx, cy, cardW, cardH, COLOR_CARD, 0.99);
  cardBg.setScrollFactor?.(0);
  cardBg.setStrokeStyle?.(2, COLOR_SLATE, 0.92);
  cardBg.setInteractive();
  cardBg.on('pointerdown', (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
    ctx.uiPointerConsumed = true;
    ev?.stopPropagation?.();
  });
  overlay.add(cardBg);

  const innerFrame = ctx.add.rectangle(cx, cy, cardW - 10, cardH - 10, COLOR_CARD, 0);
  innerFrame.setScrollFactor?.(0);
  innerFrame.setStrokeStyle?.(1, COLOR_BORDER_LIGHT, 1);
  overlay.add(innerFrame);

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

    const verdictBanner = ctx.add.rectangle(
      cx,
      cy - cardH / 2 + 44,
      cardW - 36,
      44,
      isVictory ? COLOR_SAGE : COLOR_DANGER,
      1
    );
    verdictBanner.setScrollFactor?.(0);
    overlay.add(verdictBanner);

    const verdictText = ctx.add.text(
      cx,
      cy - cardH / 2 + 44,
      isVictory ? t.duel.victoryBadge(deltaStr) : t.duel.defeatBadge(deltaStr),
      {
        fontFamily: DISPLAY_FONT,
        fontSize: isCompact ? '18px' : '22px',
        fontStyle: 'bold',
        color: '#F6F3EC',
        align: 'center',
        wordWrap: { width: cardW - 48 }
      }
    );
    verdictText.setOrigin(0.5);
    verdictText.setScrollFactor?.(0);
    overlay.add(verdictText);

    const subtitleText = ctx.add.text(
      cx,
      cy - cardH / 2 + 94,
      isVictory
        ? t.duel.youBeat(activeDuel.challengerName, deltaStr)
        : t.duel.rivalTime(
            activeDuel.challengerName,
            formatDuelSeconds(activeDuel.challengerTimeMs)
          ),
      {
        fontFamily: MONO_FONT,
        fontSize: isCompact ? '14px' : '16px',
        fontStyle: 'bold',
        color: '#1F2733',
        align: 'center',
        wordWrap: { width: cardW - 36 }
      }
    );
    subtitleText.setOrigin(0.5);
    subtitleText.setScrollFactor?.(0);
    overlay.add(subtitleText);

    const medalInfo = getMedalDisplayInfo(medal, locale);
    const statsText = ctx.add.text(
      cx,
      cy - cardH / 2 + 132,
      `${formatScore(elapsedMs)}  ·  ${t.hud.jumps(ctx.jumpCount)}  ·  ${medalInfo.symbol} ${medalInfo.shortLabel}`,
      {
        fontFamily: MONO_FONT,
        fontSize: isCompact ? '13px' : '15px',
        color: '#596270',
        align: 'center',
        wordWrap: { width: cardW - 36 }
      }
    );
    statsText.setOrigin(0.5);
    statsText.setScrollFactor?.(0);
    overlay.add(statsText);

    const btnW = Math.min(280, cardW - 48);
    drawChamferedButton(
      ctx,
      overlay,
      cx,
      cy + 14,
      btnW,
      46,
      isVictory ? `⚔ ${t.duel.sendRevengeLink}` : `⚔ ${t.duel.challengeFriend.toUpperCase()}`,
      {
        bg: COLOR_OCHRE,
        textHex: '#1F2733',
        border: COLOR_SLATE,
        fontSize: isCompact ? '13px' : '15px',
        onClick: () => openDuelShare(isVictory)
      }
    );

    drawChamferedButton(ctx, overlay, cx, cy + 74, btnW, 42, `↓ ${t.hud.shareCardButton}`, {
      bg: COLOR_STONE,
      textHex: '#1F2733',
      border: COLOR_SLATE,
      fontSize: '13px',
      onClick: triggerShareCard
    });

    const halfBtnW = Math.floor((btnW - 12) / 2);
    drawChamferedButton(
      ctx,
      overlay,
      cx - halfBtnW / 2 - 6,
      cy + 136,
      halfBtnW,
      42,
      `↻ ${t.duel.rematch.toUpperCase()}`,
      {
        bg: COLOR_SLATE,
        textHex: '#F6F3EC',
        fontSize: '13px',
        onClick: () => {
          useGameStore.getState().setPendingDuelShare(null);
          if (ctx.levelCompleteOverlay) {
            ctx.levelCompleteOverlay.destroy();
            ctx.levelCompleteOverlay = null;
          }
          ctx.isLevelCompleted = false;
          ctx.canAdvanceLevel = false;
          ctx.quickRespawn();
        }
      }
    );

    drawChamferedButton(
      ctx,
      overlay,
      cx + halfBtnW / 2 + 6,
      cy + 136,
      halfBtnW,
      42,
      t.hud.levelsButton,
      {
        bg: COLOR_CARD,
        textHex: '#1F2733',
        border: COLOR_SLATE,
        fontSize: '13px',
        onClick: () => {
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
      }
    );
  } else {
    const symbol = ctx.levelData.symbol || '?';
    const atom = ctx.levelData.atom || 'Element';
    const wrapW = Math.max(200, cardW - 36);
    const specInfo = getElementSpectroscopy(symbol || ctx.levelData.id || 1);
    const zNum = specInfo.z;
    const spectralLines = getCalibratedSpectralLines(zNum);
    let cursorY = cy - cardH / 2 + 24;

    const headerText = ctx.add.text(
      cx,
      cursorY,
      t.hud.elementSynthesized(symbol, atom.toUpperCase()),
      {
        fontFamily: DISPLAY_FONT,
        fontSize: isCompact ? '14px' : '17px',
        fontStyle: 'bold',
        color: '#1F2733',
        align: 'center',
        wordWrap: { width: wrapW }
      }
    );
    headerText.setOrigin(0.5);
    headerText.setScrollFactor?.(0);
    overlay.add(headerText);
    cursorY += isCompact ? 28 : 30;

    // Calibrated spectral bar on recessed track (V1.4b)
    if (typeof ctx.add.graphics === 'function') {
      const specGfx = ctx.add.graphics();
      specGfx.setScrollFactor?.(0);
      const barW = Math.min(wrapW - 12, 340);
      const barH = 12;
      const barX = cx - barW / 2;
      const barY = cursorY - barH / 2;
      specGfx.fillStyle(COLOR_CAVITY, 1);
      specGfx.fillRect(barX, barY, barW, barH);
      specGfx.lineStyle(1, COLOR_BORDER_LIGHT, 1);
      specGfx.strokeRect?.(barX, barY, barW, barH);
      for (const line of spectralLines) {
        const lx = barX + 4 + line.position * (barW - 8);
        specGfx.fillStyle(hexToNumber(line.color), 0.96);
        specGfx.fillRect(lx - 1.5, barY + 1, 3, barH - 2);
      }
      overlay.add(specGfx);
    }
    cursorY += 18;

    // Recessed trajectory plateau (V1.4b)
    const mapW = Math.min(wrapW, 420);
    const mapH = isCompact ? 116 : 128;
    const mapLeft = Math.round(cx - mapW / 2);
    const mapTop = Math.round(cursorY);
    if (typeof ctx.add.graphics === 'function') {
      const mapGfx = ctx.add.graphics();
      mapGfx.setScrollFactor?.(0);
      mapGfx.fillStyle(COLOR_CAVITY, 1);
      mapGfx.fillRect(mapLeft, mapTop, mapW, mapH);
      // Inner top-left shadow + bottom-right bright rim
      mapGfx.fillStyle(COLOR_SHADOW, 0.14);
      mapGfx.fillRect(mapLeft, mapTop, mapW, 3);
      mapGfx.fillRect(mapLeft, mapTop, 3, mapH);
      mapGfx.lineStyle(1, 0xffffff, 0.8);
      mapGfx.lineBetween?.(mapLeft, mapTop + mapH, mapLeft + mapW, mapTop + mapH);
      mapGfx.lineBetween?.(mapLeft + mapW, mapTop, mapLeft + mapW, mapTop + mapH);

      const lvlW = Math.max(1, ctx.levelData.width || 800);
      const lvlH = Math.max(1, ctx.levelData.height || 600);
      const pad = 12;
      const scale = Math.min((mapW - pad * 2) / lvlW, (mapH - pad * 2) / lvlH);
      const offX = mapLeft + (mapW - lvlW * scale) / 2;
      const offY = mapTop + (mapH - lvlH * scale) / 2;
      const mx = (wx: number) => offX + wx * scale;
      const my = (wy: number) => offY + wy * scale;

      for (const p of ctx.levelData.platforms ?? []) {
        const pColor =
          p.phase === 'cyan' ? COLOR_CYAN : p.phase === 'magenta' ? 0x9a3d94 : 0xcfc8ba;
        mapGfx.fillStyle(pColor, 0.72);
        mapGfx.fillRect(
          mx(p.x),
          my(p.y),
          Math.max(3, p.width * scale),
          Math.max(2, p.height * scale)
        );
      }

      const frames = ctx.ghostRecorder?.getFrames?.() ?? [];
      if (frames.length >= 2) {
        // Double stroke: slate core + ochre speed accent (V1.4b)
        mapGfx.lineStyle(3.2, COLOR_SLATE, 0.95);
        mapGfx.beginPath();
        mapGfx.moveTo(mx(frames[0].x), my(frames[0].y));
        for (let i = 1; i < frames.length; i++) {
          mapGfx.lineTo(mx(frames[i].x), my(frames[i].y));
        }
        mapGfx.strokePath();

        mapGfx.lineStyle(1.4, COLOR_OCHRE, 0.95);
        mapGfx.beginPath();
        mapGfx.moveTo(mx(frames[0].x), my(frames[0].y));
        for (let i = 1; i < frames.length; i++) {
          mapGfx.lineTo(mx(frames[i].x), my(frames[i].y));
        }
        mapGfx.strokePath();
      }

      const startPos = ctx.levelData.player?.position;
      if (startPos) {
        mapGfx.fillStyle(COLOR_CYAN, 1);
        mapGfx.fillCircle(mx(startPos.x), my(startPos.y), 3.5);
      }
      const doorPos = ctx.levelData.door;
      if (doorPos) {
        mapGfx.lineStyle(2, COLOR_SLATE, 0.92);
        mapGfx.strokeCircle(mx(doorPos.x - 48), my(doorPos.y - 64), 6);
        mapGfx.lineStyle(1.5, COLOR_CYAN, 0.95);
        mapGfx.strokeCircle(mx(doorPos.x - 48), my(doorPos.y - 64), 3.2);
      }
      overlay.add(mapGfx);
    }
    cursorY += mapH + 18;

    // Telemetry + 3 flat geometric brass stars (V1.4b)
    let deltaLabel = t.hud.newRecord;
    if (prevBestMs > 0) {
      const diffSec = (elapsedMs - prevBestMs) / 1000;
      const sign = diffSec <= 0 ? '-' : '+';
      deltaLabel = `${sign}${Math.abs(diffSec).toFixed(2)}s`;
    }

    const starCount = medal === 'gold' ? 3 : medal === 'silver' ? 2 : 1;
    const starsStr = `${'★'.repeat(starCount)}${'☆'.repeat(3 - starCount)}`;
    const timeText = ctx.add.text(
      cx,
      cursorY,
      `${formatScore(elapsedMs)}  ·  ${starsStr}  ·  ${t.hud.jumps(ctx.jumpCount)}`,
      {
        fontFamily: MONO_FONT,
        fontSize: isCompact ? '14px' : '16px',
        fontStyle: 'bold',
        color: '#1F2733',
        align: 'center',
        wordWrap: { width: wrapW }
      }
    );
    timeText.setOrigin(0.5);
    timeText.setScrollFactor?.(0);
    overlay.add(timeText);
    cursorY += 22;

    const subStats = ctx.add.text(
      cx,
      cursorY,
      `${t.hud.rec} ${formatScore(bestMs)} · ${deltaLabel}`,
      {
        fontFamily: MONO_FONT,
        fontSize: '12px',
        color: prevBestMs === 0 || elapsedMs <= prevBestMs ? '#2E8B6E' : '#596270',
        align: 'center',
        wordWrap: { width: wrapW }
      }
    );
    subStats.setOrigin(0.5);
    subStats.setScrollFactor?.(0);
    overlay.add(subStats);
    cursorY += 22;

    const isCoherentRun = ctx.coherenceSystem?.isCoherentRun?.() ?? false;
    const styleScore = ctx.coherenceSystem?.getStyleScore?.() ?? 0;
    if (isCoherentRun) {
      const isFr = (store.locale ?? 'en') === 'fr';
      const baseCoherent = isFr ? 'SÉQUENCE COHÉRENTE' : 'COHERENT RUN';
      const coherentLabel =
        styleScore > 0 ? `${baseCoherent} · ${isFr ? 'FLUX' : 'FLOW'} ${styleScore}` : baseCoherent;
      const coherentBadge = ctx.add.text(cx, cursorY, coherentLabel, {
        fontFamily: MONO_FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#1F2733',
        backgroundColor: '#D9A13B',
        padding: { x: 8, y: 3 }
      });
      coherentBadge.setOrigin(0.5);
      coherentBadge.setScrollFactor?.(0);
      overlay.add(coherentBadge);
      cursorY += 24;
    }

    // Unified 3 objectives (✓ Clear / ★ Gold / ◆ Challenge)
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

    const objRows: Array<{ label: string; color: string }> = [
      { label: `✓ ${t.hud.objectiveClear}`, color: '#2E8B6E' },
      {
        label: `★ ${t.hud.objectiveGold(parTimeFormatted)}`,
        color: isGoldDone ? '#B07D20' : '#8C877B'
      }
    ];
    if (challengeSpec) {
      const challengeLabel = getQuantumChallengeLabel(challengeSpec, locale);
      objRows.push({
        label: `◆ ${t.hud.objectiveChallengePrefix} ${challengeLabel}`,
        color: isChallengeDone ? '#1C8EA6' : '#8C877B'
      });
    }

    for (const row of objRows) {
      const objText = ctx.add.text(cx, cursorY, row.label, {
        fontFamily: MONO_FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: row.color,
        align: 'center',
        wordWrap: { width: wrapW }
      });
      objText.setOrigin(0.5);
      objText.setScrollFactor?.(0);
      overlay.add(objText);
      cursorY += 17;
    }

    const currentLvl = Number(ctx.levelData.id) || 1;
    const narrativeLine = getNarrativeForLevel(currentLvl)[0] ?? '';
    if (narrativeLine) {
      const narrativeText = ctx.add.text(cx, cursorY + 4, narrativeLine, {
        fontFamily: "'Inter', sans-serif",
        fontSize: '11px',
        color: '#596270',
        align: 'center',
        wordWrap: { width: wrapW }
      });
      narrativeText.setOrigin(0.5);
      narrativeText.setScrollFactor?.(0);
      overlay.add(narrativeText);
      cursorY += 24;
    }

    // Bottom action buttons anchored cleanly inside card
    const bottomRowY = cy + cardH / 2 - 30;
    const upperRowY = bottomRowY - 46;
    const halfW = Math.floor((wrapW - 10) / 2);

    drawChamferedButton(
      ctx,
      overlay,
      cx - halfW / 2 - 5,
      upperRowY,
      halfW,
      36,
      `⚔ ${t.duel.challengeFriend.toUpperCase()}`,
      {
        bg: COLOR_OCHRE,
        textHex: '#1F2733',
        border: COLOR_SLATE,
        fontSize: isCompact ? '11px' : '12px',
        onClick: () => openDuelShare(false)
      }
    );

    drawChamferedButton(
      ctx,
      overlay,
      cx + halfW / 2 + 5,
      upperRowY,
      halfW,
      36,
      `↓ ${t.hud.shareCardButton}`,
      {
        bg: COLOR_CARD,
        textHex: '#1F2733',
        border: COLOR_SLATE,
        fontSize: isCompact ? '11px' : '12px',
        onClick: triggerShareCard
      }
    );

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

    drawChamferedButton(
      ctx,
      overlay,
      cx - halfW / 2 - 5,
      bottomRowY,
      halfW,
      40,
      t.hud.retryButton,
      {
        bg: COLOR_STONE,
        textHex: '#1F2733',
        border: COLOR_SLATE,
        fontSize: '13px',
        onClick: () => {
          if (ctx.levelCompleteOverlay) {
            ctx.levelCompleteOverlay.destroy();
            ctx.levelCompleteOverlay = null;
          }
          ctx.isLevelCompleted = false;
          ctx.canAdvanceLevel = false;
          ctx.quickRespawn(undefined, { fullRestart: true });
        }
      }
    );

    drawChamferedButton(ctx, overlay, cx + halfW / 2 + 5, bottomRowY, halfW, 40, primaryLabel, {
      bg: COLOR_SLATE,
      textHex: '#F6F3EC',
      fontSize: '13px',
      onClick: () => {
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
    });
  }

  // Matte geometric celebratory shards on Gold / PB (zero neon flash, skipped under reducedEffects)
  const isNewPb = prevBestMs === 0 || elapsedMs <= prevBestMs;
  const isGold = medal === 'gold';
  if ((isNewPb || isGold) && !store.reducedEffects && ctx.add?.circle && ctx.tweens?.add) {
    const palette = [COLOR_SLATE, COLOR_OCHRE, COLOR_CYAN];
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 * i) / 8;
      const dist = 100 + (i % 2) * 38;
      const p = ctx.add.circle(cx, cy, 4, palette[i % palette.length], 0.85);
      p.setScrollFactor?.(0);
      p.setDepth?.(205);
      overlay.add(p);
      ctx.tweens.add({
        targets: p,
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.25,
        duration: 500,
        ease: 'Cubic.easeOut',
        onComplete: () => p.destroy()
      });
    }
  }

  if (ctx.tweens?.add) {
    ctx.tweens.add({
      targets: overlay,
      alpha: 1,
      duration: 220,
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

  const backdrop = ctx.add.rectangle(camW / 2, camH / 2, camW, camH, COLOR_ALABASTER, 0.78);
  backdrop.setScrollFactor?.(0);
  backdrop.setInteractive();
  backdrop.on('pointerdown', (_p: unknown, _lx: unknown, _ly: unknown, ev?: PhaserPointerEvent) => {
    ctx.uiPointerConsumed = true;
    ev?.stopPropagation?.();
  });
  overlay.add(backdrop);

  const cardW = Math.min(340, camW - 28);
  const cardH = Math.min(436, camH - 40);
  const cx = camW / 2;
  const cy = camH / 2;

  const cardShadow = ctx.add.rectangle(cx + 4, cy + 6, cardW, cardH, COLOR_SHADOW, 0.16);
  cardShadow.setScrollFactor?.(0);
  overlay.add(cardShadow);

  const cardBg = ctx.add.rectangle(cx, cy, cardW, cardH, COLOR_CARD, 0.99);
  cardBg.setScrollFactor?.(0);
  cardBg.setStrokeStyle?.(2, COLOR_SLATE, 0.92);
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
  const getTiltLabel = () => {
    const s = getHudStrings().hud;
    return (useGameStore.getState().tiltEnabled ?? true) ? s.tiltOn : s.tiltOff;
  };
  const getGhostLabel = () => {
    const s = getHudStrings();
    const state = useGameStore.getState();
    const mode = state.ghostMode ?? (state.ghostEnabled ? 'swarm' : 'off');
    return s.ghost[mode];
  };
  const getSkinLabel = () => {
    const s = getHudStrings().hud;
    const isFr = (useGameStore.getState().locale ?? 'en') === 'fr';
    const skin = useGameStore.getState().heroSkin ?? 'nucleus';
    const labels: Record<string, string> = {
      nucleus: isFr ? 'HÉROS : NOYAU' : 'HERO: NUCLEUS',
      pico: isFr ? 'HÉROS : PICO' : 'HERO: PICO',
      gameboy: s.skinGameboy,
      megabit: isFr ? 'HÉROS : MÉGABIT' : 'HERO: MEGABIT',
      astronaut: isFr ? 'HÉROS : ASTRO' : 'HERO: ASTRO',
      cybercat: isFr ? 'HÉROS : CHAT' : 'HERO: CAT',
      hazmat: isFr ? 'HÉROS : HAZMAT' : 'HERO: HAZMAT',
      samurai: isFr ? 'HÉROS : RONIN' : 'HERO: RONIN',
      bot: isFr ? 'HÉROS : ROBOT' : 'HERO: BOT',
      wizard: isFr ? 'HÉROS : MAGE' : 'HERO: WIZARD',
      ninja: isFr ? 'HÉROS : NINJA' : 'HERO: NINJA',
      neo: s.skinNeo,
      quantum: s.skinQuantum,
      classic: s.skinClassic
    };
    return labels[skin] ?? (isFr ? 'HÉROS : NOYAU' : 'HERO: NUCLEUS');
  };

  const locale = useGameStore.getState().locale ?? 'en';
  const isFr = locale === 'fr';
  const titleText = ctx.add.text(cx, cy - cardH / 2 + 34, isFr ? 'PAUSE' : 'PAUSED', {
    fontFamily: DISPLAY_FONT,
    fontSize: '22px',
    fontStyle: 'bold',
    color: '#1F2733',
    align: 'center'
  });
  titleText.setOrigin(0.5);
  titleText.setScrollFactor?.(0);
  overlay.add(titleText);

  const topY = cy - cardH / 2 + 88;
  const rowStep = 54;
  const fullW = cardW - 44;
  const colW = Math.floor((fullW - 10) / 2);
  const colOffset = colW / 2 + 5;

  drawChamferedButton(ctx, overlay, cx, topY, fullW, 42, isFr ? '▶ REPRENDRE' : '▶ RESUME', {
    bg: COLOR_SLATE,
    textHex: '#F6F3EC',
    fontSize: '15px',
    onClick: () => callbacks.onResume()
  });

  drawChamferedButton(
    ctx,
    overlay,
    cx,
    topY + rowStep,
    fullW,
    40,
    isFr ? '↻ RECOMMENCER' : '↻ RESTART',
    {
      bg: COLOR_STONE,
      textHex: '#1F2733',
      border: COLOR_SLATE,
      fontSize: '14px',
      onClick: () => callbacks.onRestart()
    }
  );

  drawChamferedButton(ctx, overlay, cx - colOffset, topY + rowStep * 2, colW, 38, getSoundLabel(), {
    bg: 0xe7e2d7,
    textHex: '#1F2733',
    border: COLOR_SLATE,
    fontSize: '12px',
    onClick: (btn) => {
      useGameStore.getState().toggleMute();
      btn.setText(getSoundLabel());
    }
  });

  drawChamferedButton(
    ctx,
    overlay,
    cx + colOffset,
    topY + rowStep * 2,
    colW,
    38,
    getHapticLabel(),
    {
      bg: 0xe7e2d7,
      textHex: '#1F2733',
      border: COLOR_SLATE,
      fontSize: '12px',
      onClick: (btn) => {
        useGameStore.getState().toggleHaptics();
        btn.setText(getHapticLabel());
      }
    }
  );

  drawChamferedButton(ctx, overlay, cx - colOffset, topY + rowStep * 3, colW, 38, getFxLabel(), {
    bg: 0xe7e2d7,
    textHex: '#1F2733',
    border: COLOR_SLATE,
    fontSize: '12px',
    onClick: (btn) => {
      useGameStore.getState().toggleReducedEffects();
      btn.setText(getFxLabel());
    }
  });

  drawChamferedButton(ctx, overlay, cx + colOffset, topY + rowStep * 3, colW, 38, getGhostLabel(), {
    bg: 0xe7e2d7,
    textHex: '#1F2733',
    border: COLOR_SLATE,
    fontSize: '12px',
    onClick: (btn) => {
      const hasBest = Boolean(ctx.personalTrajectory);
      useGameStore.getState().toggleGhost(hasBest, ctx.swarmBuffer.size > 0);
      ctx.applyGhostMode();
      btn.setText(getGhostLabel());
    }
  });

  drawChamferedButton(ctx, overlay, cx - colOffset, topY + rowStep * 4, colW, 38, getSkinLabel(), {
    bg: 0xe7e2d7,
    textHex: '#1F2733',
    border: COLOR_SLATE,
    fontSize: '12px',
    onClick: (btn) => {
      useGameStore.getState().toggleHeroSkin();
      btn.setText(getSkinLabel());
    }
  });

  drawChamferedButton(ctx, overlay, cx + colOffset, topY + rowStep * 4, colW, 38, getTiltLabel(), {
    bg: 0xe7e2d7,
    textHex: '#1F2733',
    border: COLOR_SLATE,
    fontSize: '12px',
    onClick: (btn) => {
      const store = useGameStore.getState();
      const nextEnabled = !(store.tiltEnabled ?? true);
      if (nextEnabled) {
        void ctx.deviceTilt?.requestPermissionIfNeeded?.().then((granted) => {
          const finalEnabled = granted || !ctx.deviceTilt?.requiresPermission?.();
          useGameStore.getState().setTiltEnabled(finalEnabled);
          ctx.deviceTilt?.setEnabled?.(finalEnabled);
          if (btn.active !== false) btn.setText(getTiltLabel());
        });
      } else {
        store.setTiltEnabled(false);
        ctx.deviceTilt?.setEnabled?.(false);
        btn.setText(getTiltLabel());
      }
    }
  });

  drawChamferedButton(
    ctx,
    overlay,
    cx,
    topY + rowStep * 5,
    fullW,
    40,
    isFr ? '◄ QUITTER' : '◄ EXIT',
    {
      bg: COLOR_CARD,
      textHex: '#C94B32',
      border: COLOR_DANGER,
      fontSize: '14px',
      onClick: () => callbacks.onExit()
    }
  );
}
