import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { decompressTrajectory } from '../tools/GhostRecorder';
import { useReducedMotion } from '../tools/useReducedMotion';
import type { LevelData } from '../types';
import styles from './TrajectoryPreview.module.css';

interface MappedPoint {
  x: number;
  y: number;
}

function decodeMappedFrames(
  trajectory: string | undefined,
  mx: (wx: number) => number,
  my: (wy: number) => number
): MappedPoint[] {
  if (!trajectory || trajectory.trim().length === 0) return [];
  try {
    return decompressTrajectory(trajectory).map((f) => ({ x: mx(f.x), y: my(f.y) }));
  } catch {
    return [];
  }
}

function toPathD(points: MappedPoint[]): string {
  if (points.length < 2) return '';
  return points
    .map((f, idx) => `${idx === 0 ? 'M' : 'L'} ${f.x.toFixed(1)} ${f.y.toFixed(1)}`)
    .join(' ');
}

export interface TrajectoryPreviewProps {
  level: LevelData | null | undefined;
  ghostTrajectory?: string;
  rivalTrajectory?: string;
  reducedEffects: boolean;
  caption?: string;
  compact?: boolean;
}

/**
 * Reusable miniature architectural trajectory plate with looping micro-replay dot
 * and optional Duel rival trace (#7E4E88).
 */
export default function TrajectoryPreview({
  level,
  ghostTrajectory,
  rivalTrajectory,
  reducedEffects: reducedEffectsProp,
  caption,
  compact = false
}: TrajectoryPreviewProps): React.ReactElement {
  const prefersReducedMotion = useReducedMotion();
  const reducedEffects = reducedEffectsProp || prefersReducedMotion;
  const { pathD, rivalPathD, pts, rivalPts, startPt, endPt, rects } = useMemo(() => {
    const w = Math.max(1, level?.width || 800);
    const h = Math.max(1, level?.height || 600);
    const viewW = 320;
    const viewH = 128;
    const pad = 12;
    const scale = Math.min((viewW - pad * 2) / w, (viewH - pad * 2) / h);
    const ox = (viewW - w * scale) / 2;
    const oy = (viewH - h * scale) / 2;
    const mx = (wx: number) => ox + wx * scale;
    const my = (wy: number) => oy + wy * scale;

    const platRects = (level?.platforms ?? []).map((p, idx) => ({
      key: idx,
      x: mx(p.x),
      y: my(p.y),
      width: Math.max(4, p.width * scale),
      height: Math.max(2.5, p.height * scale),
      phase: p.phase
    }));

    const mapped = decodeMappedFrames(ghostTrajectory, mx, my);
    const rivalMapped = decodeMappedFrames(rivalTrajectory, mx, my);

    const sPt = level?.player?.position
      ? { x: mx(level.player.position.x), y: my(level.player.position.y) }
      : null;
    const ePt = level?.door ? { x: mx(level.door.x - 48), y: my(level.door.y - 96) } : null;
    return {
      pathD: toPathD(mapped),
      rivalPathD: toPathD(rivalMapped),
      pts: mapped,
      rivalPts: rivalMapped,
      startPt: sPt,
      endPt: ePt,
      rects: platRects
    };
  }, [level, ghostTrajectory, rivalTrajectory]);

  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (reducedEffects || pts.length < 2) {
      setProgress(0);
      return;
    }
    let raf = 0;
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const durationMs = Math.max(1400, Math.min(3600, pts.length * 42));
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start);
      setProgress((elapsed % durationMs) / durationMs);
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [reducedEffects, pts.length]);

  const activeDot =
    !reducedEffects && pts.length >= 2
      ? pts[Math.min(pts.length - 1, Math.floor(progress * pts.length))]
      : null;
  const rivalDot =
    !reducedEffects && rivalPts.length >= 2
      ? rivalPts[Math.min(rivalPts.length - 1, Math.floor(progress * rivalPts.length))]
      : null;

  return (
    <div
      className={styles.trajectoryTray}
      aria-label="Run trajectory preview"
      style={compact ? { padding: '5px 6px 4px', marginTop: '6px' } : undefined}
    >
      <svg viewBox="0 0 320 128" className={styles.trajectorySvg} aria-hidden="true">
        <circle cx="160" cy="64" r="46" fill="none" stroke="rgba(38,42,54,0.08)" strokeWidth="1" />
        <circle cx="160" cy="64" r="76" fill="none" stroke="rgba(38,42,54,0.06)" strokeWidth="1" />
        {rects.map((r) => (
          <rect
            key={r.key}
            x={r.x}
            y={r.y}
            width={r.width}
            height={r.height}
            rx="1"
            fill={r.phase === 'cyan' ? '#52C4D6' : r.phase === 'magenta' ? '#9A3D94' : '#F6F3EC'}
            stroke="rgba(38,42,54,0.22)"
            strokeWidth="0.7"
          />
        ))}
        {rivalPathD && (
          <path
            d={rivalPathD}
            fill="none"
            stroke="#7E4E88"
            strokeWidth="1.6"
            strokeDasharray="4 3"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.75"
          />
        )}
        {pathD && (
          <>
            <path
              d={pathD}
              fill="none"
              stroke="#2F3A4D"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={reducedEffects ? '' : styles.trajectoryDraw}
            />
            <path
              d={pathD}
              fill="none"
              stroke="#D9A13B"
              strokeWidth="1.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={reducedEffects ? '' : styles.trajectoryDraw}
            />
          </>
        )}
        {startPt && <circle cx={startPt.x} cy={startPt.y} r="3.5" fill="#52C4D6" />}
        {endPt && (
          <>
            <circle
              cx={endPt.x}
              cy={endPt.y}
              r="7"
              fill="none"
              stroke="#2F3A4D"
              strokeWidth="1.8"
            />
            <circle
              cx={endPt.x}
              cy={endPt.y}
              r="3.8"
              fill="none"
              stroke="#52C4D6"
              strokeWidth="1.4"
            />
          </>
        )}
        {rivalDot && <circle cx={rivalDot.x} cy={rivalDot.y} r="3" fill="#7E4E88" opacity="0.9" />}
        {activeDot && (
          <>
            <circle cx={activeDot.x} cy={activeDot.y} r="5" fill="#52C4D6" opacity="0.28" />
            <circle
              cx={activeDot.x}
              cy={activeDot.y}
              r="2.8"
              fill="#F6F3EC"
              stroke="#2F3A4D"
              strokeWidth="1.3"
            />
          </>
        )}
      </svg>
      {caption && <div className={styles.trajectoryCaption}>{caption}</div>}
    </div>
  );
}
