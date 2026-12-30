import type React from 'react';
import { soundManager } from '../audio/SoundManager';
import { getStrings } from '../i18n/strings';
import { useGameStore } from '../store';
import { useHudStore } from '../store/hudBridge';
import { deviceTiltController } from '../tools/DeviceTiltController';
import { hapticFeedback } from '../tools/HapticFeedback';
import styles from './PauseModal.module.css';

const SKIN_ORDER = ['nucleus', 'classic'] as const;

export const PauseModal: React.FC = () => {
  const isPaused = useHudStore((s) => s.isPaused);
  const callbacks = useHudStore((s) => s.callbacks);

  const locale = useGameStore((s) => s.locale ?? 'en');
  const isMuted = useGameStore((s) => s.isMuted);
  const setMuted = useGameStore((s) => s.setMuted);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const toggleHaptics = useGameStore((s) => s.toggleHaptics);
  const reducedEffects = useGameStore((s) => s.reducedEffects);
  const setReducedEffects = useGameStore((s) => s.setReducedEffects);
  const tiltEnabled = useGameStore((s) => s.tiltEnabled ?? true);
  const toggleTilt = useGameStore((s) => s.toggleTiltEnabled);
  const ghostMode = useGameStore((s) => s.ghostMode ?? (s.ghostEnabled ? 'swarm' : 'off'));
  const cycleGhostMode = useGameStore((s) => s.toggleGhost);
  const heroSkin = useGameStore((s) => s.heroSkin ?? 'nucleus');
  const setHeroSkin = useGameStore((s) => s.setHeroSkin);
  const touchScheme = useGameStore((s) => s.touchControlScheme ?? 'one-thumb');
  const setTouchControlScheme = useGameStore((s) => s.setTouchControlScheme);
  const invertAntiGravity = useGameStore((s) => s.invertTouchAntiGravity ?? true);
  const setInvertTouchAntiGravity = useGameStore((s) => s.setInvertTouchAntiGravity);

  if (!isPaused) return null;

  const isFr = locale === 'fr';
  const t = getStrings(locale);
  const effectiveTiltOn = tiltEnabled && deviceTiltController.isPermissionGranted();

  const skinLabel =
    heroSkin === 'classic'
      ? isFr
        ? 'HÉROS : CLASSIQUE'
        : 'HERO: CLASSIC'
      : isFr
        ? 'HÉROS : NOYAU'
        : 'HERO: NUCLEUS';

  const handleToggleSound = () => {
    const next = !isMuted;
    setMuted(next);
    soundManager.setMuted(next);
    if (!next) soundManager.playUiClick('toggle');
    hapticFeedback.triggerUiTap();
  };

  const handleToggleTilt = async () => {
    hapticFeedback.triggerUiTap();
    if (!effectiveTiltOn && !deviceTiltController.isPermissionGranted()) {
      const granted = await deviceTiltController.requestPermissionIfNeeded();
      if (!granted) return;
      if (!tiltEnabled) toggleTilt();
    } else {
      toggleTilt();
    }
    callbacks.onToggleTilt?.();
  };

  const handleCycleSkin = () => {
    soundManager.playUiClick('toggle');
    hapticFeedback.triggerUiTap();
    const idx = SKIN_ORDER.indexOf(heroSkin === 'classic' ? 'classic' : 'nucleus');
    const nextSkin = SKIN_ORDER[(idx + 1) % SKIN_ORDER.length];
    setHeroSkin(nextSkin);
    callbacks.onCycleSkin?.();
  };

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" data-testid="pause-modal">
      <div className={styles.card}>
        <h2 className={styles.title}>{isFr ? 'PAUSE' : 'PAUSED'}</h2>

        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => callbacks.onResume?.()}
          data-testid="pause-resume-btn"
        >
          {isFr ? 'REPRENDRE' : 'RESUME'}
        </button>

        <div className={styles.grid}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => callbacks.onRestart?.()}
            data-testid="pause-restart-btn"
          >
            {isFr ? 'RECOMMENCER' : 'RESTART'}
          </button>

          <button type="button" className={styles.secondaryBtn} onClick={handleToggleSound}>
            {isMuted ? t.hud.soundOff : t.hud.soundOn}
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              toggleHaptics();
              hapticFeedback.triggerUiTap();
            }}
          >
            {hapticsEnabled ? t.hud.hapticsOn : t.hud.hapticsOff}
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              setReducedEffects(!reducedEffects);
              soundManager.playUiClick('toggle');
              hapticFeedback.triggerUiTap();
            }}
          >
            {reducedEffects ? t.hud.fxLo : t.hud.fxHi}
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => void handleToggleTilt()}
          >
            {effectiveTiltOn ? t.hud.tiltOn : t.hud.tiltOff}
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              cycleGhostMode();
              soundManager.playUiClick('toggle');
              hapticFeedback.triggerUiTap();
              callbacks.onCycleGhost?.();
            }}
          >
            {t.ghost[ghostMode]}
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              soundManager.playUiClick('toggle');
              hapticFeedback.triggerUiTap();
              setTouchControlScheme(touchScheme === 'one-thumb' ? 'two-thumb' : 'one-thumb');
            }}
            data-testid="pause-touch-scheme-btn"
          >
            {touchScheme === 'two-thumb'
              ? isFr
                ? 'TACTILE : 2 POUCES'
                : 'TOUCH: 2-THUMB'
              : isFr
                ? 'TACTILE : 1 POUCE'
                : 'TOUCH: 1-THUMB'}
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => {
              soundManager.playUiClick('toggle');
              hapticFeedback.triggerUiTap();
              setInvertTouchAntiGravity(!invertAntiGravity);
            }}
            data-testid="pause-invert-antigrav-btn"
          >
            {invertAntiGravity
              ? isFr
                ? 'ANTI-G : INVERSÉ'
                : 'ANTI-G: INVERT'
              : isFr
                ? 'ANTI-G : FIXE'
                : 'ANTI-G: FIXED'}
          </button>

          <button
            type="button"
            className={`${styles.secondaryBtn} ${styles.secondaryBtnFull}`}
            onClick={handleCycleSkin}
          >
            {skinLabel}
          </button>

          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => callbacks.onExitToLevels?.()}
            data-testid="pause-levels-btn"
          >
            {isFr ? 'NIVEAUX' : 'LEVELS'}
          </button>

          <button
            type="button"
            className={styles.exitBtn}
            onClick={() => callbacks.onExitToMenu?.()}
            data-testid="pause-exit-btn"
          >
            {isFr ? 'MENU' : 'EXIT'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PauseModal;
