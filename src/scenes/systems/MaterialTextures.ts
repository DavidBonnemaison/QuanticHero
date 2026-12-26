import type { ChemicalFamily } from '../../data/spectroscopy';

/**
 * Deterministic seeded PRNG (Mulberry32) so procedural grain and chemical-family
 * surface textures are 100% reproducible across devices, snapshots, and sessions.
 */
export function createMaterialRng(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };
}

/**
 * Deterministic 32-bit FNV-1a hash for chemical-family seed isolation
 * (avoids length collisions such as `noble_gas` vs `metalloid`).
 */
export function hashMaterialFamily(family: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < family.length; i++) {
    hash ^= family.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export const PAPER_GRAIN_TILE_SIZE = 128;

export interface FamilySurfaceDescriptor {
  family: ChemicalFamily;
  grainAlpha: number;
  patternKind:
    | 'alabaster'
    | 'ceramic'
    | 'brushed_metal'
    | 'mineral_hatch'
    | 'obsidian_speck'
    | 'circuit_grid'
    | 'industrial_rib';
}

export const FAMILY_SURFACE_DESCRIPTORS: Record<ChemicalFamily, FamilySurfaceDescriptor> = {
  noble_gas: { family: 'noble_gas', grainAlpha: 0.025, patternKind: 'alabaster' },
  alkali_alkaline_earth: {
    family: 'alkali_alkaline_earth',
    grainAlpha: 0.048,
    patternKind: 'ceramic'
  },
  transition_metal: {
    family: 'transition_metal',
    grainAlpha: 0.036,
    patternKind: 'brushed_metal'
  },
  nonmetal_halogen: {
    family: 'nonmetal_halogen',
    grainAlpha: 0.04,
    patternKind: 'mineral_hatch'
  },
  lanthanide_actinide: {
    family: 'lanthanide_actinide',
    grainAlpha: 0.055,
    patternKind: 'obsidian_speck'
  },
  metalloid: { family: 'metalloid', grainAlpha: 0.038, patternKind: 'circuit_grid' },
  post_transition: {
    family: 'post_transition',
    grainAlpha: 0.044,
    patternKind: 'industrial_rib'
  }
};

let cachedPaperGrainCanvas: HTMLCanvasElement | null = null;

/**
 * Generates or returns a cached 128x128 tileable paper/plaster micro-grain canvas.
 * Safely returns null in headless environments without DOM canvas support.
 */
export function getPaperGrainCanvas(): HTMLCanvasElement | null {
  if (cachedPaperGrainCanvas) return cachedPaperGrainCanvas;
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return null;
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = PAPER_GRAIN_TILE_SIZE;
    canvas.height = PAPER_GRAIN_TILE_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const rng = createMaterialRng(0x51a7c3);
    const size = PAPER_GRAIN_TILE_SIZE;

    // Fine monochromatic mineral speckle (+/- warm/cool micro-fibers)
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const n = rng();
        if (n < 0.32) {
          const alpha = 0.04 + rng() * 0.08;
          ctx.fillStyle = `rgba(38, 42, 54, ${alpha.toFixed(3)})`;
          ctx.fillRect(x, y, 2, 2);
        } else if (n > 0.68) {
          const alpha = 0.05 + rng() * 0.09;
          ctx.fillStyle = `rgba(255, 252, 245, ${alpha.toFixed(3)})`;
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    // Subtle paper fibers (ultra-short organic hairlines)
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 42; i++) {
      const fx = rng() * size;
      const fy = rng() * size;
      const len = 3 + rng() * 7;
      const ang = rng() * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(38, 42, 54, 0.045)' : 'rgba(255, 255, 255, 0.075)';
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      ctx.stroke();
    }

    cachedPaperGrainCanvas = canvas;
    return canvas;
  } catch {
    return null;
  }
}

/**
 * Applies subtle paper/plaster grain across a rectangular canvas region.
 * Falls back to lightweight deterministic speckles when `createPattern` is unavailable.
 */
export function applyPaperGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  alpha = 0.38
): void {
  if (w <= 0 || h <= 0 || alpha <= 0) return;

  const grainCanvas = getPaperGrainCanvas();
  if (grainCanvas && typeof ctx.createPattern === 'function') {
    try {
      const pattern = ctx.createPattern(grainCanvas, 'repeat');
      if (pattern) {
        ctx.save?.();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        ctx.fillStyle = pattern;
        ctx.fillRect(x, y, w, h);
        ctx.restore?.();
        return;
      }
    } catch {
      // Fallback below
    }
  }

  // Deterministic lightweight fallback for headless canvas mocks
  const rng = createMaterialRng(Math.round(x * 31 + y * 17 + w * 7 + h * 13));
  const count = Math.min(64, Math.max(4, Math.floor((w * h) / 600)));
  ctx.save?.();
  for (let i = 0; i < count; i++) {
    const px = x + rng() * w;
    const py = y + rng() * h;
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(38, 42, 54, ${(alpha * 0.08).toFixed(3)})`
        : `rgba(255, 255, 255, ${(alpha * 0.1).toFixed(3)})`;
    ctx.fillRect(px, py, 2, 2);
  }
  ctx.restore?.();
}

/**
 * Overlays a subtle, tactile chemical-family material signature onto a block's
 * front face without harming contrast or legibility (Section 3.5).
 */
export function applyChemicalFamilyTexture(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  family?: ChemicalFamily
): void {
  if (!family || w < 4 || h < 4) return;
  const desc = FAMILY_SURFACE_DESCRIPTORS[family];
  if (!desc) return;

  const rng = createMaterialRng(
    hashMaterialFamily(family) + Math.round(w) * 31 + Math.round(h) * 17
  );

  ctx.save?.();
  if (typeof ctx.beginPath === 'function' && typeof ctx.rect === 'function') {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip?.();
  }

  // Base subtle paper/mineral grain calibrated per family
  applyPaperGrain(ctx, x, y, w, h, Math.min(0.85, desc.grainAlpha * 9.5));

  switch (desc.patternKind) {
    case 'alabaster': {
      // Pure fine alabaster: delicate diagonal sheen near top-left
      ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.fillRect(x, y, w, Math.min(4, h * 0.25));
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let i = 0; i < Math.min(18, Math.floor(w / 14)); i++) {
        ctx.fillRect(x + rng() * w, y + rng() * h, 1.5, 1.5);
      }
      break;
    }
    case 'ceramic': {
      // Warm matte terracotta/ceramic pores & kiln speckle
      const dots = Math.min(48, Math.max(6, Math.floor((w * h) / 420)));
      for (let i = 0; i < dots; i++) {
        const px = x + rng() * w;
        const py = y + rng() * h;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 244, 224, 0.09)' : 'rgba(38, 42, 54, 0.065)';
        ctx.fillRect(px, py, i % 4 === 0 ? 2.5 : 1.5, 1.5);
      }
      break;
    }
    case 'brushed_metal': {
      // Ultra-fine horizontal directional brushed finish
      const step = Math.max(3, Math.floor(h / 18));
      for (let ly = y + 2; ly < y + h - 2; ly += step) {
        ctx.fillStyle =
          Math.floor(ly) % 2 === 0 ? 'rgba(255, 255, 255, 0.055)' : 'rgba(38, 42, 54, 0.045)';
        ctx.fillRect(x + 1, ly, Math.max(2, w - 2), 1);
      }
      break;
    }
    case 'mineral_hatch': {
      // Fine diagonal architectural cross-hatch
      if (typeof ctx.moveTo === 'function' && typeof ctx.stroke === 'function') {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let sx = -h; sx < w + h; sx += 18) {
          ctx.moveTo(x + sx, y + h);
          ctx.lineTo(x + sx + h * 0.7, y);
        }
        ctx.stroke();
      }
      break;
    }
    case 'obsidian_speck': {
      // Dense volcanic mineral specks with faint crystalline highlights
      const specks = Math.min(60, Math.max(8, Math.floor((w * h) / 340)));
      for (let i = 0; i < specks; i++) {
        const px = x + rng() * w;
        const py = y + rng() * h;
        const bright = rng() > 0.76;
        ctx.fillStyle = bright ? 'rgba(246, 243, 236, 0.14)' : 'rgba(38, 42, 54, 0.09)';
        ctx.fillRect(px, py, bright ? 1.5 : 2, bright ? 1.5 : 2);
      }
      break;
    }
    case 'circuit_grid': {
      // Subtle engraved orthogonal laboratory scoring lines
      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      for (let gx = x + 22; gx < x + w - 8; gx += 28) {
        ctx.fillRect(gx, y + 3, 1, Math.max(1, h - 6));
      }
      for (let gy = y + 14; gy < y + h - 4; gy += 22) {
        ctx.fillRect(x + 3, gy, Math.max(1, w - 6), 1);
      }
      break;
    }
    case 'industrial_rib': {
      // Recessed subtle vertical architectural ribs
      for (let rx = x + 16; rx < x + w - 6; rx += 22) {
        ctx.fillStyle = 'rgba(38, 42, 54, 0.05)';
        ctx.fillRect(rx, y + 2, 1.5, Math.max(1, h - 4));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
        ctx.fillRect(rx + 1.5, y + 2, 1, Math.max(1, h - 4));
      }
      break;
    }
  }

  ctx.restore?.();
}
