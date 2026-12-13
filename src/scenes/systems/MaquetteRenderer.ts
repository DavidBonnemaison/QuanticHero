import type Phaser from 'phaser';

export const SHADOW_TINT = 0x262a36;
export const SHADOW_COLOR_STR = 'rgba(38, 42, 54, 0.18)';

export function shadowColorRgba(alpha: number): string {
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(38, 42, 54, ${clamped})`;
}

export const DANGER_FACE = 0xc94b32;
export const DANGER_SHADOW = 0x9e3520;
export const DANGER_EDGE = 0xe26a50;

export const WALL_KICK_FACE = 0x52c4d6;
export const WALL_KICK_SHADOW = 0x379cb0;
export const WALL_KICK_EDGE = 0x8ae0ec;

export const BUMPER_FACE = 0xd9a13b;
export const BUMPER_SHADOW = 0xb07d20;
export const BUMPER_EDGE = 0xecc26b;

export const MAQUETTE_FRAME_HEX = 0xece7dc;
export const ALABASTER_HEX = 0xf3efe6;
export const IVORY_CARD_HEX = 0xf6f3ec;
export const SLATE_DARK_HEX = 0x2f3a4d;
export const INK_PRIMARY_HEX = 0x1f2733;
export const ENGRAVED_STONE_HEX = 0x8c877b;
export const PLUM_BETA_HEX = 0x7e4e88;
export const SAGE_PLATE_HEX = 0x2e8b6e;
export const INDIGO_LAB_HEX = 0x5d5499;

export const PHASE_TRANSITION_DURATION_MS = 110;

export function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - (1 - clamped) ** 3;
}

export function hexToNumber(hex: string | number): number {
  if (typeof hex === 'number') {
    return Number.isFinite(hex) ? Math.max(0, Math.min(0xffffff, Math.round(hex))) : 0x2f3a4d;
  }
  const normalized = hex.trim().replace(/^#/, '');
  if (normalized.length === 3) {
    const expanded = normalized
      .split('')
      .map((c) => c + c)
      .join('');
    const parsed = Number.parseInt(expanded, 16);
    return Number.isNaN(parsed) ? 0x2f3a4d : parsed;
  }
  const parsed = Number.parseInt(normalized.slice(0, 6), 16);
  return Number.isNaN(parsed) ? 0x2f3a4d : parsed;
}

export function numberToHex(color: number): string {
  const clamped = Math.max(0, Math.min(0xffffff, Math.round(color)));
  return `#${clamped.toString(16).padStart(6, '0')}`;
}

export function numberToRgb(color: number): { r: number; g: number; b: number } {
  const clamped = Math.max(0, Math.min(0xffffff, Math.round(color)));
  return {
    r: (clamped >> 16) & 0xff,
    g: (clamped >> 8) & 0xff,
    b: clamped & 0xff
  };
}

export function rgbToNumber(r: number, g: number, b: number): number {
  const rc = Math.max(0, Math.min(255, Math.round(r)));
  const gc = Math.max(0, Math.min(255, Math.round(g)));
  const bc = Math.max(0, Math.min(255, Math.round(b)));
  return (rc << 16) | (gc << 8) | bc;
}

export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = Math.max(0, Math.min(255, r)) / 255;
  const gn = Math.max(0, Math.min(255, g)) / 255;
  const bn = Math.max(0, Math.min(255, b)) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) {
      h = (gn - bn) / d + (gn < bn ? 6 : 0);
    } else if (max === gn) {
      h = (bn - rn) / d + 2;
    } else {
      h = (rn - gn) / d + 4;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(1, s / 100));
  const ln = Math.max(0, Math.min(1, l / 100));

  if (sn === 0) {
    const gray = Math.round(ln * 255);
    return { r: gray, g: gray, b: gray };
  }

  const hue2rgb = (p: number, q: number, t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;

  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255)
  };
}

export function hexToHsl(hex: string | number): { h: number; s: number; l: number } {
  const { r, g, b } = numberToRgb(hexToNumber(hex));
  return rgbToHsl(r, g, b);
}

export function hslToNumber(h: number, s: number, l: number): number {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToNumber(r, g, b);
}

export function hslToHex(h: number, s: number, l: number): string {
  return numberToHex(hslToNumber(h, s, l));
}

export interface BevelColors {
  topLeftChamfer: number;
  faceTop: number;
  face: number;
  faceBottom: number;
  rightExtrude: number;
  bottomExtrude: number;
}

function clampLightness(l: number): number {
  return Math.max(8, Math.min(96, l));
}

/**
 * Deterministically derives 315° sculptural lighting planes from a base front color:
 * - topLeftChamfer: L + 12%
 * - faceTop: L + 4%
 * - faceBottom: L - 3%
 * - rightExtrude: L - 14%
 * - bottomExtrude: L - 22%
 * All lightness values bounded inside [8%, 96%].
 */
export function deriveBevelColors(frontHex: string | number): BevelColors {
  const baseNum = hexToNumber(frontHex);
  const { h, s, l } = hexToHsl(baseNum);
  const faceL = clampLightness(l);

  return {
    topLeftChamfer: hslToNumber(h, s, clampLightness(l + 12)),
    faceTop: hslToNumber(h, s, clampLightness(l + 4)),
    face: l >= 8 && l <= 96 ? baseNum : hslToNumber(h, s, faceL),
    faceBottom: hslToNumber(h, s, clampLightness(l - 3)),
    rightExtrude: hslToNumber(h, s, clampLightness(l - 14)),
    bottomExtrude: hslToNumber(h, s, clampLightness(l - 22))
  };
}

interface CanvasLikeTexture {
  getContext?: () => CanvasRenderingContext2D | null;
  canvas?: HTMLCanvasElement;
  refresh?: () => void;
}

/**
 * Pre-renders the Z0 recessed architectural plate with asymmetric internal AO
 * (28 px top/left 0.14->0, 12 px bottom/right 0.05->0, 1 px bottom/right highlight).
 * Safely returns null in headless unit-test mocks without canvas textures.
 */
export function createArenaBackdropTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  z0Hex: string
): string | null {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));

  if (!scene?.textures || typeof scene.textures.createCanvas !== 'function') {
    return null;
  }

  try {
    if (scene.textures.exists?.(key)) {
      return key;
    }

    const canvasTex = scene.textures.createCanvas(key, w, h) as unknown as CanvasLikeTexture | null;
    if (!canvasTex) return null;

    const ctx =
      typeof canvasTex.getContext === 'function'
        ? canvasTex.getContext()
        : (canvasTex.canvas?.getContext?.('2d') ?? null);
    if (!ctx) return null;

    ctx.fillStyle = z0Hex;
    ctx.fillRect(0, 0, w, h);

    // Top AO vignette (28 px, 0.14 -> 0)
    const topDepth = Math.min(28, h);
    const topGrad = ctx.createLinearGradient(0, 0, 0, topDepth);
    topGrad.addColorStop(0, shadowColorRgba(0.14));
    topGrad.addColorStop(1, shadowColorRgba(0));
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, topDepth);

    // Left AO vignette (28 px, 0.14 -> 0)
    const leftDepth = Math.min(28, w);
    const leftGrad = ctx.createLinearGradient(0, 0, leftDepth, 0);
    leftGrad.addColorStop(0, shadowColorRgba(0.14));
    leftGrad.addColorStop(1, shadowColorRgba(0));
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, leftDepth, h);

    // Bottom AO vignette (12 px, 0.05 -> 0)
    const bottomDepth = Math.min(12, h);
    const bottomGrad = ctx.createLinearGradient(0, h, 0, h - bottomDepth);
    bottomGrad.addColorStop(0, shadowColorRgba(0.05));
    bottomGrad.addColorStop(1, shadowColorRgba(0));
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(0, h - bottomDepth, w, bottomDepth);

    // Right AO vignette (12 px, 0.05 -> 0)
    const rightDepth = Math.min(12, w);
    const rightGrad = ctx.createLinearGradient(w, 0, w - rightDepth, 0);
    rightGrad.addColorStop(0, shadowColorRgba(0.05));
    rightGrad.addColorStop(1, shadowColorRgba(0));
    ctx.fillStyle = rightGrad;
    ctx.fillRect(w - rightDepth, 0, rightDepth, h);

    // 1 px bottom/right inner highlight catching 315° light
    ctx.fillStyle = 'rgba(255, 255, 255, 0.70)';
    ctx.fillRect(0, h - 1, w, 1);
    ctx.fillRect(w - 1, 0, 1, h);

    canvasTex.refresh?.();
    return key;
  } catch {
    return null;
  }
}

/**
 * Draws the outer architectural maquette viewport frame (#ECE7DC, 12 px inset bevel, depth 90).
 */
export function drawViewportFrame(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  frameThickness = 12
): void {
  const t = Math.max(4, Math.min(frameThickness, Math.min(width, height) * 0.25));
  const innerW = Math.max(0, width - t * 2);
  const innerH = Math.max(0, height - t * 2);

  graphics.setDepth?.(90);
  graphics.setScrollFactor?.(0);

  // Outer maquette frame bars
  graphics.fillStyle(MAQUETTE_FRAME_HEX, 1);
  graphics.fillRect(0, 0, width, t);
  graphics.fillRect(0, height - t, width, t);
  graphics.fillRect(0, t, t, innerH);
  graphics.fillRect(width - t, t, t, innerH);

  // Subtle 315° inset bevel along the recessed opening
  graphics.fillStyle(SHADOW_TINT, 0.16);
  graphics.fillRect(t, t, innerW, Math.min(2, innerH));
  graphics.fillRect(t, t, Math.min(2, innerW), innerH);

  graphics.fillStyle(0xffffff, 0.72);
  graphics.fillRect(t, height - t - 1.5, innerW, 1.5);
  graphics.fillRect(width - t - 1.5, t, 1.5, innerH);

  // Crisp miter corner seams & rim hairline
  graphics.lineStyle(1, 0xd4cec2, 0.85);
  graphics.lineBetween(0, 0, t, t);
  graphics.lineBetween(width, 0, width - t, t);
  graphics.lineBetween(0, height, t, height - t);
  graphics.lineBetween(width, height, width - t, height - t);
  graphics.strokeRect?.(t, t, innerW, innerH);
}

export interface ExtrudedBlockOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  frontHex: string | number;
  extrude?: number;
  phase?: 'cyan' | 'magenta';
  isWallKick?: boolean;
  chamferSize?: number;
  depthPx?: number;
  castShadow?: boolean;
}

/**
 * Draws a smooth matte Z3 architectural solid with 315° stepped face gradient,
 * 2.5 px top-left chamfer, 9 px right/bottom extrusion, soft offset shadow,
 * and optional Phase-A / Phase-B / Wall-Kick inlays.
 */
export function drawExtrudedBlock(
  graphics: Phaser.GameObjects.Graphics,
  opts: ExtrudedBlockOptions
): void {
  const e = Math.max(0, Math.min(1, opts.extrude ?? 1));
  const w = Math.max(1, opts.width);
  const h = Math.max(1, opts.height);
  const bx = opts.x - 3 * e;
  const by = opts.y - 4 * e;
  const ext = (opts.depthPx ?? 9) * e;
  const bevel = deriveBevelColors(opts.frontHex);

  // 1. Soft offset drop shadow (+6/+8 px scaled by extrude)
  if (opts.castShadow !== false && e > 0.01) {
    const sx = bx + 6 * e;
    const sy = by + 8 * e;
    graphics.fillStyle(SHADOW_TINT, 0.07 * e);
    graphics.fillRect(sx - 2, sy - 2, w + ext + 4, h + ext + 4);
    graphics.fillStyle(SHADOW_TINT, 0.11 * e);
    graphics.fillRect(sx, sy, w + ext, h + ext);
  }

  // 2. Right & Bottom 2.5D mitered extrusion slabs
  if (ext > 0.25) {
    graphics.fillStyle(bevel.rightExtrude, 1);
    graphics.fillTriangle(bx + w, by, bx + w + ext, by + ext, bx + w + ext, by + h + ext);
    graphics.fillTriangle(bx + w, by, bx + w + ext, by + h + ext, bx + w, by + h);

    graphics.fillStyle(bevel.bottomExtrude, 1);
    graphics.fillTriangle(bx, by + h, bx + w, by + h, bx + w + ext, by + h + ext);
    graphics.fillTriangle(bx, by + h, bx + w + ext, by + h + ext, bx + ext, by + h + ext);
  }

  // 3. Smooth matte front face with subtle top-left -> bottom-right stepped bands (+4% / -3%)
  graphics.fillStyle(bevel.face, 1);
  graphics.fillRect(bx, by, w, h);

  graphics.fillStyle(bevel.faceTop, 0.72);
  graphics.fillTriangle(bx, by, bx + w, by, bx, by + h);
  graphics.fillRect(bx, by, w * 0.55, Math.min(5, h * 0.35));

  graphics.fillStyle(bevel.faceBottom, 0.72);
  graphics.fillTriangle(bx + w, by + h, bx + w, by, bx, by + h);

  // 4. 2.5 px top-left chamfer
  const chamfer = Math.min(opts.chamferSize ?? 2.5, w * 0.35, h * 0.35);
  graphics.fillStyle(bevel.topLeftChamfer, 0.94);
  graphics.fillRect(bx, by, w, chamfer);
  graphics.fillRect(bx, by, chamfer, h);

  graphics.lineStyle(1, 0xffffff, 0.22);
  graphics.lineBetween(bx, by, bx + w, by);
  graphics.lineBetween(bx, by, bx, by + h);

  // 5. Phase-A / Phase-B / Wall-Kick functional inlays
  if (opts.isWallKick) {
    // Subtle matte cyan diffuse bounce (max 4 px, zero BlendModes.ADD)
    graphics.fillStyle(WALL_KICK_FACE, 0.08);
    graphics.fillRect(bx - 4, by - 4, w + 8, h + 8);
    graphics.fillStyle(WALL_KICK_FACE, 0.18);
    graphics.fillRect(bx - 2, by - 2, w + 4, h + 4);

    // Flush inlaid cyan plaque
    const insetX = Math.min(2, w * 0.15);
    const insetY = Math.min(3, h * 0.15);
    const pw = Math.max(2, w - insetX * 2);
    const ph = Math.max(2, h - insetY * 2);
    graphics.fillStyle(WALL_KICK_FACE, 1);
    graphics.fillRect(bx + insetX, by + insetY, pw, ph);

    graphics.fillStyle(WALL_KICK_EDGE, 0.95);
    graphics.fillRect(bx + insetX, by + insetY, pw, Math.min(1.5, ph));
    graphics.fillRect(bx + insetX, by + insetY, Math.min(1.5, pw), ph);

    graphics.lineStyle(1, WALL_KICK_SHADOW, 0.85);
    graphics.lineBetween(bx + insetX + pw, by + insetY, bx + insetX + pw, by + insetY + ph);
    graphics.lineBetween(bx + insetX, by + insetY + ph, bx + insetX + pw, by + insetY + ph);
  } else if (opts.phase === 'cyan') {
    const barW = Math.max(2, w - 4);
    const barH = Math.min(2.5, Math.max(1.5, h * 0.2));
    graphics.fillStyle(WALL_KICK_FACE, 1);
    graphics.fillRect(bx + 2, by + 2, barW, barH);
    graphics.fillStyle(WALL_KICK_EDGE, 0.85);
    graphics.fillRect(bx + 2, by + 2, barW, 1);
  } else if (opts.phase === 'magenta') {
    // Phase-B double-notch top inlay in slate-cyan #379CB0
    const innerW = Math.max(6, w - 6);
    const barH = Math.min(2.5, Math.max(1.5, h * 0.2));
    const notchW = Math.min(4, innerW * 0.16);
    const segW = Math.max(2, (innerW - notchW * 2) / 3);
    graphics.fillStyle(WALL_KICK_SHADOW, 1);
    graphics.fillRect(bx + 3, by + 2, segW, barH);
    graphics.fillRect(bx + 3 + segW + notchW, by + 2, segW, barH);
    graphics.fillRect(bx + 3 + (segW + notchW) * 2, by + 2, segW, barH);
  }
}

/**
 * Draws a recessed Z2 cavity (inactive Phase-B, decayed or retracted ephemeral block).
 */
export function drawRecessedCavity(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  cavityHex: string | number
): void {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const fillNum = hexToNumber(cavityHex);

  graphics.fillStyle(fillNum, 0.94);
  graphics.fillRect(x, y, w, h);

  // Top-left inset shadow (+2/+3 px, alpha 0.16)
  graphics.fillStyle(SHADOW_TINT, 0.16);
  graphics.fillRect(x, y, w, Math.min(3, h));
  graphics.fillRect(x, y, Math.min(2.5, w), h);

  graphics.fillStyle(SHADOW_TINT, 0.07);
  if (h > 3) {
    graphics.fillRect(x + 2, y + 3, Math.max(0, w - 2), Math.min(2, h - 3));
  }
  if (w > 2.5) {
    graphics.fillRect(x + 2.5, y + 3, Math.min(2, w - 2.5), Math.max(0, h - 3));
  }

  // Bottom-right 1 px bright rim catching 315° light
  graphics.lineStyle(1, 0xffffff, 0.72);
  graphics.lineBetween(x, y + h, x + w, y + h);
  graphics.lineBetween(x + w, y, x + w, y + h);

  graphics.lineStyle(1, SHADOW_TINT, 0.2);
  graphics.lineBetween(x, y, x + w, y);
  graphics.lineBetween(x, y, x, y + h);
}

export type SpikeOrientation = 'up' | 'down' | 'left' | 'right';

/**
 * Draws 2-facet terracotta pyramid spikes (#E26A50 lit facet, #9E3520 shaded facet)
 * with zero terracotta base bar so mounting platforms remain strictly neutral.
 */
export function drawTwoFacetSpikes(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  orientation: SpikeOrientation = 'up',
  explicitCount?: number
): void {
  const w = Math.max(2, width);
  const h = Math.max(2, height);
  const isVerticalAxis = orientation === 'up' || orientation === 'down';
  const span = isVerticalAxis ? w : h;
  const autoCount =
    span <= 40 ? Math.max(1, Math.round(span / 16)) : Math.max(2, Math.floor(span / 16));
  const count = Math.max(1, explicitCount ?? autoCount);
  const step = span / count;

  // Neutral soft contact shadow along attachment edge (zero terracotta base)
  graphics.fillStyle(SHADOW_TINT, 0.16);
  if (orientation === 'up') {
    graphics.fillRect(x + 1, y + h - 2, Math.max(1, w - 2), 2);
  } else if (orientation === 'down') {
    graphics.fillRect(x + 1, y, Math.max(1, w - 2), 2);
  } else if (orientation === 'right') {
    graphics.fillRect(x, y + 1, 2, Math.max(1, h - 2));
  } else {
    graphics.fillRect(x + w - 2, y + 1, 2, Math.max(1, h - 2));
  }

  for (let i = 0; i < count; i++) {
    if (orientation === 'up') {
      const tx = x + i * step;
      const tMid = tx + step / 2;
      const tx1 = tx + step;
      const yBase = y + h;
      const yTip = y + 1;

      graphics.fillStyle(DANGER_EDGE, 1);
      graphics.fillTriangle(tx, yBase, tMid, yTip, tMid, yBase);
      graphics.fillStyle(DANGER_SHADOW, 1);
      graphics.fillTriangle(tMid, yTip, tx1, yBase, tMid, yBase);
      graphics.lineStyle(1, DANGER_FACE, 0.85);
      graphics.lineBetween(tMid, yTip, tMid, yBase);
    } else if (orientation === 'down') {
      const tx = x + i * step;
      const tMid = tx + step / 2;
      const tx1 = tx + step;
      const yBase = y;
      const yTip = y + h - 1;

      graphics.fillStyle(DANGER_EDGE, 1);
      graphics.fillTriangle(tx, yBase, tMid, yTip, tMid, yBase);
      graphics.fillStyle(DANGER_SHADOW, 1);
      graphics.fillTriangle(tMid, yTip, tx1, yBase, tMid, yBase);
      graphics.lineStyle(1, DANGER_FACE, 0.85);
      graphics.lineBetween(tMid, yBase, tMid, yTip);
    } else if (orientation === 'right') {
      const ty = y + i * step;
      const tMid = ty + step / 2;
      const ty1 = ty + step;
      const xBase = x;
      const xTip = x + w - 1;

      // Top facet catches 315° light (#E26A50), bottom facet is shaded (#9E3520)
      graphics.fillStyle(DANGER_EDGE, 1);
      graphics.fillTriangle(xBase, ty, xTip, tMid, xBase, tMid);
      graphics.fillStyle(DANGER_SHADOW, 1);
      graphics.fillTriangle(xTip, tMid, xBase, ty1, xBase, tMid);
      graphics.lineStyle(1, DANGER_FACE, 0.85);
      graphics.lineBetween(xBase, tMid, xTip, tMid);
    } else {
      const ty = y + i * step;
      const tMid = ty + step / 2;
      const ty1 = ty + step;
      const xBase = x + w;
      const xTip = x + 1;

      graphics.fillStyle(DANGER_EDGE, 1);
      graphics.fillTriangle(xBase, ty, xTip, tMid, xBase, tMid);
      graphics.fillStyle(DANGER_SHADOW, 1);
      graphics.fillTriangle(xTip, tMid, xBase, ty1, xBase, tMid);
      graphics.lineStyle(1, DANGER_FACE, 0.85);
      graphics.lineBetween(xBase, tMid, xTip, tMid);
    }
  }
}

/**
 * Draws a breakable cracked block as 3-4 smooth beveled geometric tiles separated
 * by crisp 1.5 px seams with an ochre #D9A13B perimeter rim (zero organic cracks).
 */
export function drawCrackedTileBlock(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  width: number,
  height: number,
  frontHex: string | number = '#D9D4C8',
  extrude = 1
): void {
  const e = Math.max(0, Math.min(1, extrude));
  const w = Math.max(12, width);
  const h = Math.max(8, height);
  const tileCount = w >= 96 ? 4 : 3;
  const seamPx = 1.5;
  const tileWidth = (w - seamPx * (tileCount - 1)) / tileCount;

  // Draw crisp recessed seam backing underneath tiles
  graphics.fillStyle(SHADOW_TINT, 0.55);
  graphics.fillRect(x - 3 * e, y - 4 * e, w, h);

  for (let i = 0; i < tileCount; i++) {
    const tx = x + i * (tileWidth + seamPx);
    drawExtrudedBlock(graphics, {
      x: tx,
      y,
      width: tileWidth,
      height: h,
      frontHex,
      extrude: e,
      chamferSize: 2,
      depthPx: 7,
      castShadow: i === 0 || i === tileCount - 1
    });
  }

  // Ochre #D9A13B geometric rim cueing breakable status
  const rx = x - 3 * e;
  const ry = y - 4 * e;
  graphics.lineStyle(1.5, BUMPER_FACE, 0.95);
  graphics.strokeRect?.(rx, ry, w, h);
  graphics.lineBetween(rx, ry, rx + w, ry);
}
