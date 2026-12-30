import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { TouchInputState } from '../input/MobileTouchController';
import { QUANTUM_ACTION_GLYPHS } from '../mechanics/contextualQuantumAction';
import { useGameStore } from '../store';
import { useHudStore } from '../store/hudBridge';
import { hapticFeedback } from '../tools/HapticFeedback';
import { useReducedMotion } from '../tools/useReducedMotion';
import styles from './ThumbDeck.module.css';
import { ThumbDeckDiagram } from './ThumbDeckDiagram';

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

function safeSetPointerCapture(target: Element, pointerId: number): void {
  try {
    target.setPointerCapture?.(pointerId);
  } catch {
    // Ignore NotFoundError when the OS or browser cancels a pointer before capture.
  }
}

const FULL_RESTART_HOLD_MS = 400;
const RING_CIRCUMFERENCE = 2 * Math.PI * 24;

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

  const setTetherVisual = useCallback((visible: boolean, ax = 0, ay = 0, px = 0, py = 0) => {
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
  }, []);

  const releasePadPointer = useCallback(
    (notifyScene: boolean, matchingPointerId?: number) => {
      const currentId = activePadPointerId.current;
      if (matchingPointerId !== undefined && currentId !== matchingPointerId) {
        return;
      }
      activePadPointerId.current = null;
      setIsTouchingPad(false);
      setTetherVisual(false);
      if (notifyScene && currentId !== null) {
        getActiveGameScene()?.handleDeckPointerUp?.(currentId);
      }
    },
    [setTetherVisual]
  );

  const collapsed = collapsedPref && touchScheme === 'one-thumb';
  const hasVictory = Boolean(victory);

  useEffect(() => {
    if (!checkpointSplit) return;
    const t = window.setTimeout(() => clearCheckpointSplit(checkpointSplit.id), 2200);
    return () => window.clearTimeout(t);
  }, [checkpointSplit, clearCheckpointSplit]);

  useEffect(() => {
    const onGlobalUp = (e: PointerEvent) => {
      if (activePadPointerId.current !== null && activePadPointerId.current === e.pointerId) {
        releasePadPointer(true, e.pointerId);
      }
    };
    const onWindowBlur = () => {
      if (activePadPointerId.current !== null) {
        releasePadPointer(true);
      }
    };
    window.addEventListener('pointerup', onGlobalUp);
    window.addEventListener('pointercancel', onGlobalUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('pointerup', onGlobalUp);
      window.removeEventListener('pointercancel', onGlobalUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [releasePadPointer]);

  useEffect(() => {
    void levelZ;
    void isPaused;
    void collapsed;
    void hasVictory;
    void touchScheme;
    releasePadPointer(true);
  }, [levelZ, isPaused, collapsed, hasVictory, touchScheme, releasePadPointer]);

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
  const showOnboarding =
    touchScheme === 'one-thumb' && levelZ === 1 && !completedHints.includes('move_jump');
  const showPrimaryAction = contextualAction !== 'none';
  const showSecondaryAction = secondaryAction !== null && secondaryAction !== 'none';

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
    safeSetPointerCapture(e.currentTarget, e.pointerId);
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
    releasePadPointer(true, e.pointerId);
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
          <div className={styles.surface}>
            {touchScheme === 'one-thumb' && (
              <div
                ref={padRef}
                className={styles.oneThumbPad}
                onPointerDown={handlePadDown}
                onPointerMove={handlePadMove}
                onPointerUp={handlePadUp}
                onPointerCancel={handlePadUp}
                onLostPointerCapture={handlePadUp}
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
                    <ThumbDeckDiagram
                      kind={levelDiagramKind ?? 'momentum'}
                      className={styles.levelDiagramSvg}
                    />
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
                        safeSetPointerCapture(e.currentTarget, e.pointerId);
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
                        safeSetPointerCapture(e.currentTarget, e.pointerId);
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
                        safeSetPointerCapture(e.currentTarget, e.pointerId);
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
                        safeSetPointerCapture(e.currentTarget, e.pointerId);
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

            <div className={styles.bevelOverlay} data-testid="thumb-deck-bevel-overlay">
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

            {touchScheme === 'one-thumb' && (
              <button
                type="button"
                className={`${styles.collapseBtn} ${styles.collapseBtnFloating}`}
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
          </div>
        </>
      )}
    </section>
  );
};

export default ThumbDeck;
