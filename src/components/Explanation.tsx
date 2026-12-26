import type React from 'react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { soundManager } from '../audio/SoundManager';
import { getNarrativeForLevel } from '../data/cosmicNarrative';
import { getLevelMetadata } from '../data/levels';
import { getCalibratedSpectralLines, getPeriodicPosition } from '../data/spectroscopy';
import { getStrings } from '../i18n/strings';
import { useGameStore } from '../store';
import { hapticFeedback } from '../tools/HapticFeedback';
import { useReducedMotion } from '../tools/useReducedMotion';
import styles from './Explanation.module.css';

type MechanicDiagramKind = 'momentum' | 'tunnel' | 'phase' | 'superposition' | 'resonance';

function resolveMechanicKind(period: number): MechanicDiagramKind {
  if (period <= 1) return 'momentum';
  if (period === 2) return 'tunnel';
  if (period === 3) return 'phase';
  if (period <= 5) return 'superposition';
  return 'resonance';
}

function PatentDiagram({
  kind,
  reducedMotion
}: {
  kind: MechanicDiagramKind;
  reducedMotion: boolean;
}): React.ReactElement {
  const animClass = reducedMotion ? '' : styles.diagramAnimated;

  return (
    <svg
      viewBox="0 0 280 96"
      className={`${styles.diagramSvg} ${animClass}`}
      aria-hidden="true"
      focusable="false"
    >
      {/* Drafting grid baseline */}
      <line x1="16" y1="74" x2="264" y2="74" className={styles.draftRule} />
      <line x1="16" y1="22" x2="264" y2="22" className={styles.draftHairline} />
      <line x1="140" y1="10" x2="140" y2="86" className={styles.draftHairline} />

      {kind === 'momentum' && (
        <>
          <rect x="24" y="64" width="66" height="10" className={styles.draftBlock} />
          <rect x="116" y="48" width="66" height="10" className={styles.draftBlock} />
          <rect x="204" y="34" width="52" height="10" className={styles.draftBlock} />
          <path d="M52 60 Q92 18 136 44 T230 30" className={styles.draftArc} />
          <circle cx="52" cy="58" r="5" className={`${styles.draftNode} ${styles.animHop}`} />
          <circle cx="230" cy="24" r="6" className={styles.draftPortal} />
        </>
      )}

      {kind === 'tunnel' && (
        <>
          <rect x="128" y="18" width="24" height="56" className={styles.draftWall} />
          <path d="M36 48 Q82 32 128 48 L152 48 Q198 62 244 48" className={styles.draftArc} />
          <circle cx="72" cy="44" r="5" className={`${styles.draftNode} ${styles.animPass}`} />
          <circle cx="212" cy="48" r="5" className={styles.draftPortal} />
        </>
      )}

      {kind === 'phase' && (
        <>
          <rect x="34" y="52" width="76" height="10" className={styles.draftBlockCyan} />
          <rect x="168" y="52" width="76" height="10" className={styles.draftBlockPlum} />
          <path d="M72 48 Q140 16 206 48" className={styles.draftArc} />
          <circle cx="140" cy="30" r="6" className={`${styles.draftNode} ${styles.animPulse}`} />
        </>
      )}

      {kind === 'superposition' && (
        <>
          <path
            d="M28 48 C64 16, 100 80, 140 48 C180 16, 216 80, 252 48"
            className={styles.draftArc}
          />
          <path
            d="M28 48 C64 80, 100 16, 140 48 C180 80, 216 16, 252 48"
            className={styles.draftArcSecondary}
          />
          <circle cx="140" cy="48" r="7" className={`${styles.draftPortal} ${styles.animPulse}`} />
        </>
      )}

      {kind === 'resonance' && (
        <>
          <circle cx="140" cy="48" r="30" className={styles.draftHairlineCircle} />
          <circle cx="140" cy="48" r="20" className={styles.draftPortal} />
          <circle cx="140" cy="48" r="5" className={styles.draftNode} />
          <circle
            cx="170"
            cy="48"
            r="3.5"
            className={`${styles.draftAccent} ${styles.animOrbit}`}
          />
        </>
      )}
    </svg>
  );
}

export default function Explanation(): React.ReactElement {
  const navigate = useNavigate();
  const currentLevel = useGameStore((state) => state.currentLevel);
  const locale = useGameStore((state) => state.locale ?? 'en');
  const reducedMotion = useReducedMotion();
  const t = getStrings(locale);

  const clampedZ = Math.max(1, Math.min(118, currentLevel || 1));
  const staticLevel = getLevelMetadata(currentLevel);
  const periodicPos = useMemo(() => getPeriodicPosition(clampedZ), [clampedZ]);
  const spectralLines = useMemo(() => getCalibratedSpectralLines(clampedZ), [clampedZ]);
  const diagramKind = resolveMechanicKind(periodicPos.period);

  let explanations: string[] = [];
  if (staticLevel?.explanations && staticLevel.explanations.length > 0) {
    explanations = staticLevel.explanations;
  } else if (currentLevel >= 1 && currentLevel <= 118) {
    explanations = getNarrativeForLevel(currentLevel);
  }

  const handlePlay = () => {
    soundManager.playUiClick('press');
    hapticFeedback.triggerUiTap();
    navigate('/game');
  };

  const handleBack = () => {
    soundManager.playUiClick('back');
    hapticFeedback.triggerUiTap();
    navigate(-1);
  };

  return (
    <div className={styles.container}>
      <article className={styles.plate}>
        {/* Architectural brass corner marks */}
        <span className={`${styles.cornerMark} ${styles.cornerTL}`} aria-hidden="true" />
        <span className={`${styles.cornerMark} ${styles.cornerTR}`} aria-hidden="true" />
        <span className={`${styles.cornerMark} ${styles.cornerBL}`} aria-hidden="true" />
        <span className={`${styles.cornerMark} ${styles.cornerBR}`} aria-hidden="true" />

        <header className={styles.headerRow}>
          <span className={styles.eyebrow}>{t.explanation.patentPlateEyebrow}</span>
          <span className={styles.plateCode}>{t.explanation.plateCode(clampedZ)}</span>
        </header>

        {staticLevel && (
          <div className={styles.elementPlaque}>
            <span className={styles.atomicTile}>{staticLevel.id}</span>
            <div className={styles.elementMeta}>
              <span className={styles.symbol}>{staticLevel.symbol}</span>
              <span className={styles.atomName}>{staticLevel.atom}</span>
            </div>
          </div>
        )}

        <div className={styles.spectrumRuler} aria-hidden="true">
          {spectralLines.map((line) => (
            <span
              key={line.nm}
              className={styles.spectrumLine}
              style={{
                left: `${line.position * 100}%`,
                backgroundColor: line.color
              }}
            />
          ))}
        </div>

        <figure className={styles.diagramFrame}>
          <PatentDiagram kind={diagramKind} reducedMotion={reducedMotion} />
          <figcaption className={styles.diagramCaption}>
            {t.explanation.mechanicCaption(staticLevel?.discoveryBox?.mechanic || diagramKind)}
          </figcaption>
        </figure>

        <div className={styles.text}>
          {explanations.map((e, i) => (
            <p key={`exp-${i}`}>{e}</p>
          ))}
        </div>

        <div className={styles.actionsRow}>
          <button type="button" className={styles.backButton} onClick={handleBack}>
            {t.explanation.backToResults}
          </button>
          <button type="button" className={styles.button} onClick={handlePlay}>
            {t.explanation.gotIt}
          </button>
        </div>
      </article>
    </div>
  );
}
