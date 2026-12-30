import type React from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundManager } from '../audio/SoundManager';
import {
  getKishotenketsuBeat,
  getKishotenketsuGlyph,
  getLocalizedElementName,
  getQuartetPosition
} from '../data/elementNamesFr';
import { getCachedLevel, loadLevel } from '../data/levels';
import {
  type ChemicalFamily,
  type PeriodicPosition,
  getChemicalFamily,
  getPeriodicPosition
} from '../data/spectroscopy';
import { type Locale, getStrings } from '../i18n/strings';
import { getMedalDisplayInfo } from '../services/MedalService';
import { useGameStore } from '../store';
import { hapticFeedback } from '../tools/HapticFeedback';
import { useReducedMotion } from '../tools/useReducedMotion';
import type { IsotopeMedal, LevelData } from '../types';
import styles from './PeriodicTable.module.css';
import TrajectoryPreview from './TrajectoryPreview';

export type PeriodicFilter = 'all' | 'incomplete' | 'no_gold' | 'noble_gases';
export type MobileViewMode = 'table' | 'period';

export interface PeriodicTableElementItem {
  id: number;
  symbol: string;
  atom: string;
  hue: string;
  antiHue: string;
  score: string;
  bestMs?: number;
  bestJumps?: number;
  medal: IsotopeMedal;
  disabled: boolean;
  isNobleGas: boolean;
  isSignature: boolean;
  isEntanglement: boolean;
  noblePlayground?: boolean;
  parJumps?: number;
  authorTime?: number;
  cleared: boolean;
  hasGold: boolean;
  challengeCleared: boolean;
  objectivesCount: number;
}

export interface PeriodicTableProps {
  elements: PeriodicTableElementItem[];
  locale: Locale;
  onAtomClick: (id: number, e: React.MouseEvent) => void;
  onAtomSelect: (id: number) => void;
  elementRefCallback?: (z: number, el: HTMLDivElement | null) => void;
}

interface PositionedElement {
  item: PeriodicTableElementItem;
  pos: PeriodicPosition;
  family: ChemicalFamily;
}

const PERIODS = [1, 2, 3, 4, 5, 6, 7] as const;
const MIN_ZOOM = 0.65;
const MAX_ZOOM = 1.6;
const ZOOM_STEP = 0.15;
const MOBILE_BREAKPOINT_PX = 768;

function getInitialViewMode(): MobileViewMode {
  if (typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT_PX) {
    return 'period';
  }
  return 'table';
}

function resolveInitialActiveZ(
  currentLevel: number,
  maxLevel: number,
  elements: PeriodicTableElementItem[]
): number | null {
  if (elements.length === 0) return null;
  const targetZ =
    currentLevel >= 1 && currentLevel <= 118
      ? currentLevel
      : Math.min(Math.max(maxLevel || 1, 1), 118);
  return elements.some((el) => el.id === targetZ) ? targetZ : elements[0].id;
}

function getElementMechanics(
  item: PeriodicTableElementItem,
  pos: PeriodicPosition,
  family: ChemicalFamily,
  labels: ReturnType<typeof getStrings>['periodicTable']['mechanicsLabels']
): string[] {
  const result: string[] = [];
  if (item.isEntanglement) {
    result.push(labels.entanglement);
  }
  if (item.noblePlayground || item.isNobleGas) {
    result.push(labels.noblePlayground);
  }
  if (pos.period === 1) {
    result.push(labels.precisionJump);
  } else if (pos.period === 2) {
    result.push(labels.precisionJump, labels.tunneling);
  } else if (pos.period === 3) {
    result.push(labels.tunneling, labels.gravityPhase);
  } else if (pos.period === 4 || pos.period === 5) {
    result.push(labels.gravityPhase, labels.waveSuperposition);
  } else if (pos.period === 6) {
    result.push(labels.waveSuperposition, labels.pauliRepulsion);
  } else {
    result.push(labels.pauliRepulsion, labels.relativisticHorizon);
  }
  if (family === 'lanthanide_actinide' && !result.includes(labels.waveSuperposition)) {
    result.push(labels.waveSuperposition);
  }
  return result;
}

function matchesFilter(item: PeriodicTableElementItem, filter: PeriodicFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'incomplete') return !item.cleared;
  if (filter === 'no_gold') return !item.hasGold;
  if (filter === 'noble_gases') return item.isNobleGas;
  return true;
}

export const PeriodicTable: React.FC<PeriodicTableProps> = ({
  elements,
  locale,
  onAtomClick,
  onAtomSelect,
  elementRefCallback
}) => {
  const t = getStrings(locale);
  const pt = t.periodicTable;

  const initialActiveZ = useMemo(() => {
    const { currentLevel, maxLevel } = useGameStore.getState();
    return resolveInitialActiveZ(currentLevel, maxLevel, elements);
  }, [elements]);

  const [filter, setFilter] = useState<PeriodicFilter>('all');
  const [viewMode, setViewMode] = useState<MobileViewMode>(getInitialViewMode);
  const [selectedPeriod, setSelectedPeriod] = useState<number>(() =>
    initialActiveZ !== null ? getPeriodicPosition(initialActiveZ).period : 1
  );
  const [highlightedPeriod, setHighlightedPeriod] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [previewZ, setPreviewZ] = useState<number | null>(initialActiveZ);
  const [previewLevelData, setPreviewLevelData] = useState<LevelData | null>(null);
  const [isMobileWidth, setIsMobileWidth] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < MOBILE_BREAKPOINT_PX
  );
  const scores = useGameStore((state) => state.scores);
  const pureSpectra = useGameStore((state) => state.pureSpectra ?? {});
  const reducedEffects = useReducedMotion();
  const previewGhostTrajectory = previewZ !== null ? scores[previewZ]?.ghostTrajectory : undefined;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      setIsMobileWidth(window.innerWidth < MOBILE_BREAKPOINT_PX);
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (previewZ === null || !previewGhostTrajectory) {
      setPreviewLevelData(null);
      return;
    }
    const cached = getCachedLevel(previewZ);
    if (cached) {
      setPreviewLevelData(cached);
      return;
    }
    let cancelled = false;
    void loadLevel(previewZ).then((lvl) => {
      if (!cancelled) setPreviewLevelData(lvl ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [previewZ, previewGhostTrajectory]);

  const tileRefs = useRef<Map<number, HTMLDivElement | null>>(new Map());
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const periodStripRef = useRef<HTMLDivElement | null>(null);
  const initialPeriodRef = useRef<number>(selectedPeriod);
  const dragPanRef = useRef<{ startX: number; scrollLeft: number } | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);

  useEffect(() => {
    const p = initialPeriodRef.current;
    if (p <= 1) return;
    const chip = periodStripRef.current?.querySelector<HTMLElement>(`[data-period-chip="${p}"]`);
    chip?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
  }, []);

  const positionedElements = useMemo<PositionedElement[]>(
    () =>
      elements.map((item) => ({
        item,
        pos: getPeriodicPosition(item.id),
        family: getChemicalFamily(item.id)
      })),
    [elements]
  );

  useEffect(() => {
    if (elements.length === 0) {
      setPreviewZ(null);
      return;
    }
    const stillPresent = elements.some((el) => el.id === previewZ);
    if (!stillPresent) {
      setPreviewZ(elements[0].id);
    }
  }, [elements, previewZ]);

  const periodStats = useMemo(() => {
    const map = new Map<
      number,
      { total: number; completed: number; gold: number; stars: number; maxStars: number }
    >();
    for (const p of PERIODS) {
      map.set(p, { total: 0, completed: 0, gold: 0, stars: 0, maxStars: 0 });
    }
    for (const { item, pos } of positionedElements) {
      const entry = map.get(pos.period);
      if (!entry) continue;
      entry.total += 1;
      entry.maxStars += 3;
      if (item.cleared) entry.completed += 1;
      if (item.hasGold) entry.gold += 1;
      entry.stars += item.objectivesCount;
    }
    return map;
  }, [positionedElements]);

  const previewEntry = useMemo(() => {
    if (positionedElements.length === 0) return null;
    return positionedElements.find((entry) => entry.item.id === previewZ) ?? positionedElements[0];
  }, [positionedElements, previewZ]);

  const registerTileRef = useCallback(
    (z: number, node: HTMLDivElement | null) => {
      tileRefs.current.set(z, node);
      elementRefCallback?.(z, node);
    },
    [elementRefCallback]
  );

  const findNextGridTarget = useCallback(
    (
      currentZ: number,
      key: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'
    ): number | null => {
      const candidates =
        viewMode === 'period'
          ? positionedElements.filter(
              ({ item, pos }) => pos.period === selectedPeriod && matchesFilter(item, filter)
            )
          : positionedElements;

      const currentIndex = candidates.findIndex((c) => c.item.id === currentZ);
      if (currentIndex === -1) return null;

      if (viewMode === 'period') {
        if (key === 'ArrowRight' || key === 'ArrowDown') {
          const next = candidates[currentIndex + 1];
          return next ? next.item.id : null;
        }
        const prev = candidates[currentIndex - 1];
        return prev ? prev.item.id : null;
      }

      // Spatial 2D grid navigation in 18x10 IUPAC table
      const current = candidates[currentIndex];
      const { gridRow, gridColumn } = current.pos;

      if (key === 'ArrowRight') {
        const sameRowRight = candidates
          .filter((c) => c.pos.gridRow === gridRow && c.pos.gridColumn > gridColumn)
          .sort((a, b) => a.pos.gridColumn - b.pos.gridColumn);
        if (sameRowRight.length > 0) return sameRowRight[0].item.id;
        const nextRows = candidates
          .filter((c) => c.pos.gridRow > gridRow)
          .sort((a, b) => a.pos.gridRow - b.pos.gridRow || a.pos.gridColumn - b.pos.gridColumn);
        return nextRows[0]?.item.id ?? null;
      }

      if (key === 'ArrowLeft') {
        const sameRowLeft = candidates
          .filter((c) => c.pos.gridRow === gridRow && c.pos.gridColumn < gridColumn)
          .sort((a, b) => b.pos.gridColumn - a.pos.gridColumn);
        if (sameRowLeft.length > 0) return sameRowLeft[0].item.id;
        const prevRows = candidates
          .filter((c) => c.pos.gridRow < gridRow)
          .sort((a, b) => b.pos.gridRow - a.pos.gridRow || b.pos.gridColumn - a.pos.gridColumn);
        return prevRows[0]?.item.id ?? null;
      }

      if (key === 'ArrowDown') {
        const below = candidates.filter((c) => c.pos.gridRow > gridRow);
        if (below.length === 0) return null;
        const minRow = Math.min(...below.map((c) => c.pos.gridRow));
        const nearestRow = below.filter((c) => c.pos.gridRow === minRow);
        nearestRow.sort(
          (a, b) =>
            Math.abs(a.pos.gridColumn - gridColumn) - Math.abs(b.pos.gridColumn - gridColumn)
        );
        return nearestRow[0]?.item.id ?? null;
      }

      // ArrowUp
      const above = candidates.filter((c) => c.pos.gridRow < gridRow);
      if (above.length === 0) return null;
      const maxRow = Math.max(...above.map((c) => c.pos.gridRow));
      const nearestRow = above.filter((c) => c.pos.gridRow === maxRow);
      nearestRow.sort(
        (a, b) => Math.abs(a.pos.gridColumn - gridColumn) - Math.abs(b.pos.gridColumn - gridColumn)
      );
      return nearestRow[0]?.item.id ?? null;
    },
    [filter, positionedElements, selectedPeriod, viewMode]
  );

  const handleTileKeyDown = (z: number, e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onAtomSelect(z);
      return;
    }
    if (
      e.key === 'ArrowUp' ||
      e.key === 'ArrowDown' ||
      e.key === 'ArrowLeft' ||
      e.key === 'ArrowRight'
    ) {
      e.preventDefault();
      const targetZ = findNextGridTarget(z, e.key);
      if (targetZ !== null) {
        setPreviewZ(targetZ);
        const node = tileRefs.current.get(targetZ);
        node?.focus();
      }
    }
  };

  const getMedalClass = (medal: IsotopeMedal): string => {
    if (medal === 'gold') return styles.medalGold;
    if (medal === 'silver') return styles.medalSilver;
    if (medal === 'bronze') return styles.medalBronze;
    return '';
  };

  const handlePeriodChipClick = (period: number) => {
    soundManager.playUiClick('toggle');
    hapticFeedback.triggerUiTap();
    setSelectedPeriod(period);
    if (viewMode === 'table') {
      setHighlightedPeriod((prev) => (prev === period ? null : period));
      const firstInPeriod = positionedElements.find((el) => el.pos.period === period);
      if (firstInPeriod) {
        setPreviewZ(firstInPeriod.item.id);
      }
    }
  };

  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'touch' || !viewportRef.current) return;
    dragPanRef.current = {
      startX: e.clientX,
      scrollLeft: viewportRef.current.scrollLeft
    };
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragPanRef.current || !viewportRef.current) return;
    const dx = e.clientX - dragPanRef.current.startX;
    if (Math.abs(dx) > 8) {
      suppressNextClickRef.current = true;
    }
    viewportRef.current.scrollLeft = dragPanRef.current.scrollLeft - dx;
  };

  const handleViewportPointerUp = () => {
    dragPanRef.current = null;
  };

  const recordTileTransitionOrigin = (id: number, el?: Element | null) => {
    const target = el ?? tileRefs.current.get(id);
    if (
      !target ||
      typeof window === 'undefined' ||
      typeof target.getBoundingClientRect !== 'function'
    ) {
      return;
    }
    const rect = target.getBoundingClientRect();
    const vw = Math.max(1, window.innerWidth);
    const vh = Math.max(1, window.innerHeight);
    useGameStore.getState().setTransitionOrigin({
      nx: Math.max(0, Math.min(1, (rect.left + rect.width * 0.5) / vw)),
      ny: Math.max(0, Math.min(1, (rect.top + rect.height * 0.5) / vh))
    });
  };

  const isCompactTapMode = viewMode === 'period' || isMobileWidth;

  const handleTileClick = (id: number, e: React.MouseEvent) => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      e.preventDefault();
      return;
    }
    soundManager.playElementSpectroNote(id);
    hapticFeedback.triggerUiTap();

    if (isCompactTapMode && previewZ !== id) {
      setPreviewZ(id);
      return;
    }

    recordTileTransitionOrigin(id, e.currentTarget);
    onAtomClick(id, e);
  };

  const periodViewElements = useMemo(
    () =>
      positionedElements.filter(
        ({ item, pos }) => pos.period === selectedPeriod && matchesFilter(item, filter)
      ),
    [filter, positionedElements, selectedPeriod]
  );

  const selectedPeriodStats = periodStats.get(selectedPeriod) ?? {
    total: 0,
    completed: 0,
    gold: 0,
    stars: 0,
    maxStars: 0
  };

  return (
    <div className={styles.wrapper} data-testid="periodic-table-root">
      {/* Controls Bar: Quick Filters + Mobile View Switch + Zoom */}
      <div className={styles.controlsBar}>
        <div className={styles.filterGroup} data-testid="periodic-filters">
          {(
            [
              ['all', pt.filters.all],
              ['incomplete', pt.filters.incomplete],
              ['no_gold', pt.filters.noGold],
              ['noble_gases', pt.filters.nobleGases]
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              data-filter={key}
              aria-pressed={filter === key}
              className={`${styles.filterButton} ${filter === key ? styles.filterButtonActive : ''}`}
              onClick={() => {
                soundManager.playUiClick('toggle');
                hapticFeedback.triggerUiTap();
                setFilter(key);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={styles.viewAndZoomGroup}>
          <div className={styles.viewToggleGroup} data-testid="mobile-view-toggle">
            <button
              type="button"
              aria-pressed={viewMode === 'period'}
              className={`${styles.viewToggleButton} ${
                viewMode === 'period' ? styles.viewToggleButtonActive : ''
              }`}
              onClick={() => setViewMode('period')}
            >
              {pt.viewPeriod}
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'table'}
              className={`${styles.viewToggleButton} ${
                viewMode === 'table' ? styles.viewToggleButtonActive : ''
              }`}
              onClick={() => setViewMode('table')}
            >
              {pt.viewTable}
            </button>
          </div>

          {viewMode === 'table' && (
            <div className={styles.zoomControls} data-testid="table-zoom-controls">
              <button
                type="button"
                className={styles.zoomButton}
                aria-label={pt.zoomOut}
                onClick={() => setZoom((z) => Math.max(MIN_ZOOM, +(z - ZOOM_STEP).toFixed(2)))}
              >
                −
              </button>
              <button
                type="button"
                className={styles.zoomButton}
                aria-label={pt.zoomReset}
                onClick={() => setZoom(1)}
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                className={styles.zoomButton}
                aria-label={pt.zoomIn}
                onClick={() => setZoom((z) => Math.min(MAX_ZOOM, +(z + ZOOM_STEP).toFixed(2)))}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Period Progress Strip (P1..P7) with Star Counter per Period */}
      <div
        ref={periodStripRef}
        className={styles.periodProgressStrip}
        data-testid="period-progress-strip"
      >
        {PERIODS.map((p) => {
          const stats = periodStats.get(p) ?? {
            total: 0,
            completed: 0,
            gold: 0,
            stars: 0,
            maxStars: 0
          };
          const starsPct = stats.maxStars > 0 ? (stats.stars / stats.maxStars) * 100 : 0;
          const goldPct = stats.total > 0 ? (stats.gold / stats.total) * 100 : 0;
          const isActive = viewMode === 'period' ? selectedPeriod === p : highlightedPeriod === p;
          return (
            <button
              key={p}
              type="button"
              data-period-chip={p}
              aria-pressed={isActive}
              className={`${styles.periodChip} ${isActive ? styles.periodChipActive : ''}`}
              onClick={() => handlePeriodChipClick(p)}
            >
              <div className={styles.periodChipHeader}>
                <strong>{pt.periodShort(p)}</strong>
                <span className={styles.periodChipCounts} data-testid={`period-stars-${p}`}>
                  ★{stats.stars}/{stats.maxStars}
                </span>
              </div>
              <div className={styles.periodProgressTrack}>
                <div className={styles.periodProgressFill} style={{ width: `${starsPct}%` }} />
                {goldPct > 0 && (
                  <div className={styles.periodProgressGold} style={{ width: `${goldPct}%` }} />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Content: Period Focused View (Mobile Portrait default) or 118-Element IUPAC Table Grid */}
      {viewMode === 'period' ? (
        <div className={styles.periodFocusedContainer} data-testid="period-focused-view">
          <div className={styles.periodFocusedHeader}>
            <span>{pt.periodFull(selectedPeriod)}</span>
            <span className={styles.periodHeaderStars} data-testid="period-focused-stars">
              ★ {selectedPeriodStats.stars} / {selectedPeriodStats.maxStars}
            </span>
          </div>
          {periodViewElements.length === 0 ? (
            <div className={styles.emptyFilterState}>—</div>
          ) : (
            <div className={styles.periodCardsGrid}>
              {periodViewElements.map(({ item, pos }) => {
                const medalInfo = getMedalDisplayInfo(item.medal, locale);
                return (
                  <div
                    key={`${item.id}-${item.symbol}`}
                    ref={(node) => registerTileRef(item.id, node)}
                    data-z={item.id}
                    data-symbol={item.symbol}
                    data-group={pos.group}
                    data-period={pos.period}
                    data-block={pos.block}
                    data-grid-row={pos.gridRow}
                    data-grid-col={pos.gridColumn}
                    data-noble={item.isNobleGas ? 'true' : undefined}
                    data-signature={item.isSignature ? 'true' : undefined}
                    role="button"
                    tabIndex={item.disabled ? -1 : 0}
                    className={`${styles.periodCard} ${getMedalClass(item.medal)} ${
                      previewZ === item.id ? styles.periodCardSelected : ''
                    } ${item.disabled ? styles.menuItemDisabled : ''}`}
                    onClick={(e) => handleTileClick(item.id, e)}
                    onMouseEnter={() => {
                      if (!isCompactTapMode) setPreviewZ(item.id);
                    }}
                    onFocus={() => {
                      if (!isCompactTapMode) setPreviewZ(item.id);
                    }}
                    onKeyDown={(e) => handleTileKeyDown(item.id, e)}
                  >
                    <div
                      className={styles.periodCardSwatch}
                      style={{ backgroundColor: item.hue, color: item.antiHue }}
                    >
                      <span className={styles.tileZ}>{item.id}</span>
                      {item.isSignature && (
                        <span
                          className={styles.tileSignatureBadge}
                          data-testid={`signature-badge-${item.id}`}
                          title={pt.preview.signatureBadge}
                          aria-hidden="true"
                        >
                          ★
                        </span>
                      )}
                      <span className={styles.tileSymbol}>{item.symbol}</span>
                      {item.medal !== 'none' && (
                        <span
                          className={styles.tileMedalStar}
                          style={{ color: medalInfo.color }}
                          title={medalInfo.label}
                          aria-label={medalInfo.label}
                        >
                          {medalInfo.symbol}
                        </span>
                      )}
                    </div>
                    <div className={styles.periodCardInfo}>
                      <div className={styles.periodCardTopLine}>
                        <span className={styles.periodCardName}>{item.atom}</span>
                        <div
                          className={styles.objectivesRow}
                          data-testid={`objectives-${item.id}`}
                          data-objectives-count={item.objectivesCount}
                        >
                          <span
                            className={`${styles.objectiveIcon} ${
                              item.cleared ? styles.objectiveClearDone : styles.objectivePending
                            }`}
                            data-objective-clear={item.cleared ? 'true' : 'false'}
                            title={pt.preview.objectiveClear}
                            aria-label={`${pt.preview.objectiveClear}: ${item.cleared ? 'done' : 'pending'}`}
                          >
                            ●
                          </span>
                          <span
                            className={`${styles.objectiveIcon} ${
                              item.hasGold ? styles.objectiveGoldDone : styles.objectivePending
                            }`}
                            data-objective-gold={item.hasGold ? 'true' : 'false'}
                            title={pt.preview.objectiveGold}
                            aria-label={`${pt.preview.objectiveGold}: ${item.hasGold ? 'done' : 'pending'}`}
                          >
                            ★
                          </span>
                          <span
                            className={`${styles.objectiveIcon} ${
                              item.challengeCleared
                                ? styles.objectiveChallengeDone
                                : styles.objectivePending
                            }`}
                            data-objective-challenge={item.challengeCleared ? 'true' : 'false'}
                            title={pt.preview.objectiveChallenge}
                            aria-label={`${pt.preview.objectiveChallenge}: ${item.challengeCleared ? 'done' : 'pending'}`}
                          >
                            ◆
                          </span>
                        </div>
                      </div>
                      <span className={styles.periodCardMeta}>
                        G{pos.group} · {item.score}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div
          ref={viewportRef}
          className={styles.tableViewport}
          onPointerDown={handleViewportPointerDown}
          onPointerMove={handleViewportPointerMove}
          onPointerUp={handleViewportPointerUp}
          onPointerCancel={handleViewportPointerUp}
        >
          <div
            className={styles.tableZoomSurface}
            style={{ transform: `scale(${zoom})`, width: `${100 / Math.min(1, zoom)}%` }}
          >
            <div className={styles.periodicGrid} data-testid="periodic-table-grid">
              {/* Placeholders for detached Lanthanide (57-71) and Actinide (89-103) blocks */}
              <div
                className={styles.seriesPlaceholder}
                style={{ gridRow: 6, gridColumn: 3 }}
                aria-hidden="true"
              >
                <span>57–71</span>
                <span>La–Lu</span>
              </div>
              <div
                className={styles.seriesPlaceholder}
                style={{ gridRow: 7, gridColumn: 3 }}
                aria-hidden="true"
              >
                <span>89–103</span>
                <span>Ac–Lr</span>
              </div>

              {/* Row Labels for detached f-block rows */}
              <div
                className={styles.seriesRowLabel}
                style={{ gridRow: 9, gridColumn: '1 / 4' }}
                aria-hidden="true"
              >
                {pt.lanthanides}
              </div>
              <div
                className={styles.seriesRowLabel}
                style={{ gridRow: 10, gridColumn: '1 / 4' }}
                aria-hidden="true"
              >
                {pt.actinides}
              </div>

              {/* All 118 Periodic Table Tiles placed at exact IUPAC gridRow / gridColumn */}
              {positionedElements.map(({ item, pos }) => {
                const medalInfo = getMedalDisplayInfo(item.medal, locale);
                const isMatch = matchesFilter(item, filter);
                const isPeriodHighlighted = highlightedPeriod === pos.period;
                const isPreviewed = previewEntry?.item.id === item.id;
                const quartetBeat = getKishotenketsuBeat(item.id);
                const quartetPos = getQuartetPosition(item.id);
                const localizedName = getLocalizedElementName(item.id, item.atom, locale);

                return (
                  <div
                    key={`${item.id}-${item.symbol}`}
                    ref={(node) => registerTileRef(item.id, node)}
                    data-z={item.id}
                    data-symbol={item.symbol}
                    data-group={pos.group}
                    data-period={pos.period}
                    data-block={pos.block}
                    data-grid-row={pos.gridRow}
                    data-grid-col={pos.gridColumn}
                    data-noble={item.isNobleGas ? 'true' : undefined}
                    data-signature={item.isSignature ? 'true' : undefined}
                    data-pure-spectrum={pureSpectra[item.id] ? 'true' : undefined}
                    data-quartet-beat={quartetBeat}
                    data-quartet-pos={quartetPos}
                    title={`${localizedName} · ${getKishotenketsuGlyph(quartetBeat)}`}
                    data-filtered-out={!isMatch ? 'true' : undefined}
                    role="button"
                    tabIndex={item.disabled ? -1 : 0}
                    style={{
                      gridRow: pos.gridRow,
                      gridColumn: pos.gridColumn,
                      backgroundColor: item.hue,
                      color: item.antiHue,
                      borderColor: !item.disabled ? `${item.antiHue}55` : undefined
                    }}
                    className={`${styles.elementTile} ${getMedalClass(item.medal)} ${
                      item.isNobleGas ? styles.nobleGasTile : ''
                    } ${pureSpectra[item.id] ? styles.pureSpectrumTile : ''} ${
                      quartetPos === 'start'
                        ? styles.quartetStart
                        : quartetPos === 'mid'
                          ? styles.quartetMid
                          : ''
                    } ${item.disabled ? styles.menuItemDisabled : ''} ${
                      !isMatch ? styles.elementTileFilteredOut : ''
                    } ${isPeriodHighlighted ? styles.elementTilePeriodHighlight : ''} ${
                      isPreviewed ? styles.elementTilePreviewed : ''
                    }`}
                    onClick={(e) => handleTileClick(item.id, e)}
                    onMouseEnter={() => {
                      if (!isCompactTapMode) setPreviewZ(item.id);
                    }}
                    onFocus={() => {
                      if (!isCompactTapMode) setPreviewZ(item.id);
                    }}
                    onKeyDown={(e) => handleTileKeyDown(item.id, e)}
                  >
                    <span className={styles.tileZ}>{item.id}</span>
                    {item.isSignature && (
                      <span
                        className={styles.tileSignatureBadge}
                        data-testid={`signature-badge-${item.id}`}
                        title={pt.preview.signatureBadge}
                        aria-hidden="true"
                      >
                        ★
                      </span>
                    )}
                    <span className={styles.tileSymbol}>{item.symbol}</span>
                    <span className={styles.tileName}>{item.atom}</span>
                    <div
                      className={styles.tileObjectives}
                      data-testid={`tile-objectives-${item.id}`}
                      data-objectives-count={item.objectivesCount}
                    >
                      <span
                        className={`${styles.tileObjectiveDot} ${
                          item.cleared ? styles.objectiveClearDone : styles.objectivePending
                        }`}
                        data-objective-clear={item.cleared ? 'true' : 'false'}
                      >
                        ●
                      </span>
                      <span
                        className={`${styles.tileObjectiveDot} ${
                          item.hasGold ? styles.objectiveGoldDone : styles.objectivePending
                        }`}
                        data-objective-gold={item.hasGold ? 'true' : 'false'}
                      >
                        ★
                      </span>
                      <span
                        className={`${styles.tileObjectiveDot} ${
                          item.challengeCleared
                            ? styles.objectiveChallengeDone
                            : styles.objectivePending
                        }`}
                        data-objective-challenge={item.challengeCleared ? 'true' : 'false'}
                      >
                        ◆
                      </span>
                    </div>
                    {item.medal !== 'none' && (
                      <span className={styles.srOnly} aria-label={medalInfo.label}>
                        {medalInfo.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Element Preview Panel */}
      {previewEntry && (
        <section className={styles.previewPanel} data-testid="element-preview-panel">
          <div className={styles.previewIdentity}>
            <div
              className={`${styles.previewSwatch} ${getMedalClass(previewEntry.item.medal)}`}
              style={{
                backgroundColor: previewEntry.item.hue,
                color: previewEntry.item.antiHue
              }}
            >
              <span className={styles.previewSwatchZ}>{previewEntry.item.id}</span>
              <span className={styles.previewSwatchSymbol}>{previewEntry.item.symbol}</span>
            </div>
            <div className={styles.previewTitleGroup}>
              <h2 className={styles.previewTitle}>
                #{previewEntry.item.id} — {previewEntry.item.atom}
              </h2>
              <div className={styles.previewSubtitle}>
                <span className={styles.previewBadge}>{pt.families[previewEntry.family]}</span>
                <span>
                  {pt.preview.position(
                    previewEntry.pos.group,
                    previewEntry.pos.period,
                    previewEntry.pos.block
                  )}
                </span>
                {previewEntry.item.isSignature && (
                  <span className={`${styles.previewBadge} ${styles.previewBadgeSignature}`}>
                    {pt.preview.signatureBadge}
                  </span>
                )}
                {previewEntry.item.isNobleGas && (
                  <span className={`${styles.previewBadge} ${styles.previewBadgeNoble}`}>
                    {pt.preview.nobleGasBadge}
                  </span>
                )}
                {previewEntry.item.isEntanglement && (
                  <span className={`${styles.previewBadge} ${styles.previewBadgeEntangled}`}>
                    {pt.preview.entanglementBadge}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className={styles.previewStats}>
            <div className={styles.previewStatBlock}>
              <span className={styles.previewStatLabel}>{pt.preview.objectivesLabel}</span>
              <div className={styles.previewObjectives} data-testid="preview-objectives">
                <span
                  className={
                    previewEntry.item.cleared ? styles.objectiveClearDone : styles.objectivePending
                  }
                >
                  ● {pt.preview.objectiveClear}
                </span>
                <span
                  className={
                    previewEntry.item.hasGold ? styles.objectiveGoldDone : styles.objectivePending
                  }
                >
                  ★ {pt.preview.objectiveGold}
                </span>
                <span
                  className={
                    previewEntry.item.challengeCleared
                      ? styles.objectiveChallengeDone
                      : styles.objectivePending
                  }
                >
                  ◆ {pt.preview.objectiveChallenge}
                </span>
              </div>
            </div>

            <div className={styles.previewStatBlock}>
              <span className={styles.previewStatLabel}>{pt.preview.bestTime}</span>
              <span className={styles.previewStatValue}>
                {previewEntry.item.bestMs && previewEntry.item.bestMs > 0
                  ? previewEntry.item.score
                  : pt.preview.noRecord}
              </span>
            </div>

            <div className={styles.previewStatBlock}>
              <span className={styles.previewStatLabel}>{pt.preview.bestJumps}</span>
              <span className={styles.previewStatValue}>
                {previewEntry.item.bestJumps !== undefined
                  ? `${previewEntry.item.bestJumps}${t.levelSelection.jumpSuffix}`
                  : '—'}
              </span>
            </div>

            <div className={styles.previewStatBlock}>
              <span className={styles.previewStatLabel}>{pt.preview.medal}</span>
              <span
                className={styles.previewStatValue}
                style={{
                  color:
                    previewEntry.item.medal === 'gold'
                      ? '#9E6E18'
                      : previewEntry.item.medal === 'silver'
                        ? '#4A5568'
                        : previewEntry.item.medal === 'bronze'
                          ? '#9A4D09'
                          : '#596270'
                }}
              >
                {getMedalDisplayInfo(previewEntry.item.medal, locale).shortLabel}
              </span>
            </div>

            <div className={styles.previewStatBlock}>
              <span className={styles.previewStatLabel}>{pt.preview.mechanics}</span>
              <div className={styles.previewMechanics}>
                {getElementMechanics(
                  previewEntry.item,
                  previewEntry.pos,
                  previewEntry.family,
                  pt.mechanicsLabels
                ).map((mech) => (
                  <span key={mech} className={styles.mechanicPill}>
                    {mech}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            className={styles.previewActionButton}
            disabled={previewEntry.item.disabled}
            onClick={() => {
              soundManager.playElementSpectroNote(previewEntry.item.id);
              hapticFeedback.triggerUiTap();
              recordTileTransitionOrigin(previewEntry.item.id);
              onAtomSelect(previewEntry.item.id);
            }}
          >
            {previewEntry.item.disabled ? pt.preview.locked : pt.preview.play}
          </button>

          {previewEntry.item.cleared && previewGhostTrajectory && previewLevelData && (
            <TrajectoryPreview
              level={previewLevelData}
              ghostTrajectory={previewGhostTrajectory}
              reducedEffects={reducedEffects}
              compact
            />
          )}
        </section>
      )}
    </div>
  );
};

export default PeriodicTable;
