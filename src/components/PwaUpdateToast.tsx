import type React from 'react';
import { useEffect, useState } from 'react';
import { soundManager } from '../audio/SoundManager';
import { useGameStore } from '../store';
import { hapticFeedback } from '../tools/HapticFeedback';
import styles from './PwaUpdateToast.module.css';

/**
 * Discreet Maquette Épurée toast shown only in production builds when a new
 * Service Worker is ready to activate.
 */
export const PwaUpdateToast: React.FC = () => {
  const locale = useGameStore((state) => state.locale ?? 'en');
  const [updateFn, setUpdateFn] = useState<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (!import.meta.env.PROD || typeof window === 'undefined') return;
    let active = true;
    void import('virtual:pwa-register')
      .then(({ registerSW }) => {
        if (!active) return;
        const updateSW = registerSW({
          onNeedRefresh() {
            if (active) {
              setUpdateFn(() => () => updateSW(true));
            }
          }
        });
      })
      .catch(() => {
        // Ignore SW registration failure in unsupported runtimes
      });
    return () => {
      active = false;
    };
  }, []);

  if (!updateFn) return null;

  const handleRefresh = () => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    void updateFn();
  };

  return (
    <aside className={styles.toast} role="status" aria-live="polite" data-testid="pwa-update-toast">
      <span className={styles.message}>
        {locale === 'fr' ? 'Nouvelle version disponible' : 'New version available'}
      </span>
      <button type="button" className={styles.button} onClick={handleRefresh}>
        {locale === 'fr' ? 'Recharger' : 'Reload'}
      </button>
      <button
        type="button"
        className={styles.dismiss}
        aria-label={locale === 'fr' ? 'Ignorer' : 'Dismiss'}
        onClick={() => setUpdateFn(null)}
      >
        ✕
      </button>
    </aside>
  );
};

export default PwaUpdateToast;
