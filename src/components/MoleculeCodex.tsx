import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { soundManager } from '../audio/SoundManager';
import { SECRET_MOLECULES, findMoleculeByElements } from '../data/molecules';
import { getElementSpectroscopy } from '../data/spectroscopy';
import { type Locale, getStrings } from '../i18n/strings';
import { getMedalDisplayInfo } from '../services/MedalService';
import { useGameStore } from '../store';
import formatScore from '../tools/formatScore';
import type { IsotopeMedal, ScoreItem } from '../types';
import styles from './MoleculeCodex.module.css';

export interface MoleculeCodexProps {
  isOpen: boolean;
  onClose: () => void;
  unlockedMolecules: string[];
  moleculeScores: Record<string, ScoreItem>;
  locale: Locale;
  onPlayMolecule: (moleculeId: string) => void;
}

function MatteMoleculeDiagram({
  id,
  size = 48
}: { id: string; size?: number }): React.ReactElement {
  const isBent = id === 'H2O' || id === 'SiO2' || id === 'NH3';
  const isLinear3 = id === 'CO2' || id === 'UF6';
  const h = Math.round(size * 0.56);

  if (isBent) {
    return (
      <svg viewBox="0 0 64 36" width={size} height={h} aria-hidden="true">
        <line
          x1="32"
          y1="12"
          x2="14"
          y2="26"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.88"
        />
        <line
          x1="32"
          y1="12"
          x2="50"
          y2="26"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.88"
        />
        <circle cx="32" cy="12" r="7" fill="currentColor" />
        <circle cx="14" cy="26" r="5" fill="currentColor" opacity="0.92" />
        <circle cx="50" cy="26" r="5" fill="currentColor" opacity="0.92" />
      </svg>
    );
  }
  if (isLinear3) {
    return (
      <svg viewBox="0 0 64 36" width={size} height={h} aria-hidden="true">
        <line
          x1="12"
          y1="15"
          x2="52"
          y2="15"
          stroke="currentColor"
          strokeWidth="2.5"
          opacity="0.85"
        />
        <line
          x1="12"
          y1="21"
          x2="52"
          y2="21"
          stroke="currentColor"
          strokeWidth="2.5"
          opacity="0.85"
        />
        <circle cx="12" cy="18" r="5.2" fill="currentColor" opacity="0.92" />
        <circle cx="32" cy="18" r="7.2" fill="currentColor" />
        <circle cx="52" cy="18" r="5.2" fill="currentColor" opacity="0.92" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 36" width={size} height={h} aria-hidden="true">
      <line
        x1="18"
        y1="18"
        x2="46"
        y2="18"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.88"
      />
      <circle cx="18" cy="18" r="6.2" fill="currentColor" opacity="0.92" />
      <circle cx="46" cy="18" r="7.8" fill="currentColor" />
    </svg>
  );
}

export const MoleculeCodex: React.FC<MoleculeCodexProps> = ({
  isOpen,
  onClose,
  unlockedMolecules,
  moleculeScores,
  locale,
  onPlayMolecule
}) => {
  const t = getStrings(locale);
  const c = t.codex;
  const [slotA, setSlotA] = useState<number | null>(null);
  const [slotB, setSlotB] = useState<number | null>(null);
  const [synthesizedId, setSynthesizedId] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);

  const ingredientZs = useMemo(() => {
    const unique = new Set<number>();
    for (const mol of SECRET_MOLECULES) {
      unique.add(mol.elements[0]);
      unique.add(mol.elements[1]);
    }
    return Array.from(unique).sort((a, b) => a - b);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const unlockedSet = new Set(unlockedMolecules);
  const unlockedCount = SECRET_MOLECULES.filter((mol) => unlockedSet.has(mol.id)).length;
  const totalCount = SECRET_MOLECULES.length;
  const synthesizedRecipe = synthesizedId
    ? SECRET_MOLECULES.find((m) => m.id === synthesizedId)
    : undefined;

  const handleElementTap = (z: number) => {
    if (slotA === null || (slotA !== null && slotB !== null)) {
      setSlotA(z);
      setSlotB(null);
      setSynthesizedId(null);
      setRejected(false);
      return;
    }
    if (slotA === z) {
      setSlotA(null);
      setSynthesizedId(null);
      return;
    }
    setSlotB(z);
    const match = findMoleculeByElements(slotA, z);
    if (match) {
      setSynthesizedId(match.id);
      setRejected(false);
      useGameStore.getState().unlockMolecule(match.id);
      soundManager.playAlchemySynthesis?.();
    } else {
      setSynthesizedId(null);
      setRejected(true);
      soundManager.playAlchemyReject?.();
      window.setTimeout(() => {
        setRejected(false);
        setSlotB(null);
      }, 280);
    }
  };

  const renderSlotTile = (z: number | null, label: string, onClear: () => void) => {
    if (z === null) {
      return (
        <div className={styles.benchSlotEmpty} aria-label={label}>
          <span>+</span>
        </div>
      );
    }
    const spec = getElementSpectroscopy(z);
    return (
      <button
        type="button"
        className={`${styles.benchSlotFilled} ${synthesizedRecipe ? styles.benchSlotMatched : ''}`}
        onClick={onClear}
        aria-label={`${spec.symbol} (${z})`}
      >
        <span className={styles.tileZ}>{z}</span>
        <span className={styles.tileSym}>{spec.symbol}</span>
      </button>
    );
  };

  return (
    <div
      className={styles.backdrop}
      data-testid="molecule-codex-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="molecule-codex-title"
        className={styles.drawer}
        data-testid="molecule-codex-dialog"
      >
        <div className={styles.header}>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label={c.close}
          >
            ‹ {c.close}
          </button>
          <div className={styles.titleBlock}>
            <h2 id="molecule-codex-title" className={styles.title}>
              {c.title}
            </h2>
          </div>
          <span className={styles.counterBadge} data-testid="codex-unlocked-counter">
            {c.unlockedCounter(unlockedCount, totalCount)}
          </span>
        </div>

        {/* V1.9 Binary Alchemy Assembly Bench */}
        <section className={styles.alchemyBench} aria-label="Binary Molecule Workbench">
          <div className={styles.benchTitleRow}>
            <span className={styles.benchTitle}>
              {synthesizedRecipe
                ? `${synthesizedRecipe.formula} · ${synthesizedRecipe.name.toUpperCase()}`
                : locale === 'fr'
                  ? 'ATELIER BINAIRE (2 ÉLÉMENTS)'
                  : 'BINARY WORKBENCH (2 ELEMENTS)'}
            </span>
          </div>

          <div className={`${styles.benchTray} ${rejected ? styles.benchRejectShake : ''}`}>
            {renderSlotTile(slotA, 'Atom A', () => {
              setSlotA(null);
              setSynthesizedId(null);
            })}

            <div className={styles.bondTrack}>
              <span
                className={`${styles.bondGroove} ${synthesizedRecipe ? styles.bondGrooveActive : ''}`}
              />
              {synthesizedRecipe && (
                <div className={styles.bondPreview}>
                  <MatteMoleculeDiagram id={synthesizedRecipe.id} size={46} />
                </div>
              )}
            </div>

            {renderSlotTile(slotB, 'Atom B', () => {
              setSlotB(null);
              setSynthesizedId(null);
            })}
          </div>

          <div className={styles.selectorLabel}>
            {locale === 'fr' ? 'SÉLECTEUR D’ÉLÉMENTS' : 'ELEMENT SELECTOR'}
          </div>
          <div className={styles.selectorRail}>
            {ingredientZs.map((z) => {
              const spec = getElementSpectroscopy(z);
              const isEngaged = slotA === z || slotB === z;
              return (
                <button
                  key={z}
                  type="button"
                  className={`${styles.selectorTile} ${isEngaged ? styles.selectorTileEngaged : ''}`}
                  onClick={() => handleElementTap(z)}
                >
                  <span className={styles.tileZ}>{z}</span>
                  <span className={styles.tileSym}>{spec.symbol}</span>
                </button>
              );
            })}
          </div>
        </section>

        <div className={styles.codexDivider}>
          <span>{locale === 'fr' ? 'CODEX SYNTHÉTISÉ' : 'SYNTHESIZED CODEX'}</span>
        </div>

        <div className={styles.grid} data-testid="codex-slots-grid">
          {SECRET_MOLECULES.map((mol, index) => {
            const isUnlocked = unlockedSet.has(mol.id);
            const scoreEntry = moleculeScores[mol.id];
            const medal: IsotopeMedal =
              scoreEntry?.medal ?? (scoreEntry?.best && scoreEntry.best > 0 ? 'bronze' : 'none');
            const medalInfo = getMedalDisplayInfo(medal, locale);
            const hintText = locale === 'fr' ? mol.hintFr : mol.hint;

            if (!isUnlocked) {
              return (
                <article
                  key={mol.id}
                  data-testid={`codex-slot-${mol.id}`}
                  data-unlocked="false"
                  className={`${styles.card} ${styles.cardLocked}`}
                >
                  <div className={styles.lockedSymbol}>???</div>
                  <div className={styles.lockedMeta}>
                    <span className={styles.cardSlotIndex}>
                      #{String(index + 1).padStart(2, '0')} · {c.undiscovered}
                    </span>
                    <p className={styles.hintText}>{hintText}</p>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={mol.id}
                data-testid={`codex-slot-${mol.id}`}
                data-unlocked="true"
                className={`${styles.card} ${styles.cardUnlocked}`}
              >
                <div className={styles.cardHeader}>
                  <div className={styles.cardTitleGroup}>
                    <span className={styles.cardFormula}>
                      {mol.formula} · {mol.name}
                    </span>
                    <span className={styles.cardSlotIndex}>
                      #{String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                </div>

                <div className={styles.cardDiagramRow}>
                  <MatteMoleculeDiagram id={mol.id} size={52} />
                  <div className={styles.statsRow}>
                    <div className={styles.statItem}>
                      <span className={styles.statLabel}>{c.bestTime}</span>
                      <span className={styles.statValue}>
                        {scoreEntry?.best && scoreEntry.best > 0
                          ? formatScore(scoreEntry.best)
                          : c.noRecord}
                      </span>
                    </div>
                    <div className={styles.statItem}>
                      <span className={styles.statLabel}>{c.medal}</span>
                      <span className={styles.statValue}>
                        {medal !== 'none' ? `${medalInfo.symbol} ` : ''}
                        {medalInfo.shortLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className={styles.playButton}
                  onClick={() => onPlayMolecule(mol.id)}
                  aria-label={`${c.play} ${mol.formula} ${mol.name}`}
                >
                  {c.play}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default MoleculeCodex;
