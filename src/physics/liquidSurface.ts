export interface LiquidColumn {
  height: number;
  velocity: number;
}

export interface LiquidSurfaceState {
  columns: LiquidColumn[];
  width: number;
  tension: number;
  damping: number;
  spread: number;
  leftDeltas?: Float64Array;
  rightDeltas?: Float64Array;
}

/**
 * Creates a lightweight 1D spring-damper water surface simulation for a liquid basin.
 * Pure visual physics (never alters Arcade colliders or hero trajectories).
 */
export function createLiquidSurface(
  width: number,
  columnCount?: number,
  tension = 0.028,
  damping = 0.045,
  spread = 0.22
): LiquidSurfaceState {
  const safeWidth = Math.max(24, width);
  const count = Math.max(8, Math.min(22, columnCount ?? Math.round(safeWidth / 14)));
  const columns: LiquidColumn[] = [];
  for (let i = 0; i < count; i++) {
    columns.push({ height: 0, velocity: 0 });
  }
  return {
    columns,
    width: safeWidth,
    tension,
    damping,
    spread,
    leftDeltas: new Float64Array(count),
    rightDeltas: new Float64Array(count)
  };
}

/**
 * Injects a localized splash impulse at normalized or local horizontal coordinate `localX`.
 */
export function splashLiquidSurface(
  surface: LiquidSurfaceState,
  localX: number,
  velocity: number
): void {
  const cols = surface.columns;
  if (cols.length === 0 || !Number.isFinite(velocity)) return;
  const clampedX = Math.max(0, Math.min(surface.width, localX));
  const idx = Math.round((clampedX / Math.max(1, surface.width)) * (cols.length - 1));
  const clampedVel = Math.max(-14, Math.min(14, velocity));

  cols[idx].velocity += clampedVel;
  if (idx > 0) cols[idx - 1].velocity += clampedVel * 0.52;
  if (idx < cols.length - 1) cols[idx + 1].velocity += clampedVel * 0.52;
}

/**
 * Advances the spring-damper wave equation with neighbor coupling.
 * Stable across variable frame rates via bounded substeps and zero per-frame allocations.
 */
export function stepLiquidSurface(surface: LiquidSurfaceState, deltaMs: number): void {
  const cols = surface.columns;
  const n = cols.length;
  if (n === 0 || deltaMs <= 0) return;

  const dtScale = Math.min(2.2, Math.max(0.1, deltaMs / 16.6667));
  const steps = dtScale > 1.2 ? 2 : 1;
  const sub = dtScale / steps;

  let leftDeltas = surface.leftDeltas;
  let rightDeltas = surface.rightDeltas;
  if (!leftDeltas || leftDeltas.length < n) {
    leftDeltas = new Float64Array(n);
    surface.leftDeltas = leftDeltas;
  }
  if (!rightDeltas || rightDeltas.length < n) {
    rightDeltas = new Float64Array(n);
    surface.rightDeltas = rightDeltas;
  }

  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < n; i++) {
      const col = cols[i];
      const accel = -surface.tension * col.height - surface.damping * col.velocity;
      col.velocity += accel * sub;
      col.height = Math.max(-10, Math.min(10, col.height + col.velocity * sub));
    }

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < n; i++) {
        if (i > 0) {
          leftDeltas[i] = surface.spread * (cols[i].height - cols[i - 1].height) * sub;
          cols[i - 1].velocity += leftDeltas[i];
        }
        if (i < n - 1) {
          rightDeltas[i] = surface.spread * (cols[i].height - cols[i + 1].height) * sub;
          cols[i + 1].velocity += rightDeltas[i];
        }
      }
      for (let i = 0; i < n; i++) {
        if (i > 0)
          cols[i - 1].height = Math.max(
            -10,
            Math.min(10, cols[i - 1].height + leftDeltas[i] * 0.45)
          );
        if (i < n - 1)
          cols[i + 1].height = Math.max(
            -10,
            Math.min(10, cols[i + 1].height + rightDeltas[i] * 0.45)
          );
      }
    }
  }
}

/**
 * Samples the interpolated wave height at local coordinate `localX`.
 */
export function sampleLiquidSurfaceHeight(surface: LiquidSurfaceState, localX: number): number {
  const cols = surface.columns;
  if (cols.length === 0) return 0;
  if (cols.length === 1) return cols[0].height;
  const u = Math.max(0, Math.min(1, localX / Math.max(1, surface.width)));
  const f = u * (cols.length - 1);
  const i0 = Math.floor(f);
  const i1 = Math.min(cols.length - 1, i0 + 1);
  const t = f - i0;
  return cols[i0].height * (1 - t) + cols[i1].height * t;
}
