import QRCode from 'qrcode';
import type React from 'react';
import { useEffect, useState } from 'react';
import { soundManager } from '../audio/SoundManager';
import { getCachedLevel, getLevelMetadata, loadLevel } from '../data/levels';
import { getStrings } from '../i18n/strings';
import { useGameStore } from '../store';
import { hapticFeedback } from '../tools/HapticFeedback';
import {
  DEFAULT_CHALLENGER_NAME,
  encodeDuelToUrl,
  formatDuelSeconds,
  sanitizeChallengerName
} from '../tools/levelCodec';
import { useReducedMotion } from '../tools/useReducedMotion';
import type { DuelChallenge, LevelData } from '../types';
import styles from './ShareModal.module.css';
import TrajectoryPreview from './TrajectoryPreview';

export interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  duel?: DuelChallenge;
  isRevenge?: boolean;
  onPlay?: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  duel,
  isRevenge = false,
  onPlay
}) => {
  const locale = useGameStore((state) => state.locale ?? 'en');
  const reducedEffects = useReducedMotion();
  const t = getStrings(locale);

  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [previewLevel, setPreviewLevel] = useState<LevelData | null>(null);
  const [challengerName, setChallengerName] = useState<string>(
    duel?.challengerName || DEFAULT_CHALLENGER_NAME
  );

  useEffect(() => {
    if (isOpen && duel) {
      setChallengerName(duel.challengerName || DEFAULT_CHALLENGER_NAME);
    }
  }, [isOpen, duel]);

  useEffect(() => {
    if (!isOpen || !duel || !duel.ghostTrajectory) {
      setPreviewLevel(null);
      return;
    }
    if (duel.kind === 'custom') {
      setPreviewLevel(duel.level);
      return;
    }
    if (duel.kind === 'campaign') {
      const cached = getCachedLevel(duel.levelId);
      if (cached) {
        setPreviewLevel(cached);
        return;
      }
      let cancelled = false;
      void loadLevel(duel.levelId).then((lvl) => {
        if (!cancelled) setPreviewLevel(lvl ?? null);
      });
      return () => {
        cancelled = true;
      };
    }
    setPreviewLevel(null);
  }, [isOpen, duel]);

  useEffect(() => {
    if (!isOpen || !duel) {
      setCopied(false);
      return;
    }

    const effectiveDuel: DuelChallenge = {
      ...duel,
      challengerName: sanitizeChallengerName(challengerName)
    };
    const url = encodeDuelToUrl(effectiveDuel);
    setShareUrl(url);
    if (!url) return;

    let isCancelled = false;
    QRCode.toDataURL(url, {
      width: 260,
      margin: 2,
      color: {
        dark: '#2F3A4D',
        light: '#FFFFFF'
      },
      errorCorrectionLevel: 'M'
    })
      .then((dataUrl) => {
        if (!isCancelled) {
          setQrCodeDataUrl(dataUrl);
        }
      })
      .catch((err) => {
        console.error('Failed to generate QR Code:', err);
      });

    return () => {
      isCancelled = true;
    };
  }, [isOpen, duel, challengerName]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundManager.playUiClick('back');
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !duel) {
    return null;
  }

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleClose = () => {
    soundManager.playUiClick('back');
    hapticFeedback.triggerUiTap();
    onClose();
  };

  const handleCopy = async () => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    if (!canNativeShare) {
      await handleCopy();
      return;
    }
    try {
      const sanitizedTag = sanitizeChallengerName(challengerName);
      const title = isRevenge ? t.duel.shareTitleRevenge : t.duel.shareTitleDuel;
      const text = t.duel.shareText(sanitizedTag, formatDuelSeconds(duel.challengerTimeMs));
      await navigator.share({ title, text, url: shareUrl });
    } catch {
      // User cancelled share sheet or share failed
    }
  };

  const handlePlay = () => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    onPlay?.();
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const duelBadgeText = (() => {
    if (duel.kind === 'campaign') {
      const meta = getLevelMetadata(duel.levelId);
      return meta ? `${meta.symbol} ${meta.atom} (#${duel.levelId})` : `Z=${duel.levelId}`;
    }
    if (duel.kind === 'daily') {
      return t.duel.dailyBadge(duel.dateKey);
    }
    return `${duel.level.symbol || '?'} ${duel.level.atom || 'Quantum Lab'}`;
  })();

  return (
    <div
      className={styles.backdrop}
      onClick={handleBackdropClick}
      data-testid="share-modal-backdrop"
    >
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
      >
        <button
          type="button"
          className={styles.closeButton}
          onClick={handleClose}
          aria-label={t.duel.closeAria}
        >
          ✕
        </button>

        <div className={styles.header}>
          <h2 id="share-modal-title" className={styles.title}>
            {isRevenge ? t.duel.modalTitleRevenge : t.duel.modalTitleDuel}
          </h2>
          <p className={styles.subtitle}>{t.duel.modalSubtitle}</p>
        </div>

        <div className={styles.levelInfo}>
          <div className={styles.atomBadge}>{duelBadgeText}</div>
          <div className={styles.authorRecord}>
            {sanitizeChallengerName(challengerName)} — {formatDuelSeconds(duel.challengerTimeMs)} •{' '}
            {t.hud.jumps(duel.challengerJumps)}
          </div>
          {duel.ghostTrajectory && (
            <div className={styles.ghostBadge}>
              {t.duel.ghostIncluded.replace(/^★\s+/, '★\u00A0').replace(/\s+★$/, '\u00A0★')}
            </div>
          )}
          {duel.ghostTrajectory && previewLevel && (
            <div className={styles.previewWrap}>
              <TrajectoryPreview
                level={previewLevel}
                ghostTrajectory={duel.ghostTrajectory}
                reducedEffects={reducedEffects}
                compact
              />
            </div>
          )}
          <div className={styles.duelTagRow}>
            <label htmlFor="duel-tag-input" className={styles.duelTagLabel}>
              {t.duel.nicknameLabel}:
            </label>
            <input
              id="duel-tag-input"
              type="text"
              maxLength={12}
              value={challengerName}
              placeholder={t.duel.nicknamePlaceholder}
              onChange={(e) => setChallengerName(e.target.value)}
              className={styles.duelTagInput}
              aria-label={t.duel.nicknameLabel}
            />
          </div>
        </div>

        <div className={styles.qrContainer}>
          <div className={styles.qrCard}>
            {qrCodeDataUrl ? (
              <img
                src={qrCodeDataUrl}
                alt="Duel QR Code"
                className={styles.qrImage}
                data-testid="qr-code-image"
              />
            ) : (
              <div className={styles.qrLoading}>{t.duel.qrGenerating}</div>
            )}
          </div>
          <div className={styles.qrHint}>{t.duel.qrHint}</div>
        </div>

        <div className={styles.urlSection}>
          <div className={styles.inputGroup}>
            <input
              type="text"
              readOnly
              value={shareUrl}
              className={styles.urlInput}
              aria-label={t.duel.duelUrlAria}
              onFocus={(e) => e.target.select()}
            />
            <button type="button" className={styles.copyButton} onClick={handleCopy}>
              {t.duel.copyLink}
            </button>
          </div>
          {copied && (
            <div className={styles.toast} role="status" aria-live="polite">
              {t.duel.linkCopied}
            </div>
          )}
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={`${styles.actionButton} ${styles.cancelButton}`}
            onClick={handleClose}
          >
            {t.duel.closeLabel}
          </button>
          {canNativeShare && (
            <button
              type="button"
              className={`${styles.actionButton} ${styles.nativeShareButton}`}
              onClick={handleNativeShare}
            >
              {t.duel.shareNative} ↗
            </button>
          )}
          {onPlay && (
            <button
              type="button"
              className={`${styles.actionButton} ${styles.playButton}`}
              onClick={handlePlay}
            >
              {t.duel.playChallenge}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
