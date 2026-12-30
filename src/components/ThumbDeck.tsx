import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import type { TouchInputState } from '../input/MobileTouchController';
import { QUANTUM_ACTION_GLYPHS } from '../mechanics/contextualQuantumAction';
import { useGameStore } from '../store';
import { type LevelDiagramKind, useHudStore } from '../store/hudBridge';
import { hapticFeedback } from '../tools/HapticFeedback';
import { useReducedMotion } from '../tools/useReducedMotion';
import styles from './ThumbDeck.module.css';

interface GameSceneBridge {
  handleDeckPointerDown?: (logicalX: number, logicalY: number, pointerId: number) => void;
  handleDeckPointerMove?: (logicalX: number, logicalY: number, pointerId: number) => void;
  handleDeckPointerUp?: (pointerId: number) => void;
  handleDeckDirectControls?: (controls: Partial<TouchInputState>) => void;
}

function getActiveGameScene(): GameSceneBridge | null {
  if (typeof window === 'undefined') return null;
  const g = window.game as unknown as {
    scene?: { getScene?: (key: string) => GameSceneBridge | null };
  } | null;
  return g?.scene?.getScene?.('Game') ?? null;
}

const FULL_RESTART_HOLD_MS = 400;
const RING_CIRCUMFERENCE = 2 * Math.PI * 24;

function ThumbDeckDiagram({ kind }: { kind: LevelDiagramKind }): React.ReactElement {
  return (
    <svg
      className={styles.levelDiagramSvg}
      viewBox="0 0 180 56"
      aria-hidden="true"
      focusable="false"
    >
      <line x1="12" y1="48" x2="168" y2="48" stroke="rgba(47, 58, 77, 0.14)" strokeWidth="1" />
      {kind === 'chimney' && (
        <>
          {/* Two tall opposing vertical walls forming a clear chimney */}
          <rect x="64" y="6" width="8" height="42" rx="1" fill="rgba(47, 58, 77, 0.34)" />
          <rect x="108" y="6" width="8" height="42" rx="1" fill="rgba(47, 58, 77, 0.34)" />
          <rect x="52" y="44" width="76" height="4" rx="1" fill="rgba(47, 58, 77, 0.22)" />
          {/* Zig-zag wall-kick ascent */}
          <path
            d="M72 42 L106 32 L74 22 L106 12"
            fill="none"
            stroke="rgba(184, 150, 82, 0.78)"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="72" cy="42" r="2.8" fill="rgba(47, 58, 77, 0.65)" />
          <circle cx="106" cy="32" r="2" fill="rgba(184, 150, 82, 0.85)" />
          <circle cx="74" cy="22" r="2" fill="rgba(184, 150, 82, 0.85)" />
          <circle
            cx="108"
            cy="8"
            r="3.8"
            fill="none"
            stroke="rgba(36, 142, 163, 0.85)"
            strokeWidth="1.4"
          />
        </>
      )}
      {kind === 'clone_gate' && (
        <>
          {/* Floor & lock plate */}
          <rect x="18" y="41" width="144" height="5" rx="1" fill="rgba(47, 58, 77, 0.2)" />
          <rect x="34" y="38" width="24" height="3" rx="1" fill="rgba(36, 142, 163, 0.72)" />
          {/* Twin holding the plate */}
          <circle
            cx="46"
            cy="32"
            r="4.2"
            fill="rgba(246, 243, 236, 0.95)"
            stroke="rgba(47, 58, 77, 0.7)"
            strokeWidth="1.3"
          />
          {/* Dotted brass conduit from plate to raised gate */}
          <path
            d="M46 41 L46 46 L112 46 L112 24"
            fill="none"
            stroke="rgba(184, 150, 82, 0.68)"
            strokeWidth="1.2"
            strokeDasharray="2.5 2.5"
          />
          {/* Open gate */}
          <rect
            x="109"
            y="10"
            width="6"
            height="18"
            rx="1"
            fill="none"
            stroke="rgba(184, 150, 82, 0.75)"
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
          {/* Active twin passing through to portal */}
          <path
            d="M78 33 L106 33 Q122 33 138 30"
            fill="none"
            stroke="rgba(36, 142, 163, 0.65)"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <circle cx="78" cy="33" r="4.2" fill="rgba(47, 58, 77, 0.8)" />
          <circle
            cx="144"
            cy="28"
            r="4.5"
            fill="none"
            stroke="rgba(36, 142, 163, 0.88)"
            strokeWidth="1.5"
          />
        </>
      )}
      {kind === 'fusion' && (
        <>
          <circle cx="44" cy="28" r="4.5" fill="rgba(47, 58, 77, 0.58)" />
          <circle cx="136" cy="28" r="4.5" fill="rgba(36, 142, 163, 0.72)" />
          <path
            d="M50 28 L79 28 M130 28 L101 28"
            fill="none"
            stroke="rgba(184, 150, 82, 0.72)"
            strokeWidth="1.4"
            strokeDasharray="3 2"
          />
          <circle
            cx="90"
            cy="28"
            r="9"
            fill="rgba(217, 161, 59, 0.22)"
            stroke="rgba(217, 161, 59, 0.85)"
            strokeWidth="1.4"
          />
          <circle cx="90" cy="28" r="4.2" fill="rgba(217, 161, 59, 0.9)" />
        </>
      )}
      {kind === 'bumper' && (
        <>
          <line
            x1="20"
            y1="42"
            x2="68"
            y2="34"
            stroke="rgba(47, 58, 77, 0.28)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <circle
            cx="78"
            cy="32"
            r="11"
            fill="rgba(246, 243, 236, 0.8)"
            stroke="rgba(184, 150, 82, 0.85)"
            strokeWidth="1.4"
          />
          <circle
            cx="78"
            cy="32"
            r="7.5"
            fill="none"
            stroke="rgba(184, 150, 82, 0.45)"
            strokeWidth="0.9"
          />
          <path
            d="M74 36 L83 27 M78 27 L83 27 L83 32"
            fill="none"
            stroke="rgba(47, 58, 77, 0.72)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M89 24 Q122 6 154 22"
            fill="none"
            stroke="rgba(184, 150, 82, 0.55)"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <rect x="136" y="24" width="30" height="5" rx="1" fill="rgba(47, 58, 77, 0.24)" />
        </>
      )}
      {kind === 'phase' && (
        <>
          <rect x="18" y="34" width="48" height="6" rx="1" fill="rgba(36, 142, 163, 0.48)" />
          <rect
            x="114"
            y="34"
            width="48"
            height="6"
            rx="1"
            fill="none"
            stroke="rgba(126, 78, 136, 0.58)"
            strokeWidth="1.2"
            strokeDasharray="3 2"
          />
          <path
            d="M44 30 Q90 8 136 30"
            fill="none"
            stroke="rgba(47, 58, 77, 0.4)"
            strokeWidth="1.4"
            strokeDasharray="3 3"
          />
          <circle cx="90" cy="18" r="4.5" fill="rgba(217, 161, 59, 0.72)" />
        </>
      )}
      {kind === 'cryo' && (
        <>
          <polygon
            points="18,18 98,38 98,44 18,24"
            fill="rgba(82, 196, 214, 0.36)"
            stroke="rgba(36, 142, 163, 0.7)"
            strokeWidth="1.1"
          />
          <path
            d="M28 16 L84 30 Q120 34 152 18"
            fill="none"
            stroke="rgba(36, 142, 163, 0.72)"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <circle cx="34" cy="15" r="3.4" fill="rgba(47, 58, 77, 0.62)" />
          <rect x="134" y="22" width="28" height="5" rx="1" fill="rgba(47, 58, 77, 0.24)" />
        </>
      )}
      {kind === 'gas_plasma' && (
        <>
          <rect x="34" y="38" width="38" height="5" rx="1.5" fill="rgba(217, 161, 59, 0.58)" />
          <path
            d="M44 34 Q40 24 46 14 M53 34 Q57 22 52 10 M62 34 Q58 24 64 14"
            fill="none"
            stroke="rgba(36, 142, 163, 0.45)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M78 36 Q104 8 144 20"
            fill="none"
            stroke="rgba(184, 150, 82, 0.68)"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <rect x="128" y="22" width="32" height="5" rx="1" fill="rgba(47, 58, 77, 0.24)" />
        </>
      )}
      {kind === 'tunnel' && (
        <>
          <rect
            x="80"
            y="10"
            width="16"
            height="36"
            rx="1"
            fill="rgba(47, 58, 77, 0.16)"
            stroke="rgba(47, 58, 77, 0.35)"
            strokeWidth="1.2"
          />
          <path
            d="M20 28 Q50 18 80 28 L96 28 Q126 38 156 28"
            fill="none"
            stroke="rgba(36, 142, 163, 0.6)"
            strokeWidth="1.5"
            strokeDasharray="3 2.5"
          />
          <circle cx="52" cy="24" r="3.5" fill="rgba(47, 58, 77, 0.55)" />
          <circle
            cx="152"
            cy="28"
            r="4.5"
            fill="none"
            stroke="rgba(217, 161, 59, 0.8)"
            strokeWidth="1.4"
          />
        </>
      )}
      {kind === 'decay' && (
        <>
          <rect x="20" y="34" width="34" height="5" rx="1" fill="rgba(47, 58, 77, 0.42)" />
          <rect
            x="72"
            y="29"
            width="34"
            height="5"
            rx="1"
            fill="rgba(184, 150, 82, 0.28)"
            stroke="rgba(184, 150, 82, 0.7)"
            strokeWidth="1.1"
            strokeDasharray="3 2"
          />
          <rect
            x="124"
            y="24"
            width="34"
            height="5"
            rx="1"
            fill="none"
            stroke="rgba(47, 58, 77, 0.28)"
            strokeWidth="1.1"
            strokeDasharray="2 3"
          />
          <path
            d="M36 30 Q62 12 88 24 T140 18"
            fill="none"
            stroke="rgba(184, 150, 82, 0.62)"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <circle cx="36" cy="28" r="3.2" fill="rgba(47, 58, 77, 0.58)" />
        </>
      )}
      {kind === 'entanglement' && (
        <>
          <path
            d="M22 28 C52 8, 78 48, 108 28 C132 12, 150 38, 160 28"
            fill="none"
            stroke="rgba(36, 142, 163, 0.5)"
            strokeWidth="1.3"
          />
          <path
            d="M22 28 C52 48, 78 8, 108 28 C132 44, 150 18, 160 28"
            fill="none"
            stroke="rgba(184, 150, 82, 0.55)"
            strokeWidth="1.3"
            strokeDasharray="3 2"
          />
          <circle cx="90" cy="28" r="4" fill="rgba(47, 58, 77, 0.45)" />
        </>
      )}
      {kind === 'resonance' && (
        <>
          <circle
            cx="90"
            cy="26"
            r="18"
            fill="none"
            stroke="rgba(47, 58, 77, 0.16)"
            strokeWidth="1"
          />
          <circle
            cx="90"
            cy="26"
            r="11"
            fill="none"
            stroke="rgba(184, 150, 82, 0.65)"
            strokeWidth="1.3"
          />
          <circle cx="90" cy="26" r="3.5" fill="rgba(47, 58, 77, 0.55)" />
          <circle cx="108" cy="26" r="2.5" fill="rgba(36, 142, 163, 0.8)" />
        </>
      )}
      {kind === 'momentum' && (
        <>
          <rect x="18" y="38" width="42" height="5" rx="1" fill="rgba(47, 58, 77, 0.28)" />
          <rect x="74" y="29" width="42" height="5" rx="1" fill="rgba(47, 58, 77, 0.24)" />
          <rect x="130" y="20" width="34" height="5" rx="1" fill="rgba(47, 58, 77, 0.24)" />
          <path
            d="M36 34 Q60 12 88 26 T146 16"
            fill="none"
            stroke="rgba(184, 150, 82, 0.62)"
            strokeWidth="1.4"
            strokeDasharray="3 2.5"
          />
          <circle cx="36" cy="33" r="3.5" fill="rgba(47, 58, 77, 0.58)" />
          <circle
            cx="147"
            cy="14"
            r="4"
            fill="none"
            stroke="rgba(36, 142, 163, 0.75)"
            strokeWidth="1.4"
          />
        </>
      )}
    </svg>
  );
}

/**
 * « Le Pupitre d'Atelier » — portrait tactile drafting desk occupying bottom ~28dvh.
 * Eliminates thumb occlusion on the horizontal leaping playfield while providing:
 * - Default 1-thumb floating ribbon pad (with live SVG anchor, Z=1 thumbprint onboarding,
 *   and subtle engraved mechanic schematic + poetic level hint that fades while touching)
 * - Compact Ψ₁/Ψ₂ clone selector pills docked inside the bezel (zero arena overlap)
 * - Optional 2-thumb discrete tactile keys (◀/▶ + ▲/▼ >= 58×58 px)
 * - Double-gesture [↻] (tap = checkpoint respawn, 400 ms hold = full restart with brass ring)
 * - Top-bevel Diapason checkpoint split delta & hairline coherence gauge
 */
export const ThumbDeck: React.FC = () => {
  const active = useHudStore((s) => s.active);
  const hideTopBar = useHudStore((s) => s.hideTopBar);
  const isPaused = useHudStore((s) => s.isPaused);
  const victory = useHudStore((s) => s.victory);
  const levelZ = useHudStore((s) => s.levelZ);
  const levelHintText = useHudStore((s) => s.levelHintText);
  const levelDiagramKind = useHudStore((s) => s.levelDiagramKind);
  const clones = useHudStore((s) => s.clones);
  const coherencePct = useHudStore((s) => s.coherencePct);
  const coherenceTier = useHudStore((s) => s.coherenceTier);
  const contextualAction = useHudStore((s) => s.contextualAction);
  const secondaryAction = useHudStore((s) => s.secondaryAction);
  const checkpointSplit = useHudStore((s) => s.checkpointSplit);
  const clearCheckpointSplit = useHudStore((s) => s.clearCheckpointSplit);
  const callbacks = useHudStore((s) => s.callbacks);

  const locale = useGameStore((s) => s.locale ?? 'en');
  const touchScheme = useGameStore((s) => s.touchControlScheme ?? 'one-thumb');
  const collapsedPref = useGameStore((s) => s.thumbDeckCollapsed ?? false);
  const setThumbDeckCollapsed = useGameStore((s) => s.setThumbDeckCollapsed);
  const completedHints = useGameStore((s) => s.completedGestureHints ?? []);
  const reducedMotion = useReducedMotion();

  const padRef = useRef<HTMLDivElement | null>(null);
  const anchorDotRef = useRef<SVGCircleElement | null>(null);
  const pointerDotRef = useRef<SVGCircleElement | null>(null);
  const tetherLineRef = useRef<SVGLineElement | null>(null);
  const activePadPointerId = useRef<number | null>(null);
  const padOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const holdTimerRef = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);
  const [holdingRestart, setHoldingRestart] = useState(false);
  const [isTouchingPad, setIsTouchingPad] = useState(false);
  const [activeKeys, setActiveKeys] = useState<{
    left: boolean;
    right: boolean;
    jump: boolean;
    dive: boolean;
  }>({ left: false, right: false, jump: false, dive: false });

  useEffect(() => {
    if (!checkpointSplit) return;
    const t = window.setTimeout(() => clearCheckpointSplit(checkpointSplit.id), 2200);
    return () => window.clearTimeout(t);
  }, [checkpointSplit, clearCheckpointSplit]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };
  }, []);

  if (!active || hideTopBar || victory) return null;

  const isFr = locale === 'fr';
  // The slide pad can be tucked away (the canvas keeps accepting the same gestures);
  // the 2-thumb keys are the only input in that scheme, so they never collapse.
  const collapsed = collapsedPref && touchScheme === 'one-thumb';
  const showOnboarding =
    touchScheme === 'one-thumb' && levelZ === 1 && !completedHints.includes('move_jump');
  const showPrimaryAction = contextualAction !== 'none';
  const showSecondaryAction = secondaryAction !== null && secondaryAction !== 'none';

  const setTetherVisual = (visible: boolean, ax = 0, ay = 0, px = 0, py = 0) => {
    const opacity = visible ? '1' : '0';
    if (anchorDotRef.current) {
      anchorDotRef.current.setAttribute('cx', String(ax));
      anchorDotRef.current.setAttribute('cy', String(ay));
      anchorDotRef.current.style.opacity = opacity;
    }
    if (pointerDotRef.current) {
      pointerDotRef.current.setAttribute('cx', String(px));
      pointerDotRef.current.setAttribute('cy', String(py));
      pointerDotRef.current.style.opacity = opacity;
    }
    if (tetherLineRef.current) {
      tetherLineRef.current.setAttribute('x1', String(ax));
      tetherLineRef.current.setAttribute('y1', String(ay));
      tetherLineRef.current.setAttribute('x2', String(px));
      tetherLineRef.current.setAttribute('y2', String(py));
      tetherLineRef.current.style.opacity = opacity;
    }
  };

  const getLocalCoords = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = padRef.current?.getBoundingClientRect();
    return {
      x: rect ? e.clientX - rect.left : e.clientX,
      y: rect ? e.clientY - rect.top : e.clientY
    };
  };

  const handlePadDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPaused || touchScheme !== 'one-thumb') return;
    if (activePadPointerId.current !== null && activePadPointerId.current !== e.pointerId) {
      return;
    }
    activePadPointerId.current = e.pointerId;
    setIsTouchingPad(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const pt = getLocalCoords(e);
    padOriginRef.current = pt;
    setTetherVisual(true, pt.x, pt.y, pt.x, pt.y);
    getActiveGameScene()?.handleDeckPointerDown?.(pt.x, pt.y, e.pointerId);
  };

  const handlePadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePadPointerId.current !== e.pointerId || touchScheme !== 'one-thumb') return;
    const pt = getLocalCoords(e);
    const dx = pt.x - padOriginRef.current.x;
    if (dx > 18) padOriginRef.current.x = pt.x - 18;
    else if (dx < -18) padOriginRef.current.x = pt.x + 18;
    setTetherVisual(true, padOriginRef.current.x, padOriginRef.current.y, pt.x, pt.y);
    getActiveGameScene()?.handleDeckPointerMove?.(pt.x, pt.y, e.pointerId);
  };

  const handlePadUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePadPointerId.current !== e.pointerId) return;
    activePadPointerId.current = null;
    setIsTouchingPad(false);
    setTetherVisual(false);
    getActiveGameScene()?.handleDeckPointerUp?.(e.pointerId);
  };

  const handleRestartDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    holdTriggeredRef.current = false;
    setHoldingRestart(true);
    if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      holdTriggeredRef.current = true;
      setHoldingRestart(false);
      hapticFeedback.triggerUiTap();
      callbacks.onFullRestart?.();
    }, FULL_RESTART_HOLD_MS);
  };

  const handleRestartUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingRestart(false);
    if (!holdTriggeredRef.current) {
      hapticFeedback.triggerUiTap();
      callbacks.onRestart?.();
    }
  };

  const handleRestartCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldingRestart(false);
  };

  const applyTwoThumb = (key: 'left' | 'right' | 'jump' | 'dive', pressed: boolean) => {
    const scene = getActiveGameScene();
    if (!scene?.handleDeckDirectControls) return;
    setActiveKeys((prev) => ({ ...prev, [key]: pressed }));
    if (key === 'left') {
      scene.handleDeckDirectControls({ left: pressed });
    } else if (key === 'right') {
      scene.handleDeckDirectControls({ right: pressed });
    } else if (key === 'jump') {
      scene.handleDeckDirectControls({
        jump: pressed,
        jumpHeld: pressed,
        ...(pressed ? { jumpJustPressed: true } : {})
      });
    } else if (key === 'dive') {
      scene.handleDeckDirectControls({
        isHoldingDown: pressed,
        ...(pressed ? { diveRequested: true } : {})
      });
    }
  };

  return (
    <section
      className={`${styles.deckRoot} ${collapsed ? styles.deckCollapsed : ''} ${reducedMotion ? styles.reducedMotion : ''}`}
      data-collapsed={collapsed ? 'true' : 'false'}
      aria-label={isFr ? 'Pupitre tactile' : 'Tactile deck'}
      data-testid="thumb-deck"
    >
      {collapsed ? (
        <div className={styles.collapsedBar}>
          <div className={styles.coherenceBar} aria-hidden="true">
            <div
              className={`${styles.coherenceFill} ${coherenceTier === 'HYPER' ? styles.coherenceHyper : ''}`}
              style={{ width: `${Math.max(0, Math.min(100, coherencePct))}%` }}
            />
          </div>

          <div className={styles.restartWrapCompact}>
            <svg
              className={`${styles.restartRingSvg} ${styles.restartRingSvgCompact}`}
              viewBox="0 0 56 56"
              aria-hidden="true"
            >
              <circle
                cx="28"
                cy="28"
                r="24"
                fill="none"
                stroke="rgba(31, 39, 51, 0.1)"
                strokeWidth="3"
              />
              <circle
                cx="28"
                cy="28"
                r="24"
                fill="none"
                strokeWidth="3"
                className={styles.restartRingProgress}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={holdingRestart ? 0 : RING_CIRCUMFERENCE}
              />
            </svg>
            <button
              type="button"
              className={`${styles.restartBtn} ${styles.restartBtnCompact}`}
              onPointerDown={handleRestartDown}
              onPointerUp={handleRestartUp}
              onPointerCancel={handleRestartCancel}
              onContextMenu={(e) => e.preventDefault()}
              aria-label={
                isFr
                  ? 'Recommencer au checkpoint (maintenir pour tout recommencer)'
                  : 'Respawn at checkpoint (hold for full restart)'
              }
              data-testid="deck-restart-btn"
            >
              ↻
            </button>
          </div>

          {clones.length > 1 && (
            <div className={styles.clonePills} data-testid="thumb-deck-clone-switcher">
              {clones.map((c) => (
                <button
                  key={c.index}
                  type="button"
                  className={`${styles.clonePill} ${c.focused ? styles.clonePillActive : ''}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    callbacks.onSwitchClone?.(c.index);
                  }}
                  aria-pressed={c.focused}
                  aria-label={c.label}
                  data-testid="clone-switch-btn"
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}

          {checkpointSplit && (
            <span
              key={checkpointSplit.id}
              className={`${styles.splitBadge} ${checkpointSplit.ahead ? styles.splitAhead : styles.splitBehind}`}
              data-testid="checkpoint-split-badge"
            >
              CP{checkpointSplit.index + 1} {checkpointSplit.label}
            </span>
          )}

          <div className={styles.collapsedRight}>
            {showSecondaryAction && secondaryAction && (
              <button
                type="button"
                className={`${styles.actionBtn} ${styles.secondaryActionBtn} ${styles.actionBtnCompact}`}
                onClick={(e) => {
                  e.stopPropagation();
                  callbacks.onSecondaryAction?.();
                }}
                aria-label={secondaryAction}
                data-testid="deck-secondary-action-btn"
              >
                {QUANTUM_ACTION_GLYPHS[secondaryAction]}
              </button>
            )}
            {showPrimaryAction && (
              <button
                type="button"
                className={`${styles.actionBtn} ${styles.actionBtnCompact}`}
                onClick={(e) => {
                  e.stopPropagation();
                  callbacks.onContextualAction?.();
                }}
                aria-label={contextualAction}
                data-testid="deck-primary-action-btn"
              >
                {QUANTUM_ACTION_GLYPHS[contextualAction]}
              </button>
            )}
            <button
              type="button"
              className={`${styles.collapseBtn} ${styles.collapseBtnCompact}`}
              aria-expanded={false}
              aria-label={isFr ? 'Afficher le pavé tactile' : 'Show touch pad'}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                hapticFeedback.triggerUiTap();
                setThumbDeckCollapsed(false);
              }}
              data-testid="deck-collapse-btn"
            >
              <span className={`${styles.chevron} ${styles.chevronUp}`} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className={styles.bevelStrip}>
            <div className={styles.coherenceBar} aria-hidden="true">
              <div
                className={`${styles.coherenceFill} ${coherenceTier === 'HYPER' ? styles.coherenceHyper : ''}`}
                style={{ width: `${Math.max(0, Math.min(100, coherencePct))}%` }}
              />
            </div>
            <span className={styles.bevelMeta}>
              {touchScheme === 'two-thumb'
                ? isFr
                  ? '2 POUCES'
                  : '2-THUMB'
                : isFr
                  ? 'GLISSER · FLICK ↑↓'
                  : 'SLIDE · FLICK ↑↓'}
            </span>
            {touchScheme === 'one-thumb' && (
              <button
                type="button"
                className={styles.collapseBtn}
                aria-expanded={true}
                aria-label={isFr ? 'Masquer le pavé tactile' : 'Hide touch pad'}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  hapticFeedback.triggerUiTap();
                  setThumbDeckCollapsed(true);
                }}
                data-testid="deck-collapse-btn"
              >
                <span className={styles.chevron} aria-hidden="true" />
              </button>
            )}
            {checkpointSplit && (
              <span
                key={checkpointSplit.id}
                className={`${styles.splitBadge} ${checkpointSplit.ahead ? styles.splitAhead : styles.splitBehind}`}
                data-testid="checkpoint-split-badge"
              >
                CP{checkpointSplit.index + 1} {checkpointSplit.label}
              </span>
            )}
          </div>

          <div className={styles.surface}>
            {touchScheme === 'one-thumb' && (
              <div
                ref={padRef}
                className={styles.oneThumbPad}
                onPointerDown={handlePadDown}
                onPointerMove={handlePadMove}
                onPointerUp={handlePadUp}
                onPointerCancel={handlePadUp}
                data-testid="thumb-deck-pad"
              >
                <div
                  className={`${styles.engravedCrosshair} ${!showOnboarding && levelHintText ? styles.engravedCrosshairHidden : ''}`}
                  aria-hidden="true"
                />
                <svg className={styles.tetherSvg} aria-hidden="true">
                  <line
                    ref={tetherLineRef}
                    stroke="rgba(47, 58, 77, 0.34)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    style={{ opacity: 0 }}
                  />
                  <circle
                    ref={anchorDotRef}
                    r="5"
                    fill="rgba(82, 196, 214, 0.65)"
                    stroke="rgba(47, 58, 77, 0.35)"
                    strokeWidth="1.5"
                    style={{ opacity: 0 }}
                  />
                  <circle
                    ref={pointerDotRef}
                    r="14"
                    fill="rgba(47, 58, 77, 0.08)"
                    stroke="rgba(47, 58, 77, 0.45)"
                    strokeWidth="1.8"
                    style={{ opacity: 0 }}
                  />
                </svg>
                {showOnboarding && (
                  <div className={styles.onboardingHint} aria-hidden="true">
                    <svg className={styles.thumbprintSvg} viewBox="0 0 144 76" aria-hidden="true">
                      <path
                        d="M28 52 L84 52 L96 24"
                        fill="none"
                        stroke="rgba(47, 58, 77, 0.25)"
                        strokeWidth="2"
                        strokeDasharray="4 4"
                        strokeLinecap="round"
                      />
                      <g className={styles.thumbMover}>
                        <circle
                          cx="28"
                          cy="52"
                          r="14"
                          fill="rgba(217, 161, 59, 0.2)"
                          stroke="#2F3A4D"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M22 52 C22 47, 34 47, 34 52 C34 57, 22 57, 22 52"
                          fill="none"
                          stroke="#2F3A4D"
                          strokeWidth="1.2"
                          opacity="0.7"
                        />
                        <circle cx="28" cy="52" r="3" fill="#D9A13B" />
                      </g>
                    </svg>
                    <span className={styles.hintCaption}>
                      {isFr ? 'GLISSER →  PUIS FLICK ↑' : 'SLIDE →  THEN FLICK ↑'}
                    </span>
                  </div>
                )}
                {!showOnboarding && levelHintText && (
                  <div
                    className={`${styles.levelHintPanel} ${isTouchingPad ? styles.levelHintDimmed : ''}`}
                    data-testid="thumb-deck-hint"
                    data-dimmed={isTouchingPad ? 'true' : 'false'}
                    data-diagram={levelDiagramKind ?? 'momentum'}
                    aria-hidden="true"
                  >
                    <ThumbDeckDiagram kind={levelDiagramKind ?? 'momentum'} />
                    <p className={styles.levelHintCaption}>{levelHintText}</p>
                  </div>
                )}
              </div>
            )}

            <div className={styles.controlsOverlay}>
              <div className={styles.leftDock}>
                {touchScheme === 'two-thumb' && (
                  <div className={styles.twoThumbCluster}>
                    <button
                      type="button"
                      className={`${styles.twoThumbKey} ${activeKeys.left ? styles.twoThumbKeyActive : ''}`}
                      aria-label={isFr ? 'Gauche' : 'Left'}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        applyTwoThumb('left', true);
                      }}
                      onPointerUp={(e) => {
                        e.stopPropagation();
                        applyTwoThumb('left', false);
                      }}
                      onPointerCancel={() => applyTwoThumb('left', false)}
                    >
                      ◀
                    </button>
                    <button
                      type="button"
                      className={`${styles.twoThumbKey} ${activeKeys.right ? styles.twoThumbKeyActive : ''}`}
                      aria-label={isFr ? 'Droite' : 'Right'}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        applyTwoThumb('right', true);
                      }}
                      onPointerUp={(e) => {
                        e.stopPropagation();
                        applyTwoThumb('right', false);
                      }}
                      onPointerCancel={() => applyTwoThumb('right', false)}
                    >
                      ▶
                    </button>
                  </div>
                )}

                <div className={styles.restartWrap}>
                  <svg className={styles.restartRingSvg} viewBox="0 0 56 56" aria-hidden="true">
                    <circle
                      cx="28"
                      cy="28"
                      r="24"
                      fill="none"
                      stroke="rgba(31, 39, 51, 0.1)"
                      strokeWidth="3"
                    />
                    <circle
                      cx="28"
                      cy="28"
                      r="24"
                      fill="none"
                      strokeWidth="3"
                      className={styles.restartRingProgress}
                      strokeDasharray={RING_CIRCUMFERENCE}
                      strokeDashoffset={holdingRestart ? 0 : RING_CIRCUMFERENCE}
                    />
                  </svg>
                  <button
                    type="button"
                    className={styles.restartBtn}
                    onPointerDown={handleRestartDown}
                    onPointerUp={handleRestartUp}
                    onPointerCancel={handleRestartCancel}
                    onContextMenu={(e) => e.preventDefault()}
                    aria-label={
                      isFr
                        ? 'Recommencer au checkpoint (maintenir pour tout recommencer)'
                        : 'Respawn at checkpoint (hold for full restart)'
                    }
                    data-testid="deck-restart-btn"
                  >
                    ↻
                  </button>
                </div>
                {clones.length > 1 && (
                  <div className={styles.clonePills} data-testid="thumb-deck-clone-switcher">
                    {clones.map((c) => (
                      <button
                        key={c.index}
                        type="button"
                        className={`${styles.clonePill} ${styles.clonePillExpanded} ${c.focused ? styles.clonePillActive : ''}`}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          callbacks.onSwitchClone?.(c.index);
                        }}
                        aria-pressed={c.focused}
                        aria-label={c.label}
                        data-testid="clone-switch-btn"
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className={styles.rightDock}>
                {showSecondaryAction && secondaryAction && (
                  <button
                    type="button"
                    className={`${styles.actionBtn} ${styles.secondaryActionBtn}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      callbacks.onSecondaryAction?.();
                    }}
                    aria-label={secondaryAction}
                    data-testid="deck-secondary-action-btn"
                  >
                    {QUANTUM_ACTION_GLYPHS[secondaryAction]}
                  </button>
                )}
                {showPrimaryAction && (
                  <button
                    type="button"
                    className={styles.actionBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      callbacks.onContextualAction?.();
                    }}
                    aria-label={contextualAction}
                    data-testid="deck-primary-action-btn"
                  >
                    {QUANTUM_ACTION_GLYPHS[contextualAction]}
                  </button>
                )}
                {touchScheme === 'two-thumb' && (
                  <div className={styles.twoThumbCluster}>
                    <button
                      type="button"
                      className={`${styles.twoThumbKey} ${activeKeys.dive ? styles.twoThumbKeyActive : ''}`}
                      aria-label={isFr ? 'Plonger' : 'Dive'}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        applyTwoThumb('dive', true);
                      }}
                      onPointerUp={(e) => {
                        e.stopPropagation();
                        applyTwoThumb('dive', false);
                      }}
                      onPointerCancel={() => applyTwoThumb('dive', false)}
                    >
                      ▼
                    </button>
                    <button
                      type="button"
                      className={`${styles.twoThumbKey} ${activeKeys.jump ? styles.twoThumbKeyActive : ''}`}
                      aria-label={isFr ? 'Sauter' : 'Jump'}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                        applyTwoThumb('jump', true);
                      }}
                      onPointerUp={(e) => {
                        e.stopPropagation();
                        applyTwoThumb('jump', false);
                      }}
                      onPointerCancel={() => applyTwoThumb('jump', false)}
                    >
                      ▲
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
};

export default ThumbDeck;
