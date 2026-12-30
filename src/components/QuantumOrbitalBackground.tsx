import type React from 'react';
import { useEffect, useRef } from 'react';
import { getCalibratedSpectralLines } from '../data/spectroscopy';
import { useGameStore } from '../store';
import { useReducedMotion } from '../tools/useReducedMotion';

interface OrbitalParticle {
  ringIndex: number;
  angle: number;
  angularSpeed: number;
  radius: number;
  color: string;
  alpha: number;
  size: number;
}

const DEFAULT_SHELL_RATIOS = [0.22, 0.31, 0.4, 0.49];

/**
 * Alabaster bas-relief orbital background for Menu (Spec DA v2.3 Section 6.2 & 8.4, V1.3b):
 * - 4 counter-rotating double-pass engraved rings (0.04–0.08 rad/s)
 * - 4–6 small matte orbital satellites
 * - subtle desktop pointer micro-parallax (±6 px max, lerp 0.06), frozen under reducedEffects
 */
export const QuantumOrbitalBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedEffects = useReducedMotion();
  const maxLevel = useGameStore((state) => state.maxLevel);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    const z = Math.max(1, Math.min(118, maxLevel || 1));
    const spectralColors = getCalibratedSpectralLines(z).map((l) => l.color);
    const safePalette =
      spectralColors.length > 0 ? spectralColors : ['#52C4D6', '#2F3A4D', '#D9A13B', '#8C877B'];

    let width = typeof window !== 'undefined' ? window.innerWidth : 1024;
    let height = typeof window !== 'undefined' ? window.innerHeight : 768;

    const syncSize = () => {
      const parent = canvas.parentElement;
      width =
        (parent && parent.clientWidth > 0 ? parent.clientWidth : 0) ||
        (typeof window !== 'undefined' ? window.innerWidth || 1024 : 1024);
      height =
        (parent && parent.clientHeight > 0 ? parent.clientHeight : 0) ||
        (typeof window !== 'undefined' ? window.innerHeight || 768 : 768);
      const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();

    // 4 counter-rotating bas-relief rings (0.04–0.08 rad/s) + 6 matte satellites
    const ringSpeeds = [0.08, -0.06, 0.05, -0.04];
    const satellites: OrbitalParticle[] = [
      {
        ringIndex: 0,
        angle: 0.4,
        angularSpeed: ringSpeeds[0] * 1.3,
        radius: DEFAULT_SHELL_RATIOS[0],
        color: '#8C877B',
        alpha: 0.55,
        size: 4.5
      },
      {
        ringIndex: 1,
        angle: 2.3,
        angularSpeed: ringSpeeds[1] * 1.2,
        radius: DEFAULT_SHELL_RATIOS[1],
        color: safePalette[0],
        alpha: 0.36,
        size: 4
      },
      {
        ringIndex: 1,
        angle: 5.1,
        angularSpeed: ringSpeeds[1] * 1.2,
        radius: DEFAULT_SHELL_RATIOS[1],
        color: '#8C877B',
        alpha: 0.45,
        size: 3.5
      },
      {
        ringIndex: 2,
        angle: 1.2,
        angularSpeed: ringSpeeds[2] * 1.1,
        radius: DEFAULT_SHELL_RATIOS[2],
        color: '#8C877B',
        alpha: 0.5,
        size: 5
      },
      {
        ringIndex: 2,
        angle: 4.2,
        angularSpeed: ringSpeeds[2] * 1.1,
        radius: DEFAULT_SHELL_RATIOS[2],
        color: safePalette[1 % safePalette.length],
        alpha: 0.32,
        size: 3.5
      },
      {
        ringIndex: 3,
        angle: 3.1,
        angularSpeed: ringSpeeds[3],
        radius: DEFAULT_SHELL_RATIOS[3],
        color: '#8C877B',
        alpha: 0.42,
        size: 4
      }
    ];
    const ringAngles = [0, 0.6, 1.4, 2.2];

    let targetPx = 0;
    let targetPy = 0;
    let currentPx = 0;
    let currentPy = 0;

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || reducedEffects || width <= 0 || height <= 0) return;
      targetPx = Math.max(-1, Math.min(1, (e.clientX / width - 0.5) * 2)) * 6;
      targetPy = Math.max(-1, Math.min(1, (e.clientY / height - 0.5) * 2)) * 6;
    };

    const drawFrame = (dtSec: number) => {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      if (!reducedEffects) {
        currentPx += (targetPx - currentPx) * 0.06;
        currentPy += (targetPy - currentPy) * 0.06;
      } else {
        currentPx = 0;
        currentPy = 0;
      }

      const cx = width * 0.5 + currentPx;
      const cy = height * 0.31 + currentPy;
      const baseSpan = Math.min(width * 0.88, height * 0.78);

      // Subtle double-pass engraved concentric & elliptical bas-relief grooves
      for (let i = 0; i < DEFAULT_SHELL_RATIOS.length; i++) {
        if (!reducedEffects) {
          ringAngles[i] += ringSpeeds[i] * dtSec;
        }
        const r = baseSpan * DEFAULT_SHELL_RATIOS[i];
        const isTilted = i === 0 || i === 2;
        const aspectY = isTilted ? 0.44 : 1;

        const hasSave = typeof ctx.save === 'function';
        if (hasSave) ctx.save();
        ctx.translate?.(cx, cy);
        if (isTilted) {
          ctx.rotate?.(ringAngles[i] + (i === 0 ? -0.35 : 0.45));
        }

        // Top-left recessed groove shadow
        ctx.beginPath();
        if (typeof ctx.ellipse === 'function') {
          ctx.ellipse(0, 0, r, r * aspectY, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(0, 0, r, 0, Math.PI * 2);
        }
        ctx.strokeStyle = 'rgba(38, 42, 54, 0.11)';
        ctx.lineWidth = i === 3 ? 2.6 : 1.8;
        ctx.stroke();

        // Bottom-right bright catching rim (+1.5/+1.5 px offset)
        ctx.beginPath();
        if (typeof ctx.ellipse === 'function') {
          ctx.ellipse(1.5, 1.5, r, r * aspectY, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(1.5, 1.5, r, 0, Math.PI * 2);
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        if (hasSave && typeof ctx.restore === 'function') ctx.restore();
      }

      // Matte embossed satellites on rings
      for (const s of satellites) {
        if (!reducedEffects) {
          s.angle += s.angularSpeed * dtSec;
        }
        const r = baseSpan * s.radius;
        const ex = cx + Math.cos(s.angle) * r;
        const ey = cy + Math.sin(s.angle) * r;

        ctx.beginPath();
        ctx.arc(ex + 1, ey + 1.5, s.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(38, 42, 54, 0.12)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(ex, ey, s.size, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = s.alpha;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };

    let rafId: number | null = null;
    let lastTime = 0;

    const tick = (now: number) => {
      const dtSec = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 1 / 60;
      lastTime = now;
      drawFrame(dtSec);
      rafId = requestAnimationFrame(tick);
    };

    drawFrame(0);
    if (
      !reducedEffects &&
      typeof requestAnimationFrame !== 'undefined' &&
      document.visibilityState !== 'hidden'
    ) {
      rafId = requestAnimationFrame(tick);
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        if (rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
          cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (
        !reducedEffects &&
        rafId === null &&
        typeof requestAnimationFrame !== 'undefined'
      ) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      syncSize();
      if (reducedEffects) {
        drawFrame(0);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (rafId !== null && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(rafId);
      }
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [reducedEffects, maxLevel]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="quantum-orbital-bg"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 0
      }}
    />
  );
};

export default QuantumOrbitalBackground;
