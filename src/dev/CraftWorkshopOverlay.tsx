import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { type CraftViolation, lintLevelCraft } from '../generator/levelCraftLinter';
import { PHYSICS } from '../physics/constants';
import { stepHeroControl } from '../physics/stepHeroPhysics';
import { countJumpsInTrajectory } from '../services/MedalService';
import { type GhostFrame, compressTrajectory } from '../tools/GhostRecorder';
import { encodeLevelToUrl } from '../tools/levelCodec';
import type { LevelData } from '../types';
import styles from './CraftWorkshopOverlay.module.css';

interface CraftGameScene {
  levelData?: LevelData;
  heroes?: Array<{ x: number; y: number; active?: boolean; isFocused?: boolean }>;
  ghostRecorder?: { getFrames?: () => GhostFrame[] };
  dilatedElapsedMs?: number;
  cameras?: {
    main?: {
      worldView?: { x: number; y: number; width: number; height: number };
    };
  };
  buildLevel?: () => void;
}

function getCraftScene(): CraftGameScene | null {
  if (typeof window === 'undefined') return null;
  const g = window.game as unknown as {
    scene?: { getScene?: (k: string) => CraftGameScene | null };
  } | null;
  return g?.scene?.getScene?.('Game') ?? null;
}

interface ArcPoint {
  x: number;
  y: number;
}

function computeBallisticArc(
  startX: number,
  startY: number,
  mode: 'standard' | 'cryo' | 'plasma'
): ArcPoint[] {
  const pts: ArcPoint[] = [];
  let x = startX;
  let y = startY;
  let vx = mode === 'cryo' ? PHYSICS.HERO_SPEED_X * 1.18 : PHYSICS.HERO_SPEED_X;
  let vy = mode === 'plasma' ? PHYSICS.PLASMA_BOUNCE_VY : PHYSICS.HERO_JUMP_V0;
  const dtSec = 1 / 60;
  const dtMs = PHYSICS.DELTA_FIXED_MS;

  for (let i = 0; i < 65; i++) {
    pts.push({ x, y });
    const step = stepHeroControl(
      {
        vx,
        vy,
        touchingGround: false,
        recoilTimer: 0,
        recoilVx: 0,
        velocityMultiplier: 1,
        upsideDown: 1,
        flipX: false,
        animState: 'jump',
        isActive: true,
        onCryo: mode === 'cryo'
      },
      { left: false, right: true, jump: true },
      dtMs
    );
    vx = step.vx;
    vy = step.vy + PHYSICS.GRAVITY_Y * dtSec;
    x += vx * dtSec;
    y += vy * dtSec;
  }
  return pts;
}

/**
 * Lazy-loaded live authoring workshop enabled ONLY via `?craft=1`.
 * Zero bytes in default production bundle.
 */
export const CraftWorkshopOverlay: React.FC = () => {
  const [open, setOpen] = useState(true);
  const [showArcs, setShowArcs] = useState(true);
  const [status, setStatus] = useState<string>('');
  const [violations, setViolations] = useState<CraftViolation[]>([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 600);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    void tick;
    const scene = getCraftScene();
    if (!scene?.levelData) return;
    setViolations(lintLevelCraft(scene.levelData));
  }, [tick]);

  const errorCount = useMemo(
    () => violations.filter((v) => v.severity === 'error').length,
    [violations]
  );

  const arcPaths = useMemo(() => {
    void tick;
    if (!showArcs) return [];
    const scene = getCraftScene();
    const wv = scene?.cameras?.main?.worldView;
    const hero = scene?.heroes?.find((h) => h.isFocused && h.active) ?? scene?.heroes?.[0];
    if (!wv || !hero || wv.width <= 0 || wv.height <= 0) return [];
    const toScreen = (p: ArcPoint) => ({
      sx: ((p.x - wv.x) / wv.width) * window.innerWidth,
      sy: ((p.y - wv.y) / wv.height) * window.innerHeight
    });
    const specs: Array<{ mode: 'standard' | 'cryo' | 'plasma'; color: string }> = [
      { mode: 'standard', color: '#2F3A4D' },
      { mode: 'cryo', color: '#52C4D6' },
      { mode: 'plasma', color: '#D9A13B' }
    ];
    return specs.map(({ mode, color }) => {
      const pts = computeBallisticArc(hero.x, hero.y, mode).map(toScreen);
      const d = pts
        .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.sx.toFixed(1)},${p.sy.toFixed(1)}`)
        .join(' ');
      return { mode, color, d };
    });
  }, [showArcs, tick]);

  const addElement = (kind: 'platform' | 'spike' | 'checkpoint') => {
    const scene = getCraftScene();
    const lvl = scene?.levelData;
    const hero = scene?.heroes?.find((h) => h.isFocused && h.active) ?? scene?.heroes?.[0];
    if (!lvl || !hero) {
      setStatus('No active level');
      return;
    }
    const px = Math.round(hero.x + 120);
    const py = Math.round(hero.y);
    if (kind === 'platform') {
      lvl.platforms = [
        ...(lvl.platforms ?? []),
        { position: { x: px, y: py + 24 }, width: 120, height: 24 }
      ];
    } else if (kind === 'spike') {
      lvl.spikes = [...(lvl.spikes ?? []), { position: { x: px, y: py + 4 } }];
    } else {
      lvl.checkpoints = [...(lvl.checkpoints ?? []), { x: px, y: py }];
    }
    scene.buildLevel?.();
    setViolations(lintLevelCraft(lvl));
    setStatus(`+ ${kind} @ (${px}, ${py})`);
  };

  const sealAuthorGhost = () => {
    const scene = getCraftScene();
    const lvl = scene?.levelData;
    const frames = scene?.ghostRecorder?.getFrames?.() ?? [];
    if (!lvl || frames.length < 2) {
      setStatus('Run the level first (need >= 2 ghost frames)');
      return;
    }
    const compressed = compressTrajectory(frames);
    const elapsed = Math.max(
      1000,
      Math.round(scene?.dilatedElapsedMs ?? frames.at(-1)?.timeMs ?? 0)
    );
    const jumps = Math.max(1, countJumpsInTrajectory(frames));
    lvl.authorGhost = compressed;
    lvl.authorTime = elapsed;
    lvl.parTimeMs = Math.round(elapsed * 1.15);
    lvl.parJumps = jumps;
    setStatus(`Sealed ghost (${frames.length}f, ${elapsed}ms, ${jumps} jumps)`);
  };

  const exportJson = async () => {
    const scene = getCraftScene();
    const lvl = scene?.levelData;
    if (!lvl) {
      setStatus('No active level');
      return;
    }
    const json = JSON.stringify(lvl, null, 2);
    try {
      await navigator.clipboard?.writeText?.(json);
      setStatus(`Copied level ${lvl.id} JSON (${json.length} B)`);
    } catch {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `level${lvl.id}.json`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      setStatus(`Downloaded level${lvl.id}.json`);
    }
  };

  const shareLevelUrl = async () => {
    const scene = getCraftScene();
    const lvl = scene?.levelData;
    if (!lvl) {
      setStatus('No active level');
      return;
    }
    const url = encodeLevelToUrl(lvl);
    try {
      await navigator.clipboard?.writeText?.(url);
      setStatus(`Copied #level= link (${url.length} chars)`);
    } catch {
      setStatus(`Share ready: ${url.slice(0, 48)}…`);
    }
  };

  return (
    <>
      {showArcs && arcPaths.length > 0 && (
        <svg className={styles.arcSvg} aria-hidden="true">
          {arcPaths.map((a) => (
            <path
              key={a.mode}
              d={a.d}
              fill="none"
              stroke={a.color}
              strokeWidth="2"
              strokeDasharray={a.mode === 'standard' ? '5 4' : '2 3'}
              opacity="0.72"
            />
          ))}
        </svg>
      )}
      <aside className={styles.workshopRoot} data-testid="craft-workshop-overlay">
        <div className={styles.header}>
          <span className={styles.title}>ATELIER ?craft=1</span>
          <span className={errorCount === 0 ? styles.lintBadgeOk : styles.lintBadgeErr}>
            {errorCount === 0 ? 'LINT OK' : `${errorCount} ERR`}
          </span>
          <button type="button" className={styles.btn} onClick={() => setOpen((v) => !v)}>
            {open ? '−' : '+'}
          </button>
        </div>
        {open && (
          <>
            <div className={styles.row}>
              <button
                type="button"
                className={`${styles.btn} ${showArcs ? styles.btnActive : ''}`}
                onClick={() => setShowArcs((v) => !v)}
              >
                ARCS {showArcs ? 'ON' : 'OFF'}
              </button>
              <button type="button" className={styles.btn} onClick={() => addElement('platform')}>
                + PLAT
              </button>
              <button type="button" className={styles.btn} onClick={() => addElement('spike')}>
                + SPIKE
              </button>
              <button type="button" className={styles.btn} onClick={() => addElement('checkpoint')}>
                + CP
              </button>
            </div>
            <div className={styles.row}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnPrimary}`}
                onClick={sealAuthorGhost}
              >
                Sceller Fantôme Auteur
              </button>
              <button type="button" className={styles.btn} onClick={() => void exportJson()}>
                Export JSON
              </button>
              <button type="button" className={styles.btn} onClick={() => void shareLevelUrl()}>
                Share #level=
              </button>
            </div>
            <div className={styles.status}>{status || 'Ready — move hero & inspect arcs'}</div>
            {errorCount > 0 && (
              <ul className={styles.violationList}>
                {violations
                  .filter((v) => v.severity === 'error')
                  .slice(0, 4)
                  .map((v, idx) => (
                    <li key={`${v.code}-${idx}`}>{v.message}</li>
                  ))}
              </ul>
            )}
          </>
        )}
      </aside>
    </>
  );
};

export default CraftWorkshopOverlay;
