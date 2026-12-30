import type Phaser from 'phaser';
import type { ChemicalFamily } from '../../data/spectroscopy';
import type { MatterState } from '../../types';
import {
  applyChemicalFamilyTexture,
  applyPaperGrain,
  applyPeriodMaterialOverlay
} from './MaterialTextures';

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
export const LIGHTNESS_FLOOR_PCT = 16;

export const BLOCK_SHADOW_PAD = {
  left: 16,
  top: 16,
  right: 36,
  bottom: 38
} as const;

const MAX_CACHED_TEXTURES_PER_MANAGER = 512;
const cachedKeysByManager = new WeakMap<Phaser.Textures.TextureManager, string[]>();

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
  return Math.max(LIGHTNESS_FLOOR_PCT, Math.min(96, l));
}

/**
 * Deterministically derives 315° sculptural lighting planes from a base front color:
 * - topLeftChamfer: L + 12%
 * - faceTop: L + 4%
 * - faceBottom: L - 3%
 * - rightExtrude: L - 14% (preserves crisp 315° separation above bottomExtrude)
 * - bottomExtrude: L - 22%
 * Strict luminance floor L >= 16% on all derived planes (Section 3.5.1, zero pure black).
 */
export function deriveBevelColors(frontHex: string | number): BevelColors {
  const baseNum = hexToNumber(frontHex);
  const { h, s, l } = hexToHsl(baseNum);
  const faceL = clampLightness(l);
  const bottomL = clampLightness(l - 22);
  const rawRightL = clampLightness(l - 14);
  const rightL = clampLightness(Math.max(rawRightL, Math.min(faceL - 2, bottomL + 3)));

  return {
    topLeftChamfer: hslToNumber(h, s, clampLightness(l + 14)),
    faceTop: hslToNumber(h, s, clampLightness(l + 5)),
    face: l >= LIGHTNESS_FLOOR_PCT && l <= 96 ? baseNum : hslToNumber(h, s, faceL),
    faceBottom: hslToNumber(h, s, clampLightness(l - 4)),
    rightExtrude: hslToNumber(h, s, rightL),
    bottomExtrude: hslToNumber(h, s, bottomL)
  };
}

interface CanvasLikeTexture {
  getContext?: () => CanvasRenderingContext2D | null;
  canvas?: HTMLCanvasElement;
  refresh?: () => void;
}

function recordCachedTextureKey(textures: Phaser.Textures.TextureManager, key: string): void {
  let keys = cachedKeysByManager.get(textures);
  if (!keys) {
    keys = [];
    cachedKeysByManager.set(textures, keys);
  }
  const existingIdx = keys.indexOf(key);
  if (existingIdx >= 0) {
    keys.splice(existingIdx, 1);
  }
  keys.push(key);
  while (keys.length > MAX_CACHED_TEXTURES_PER_MANAGER) {
    const oldest = keys.shift();
    if (!oldest || oldest === key) continue;
    if (typeof textures.remove === 'function') {
      try {
        textures.remove(oldest);
      } catch {
        // safe
      }
    }
  }
}

export function resolveSafeCanvasDpr(logicalWidth: number, logicalHeight: number): number {
  const rawDpr =
    typeof window !== 'undefined' ? Math.min(2, Math.max(1, window.devicePixelRatio || 1)) : 1;
  if (logicalWidth * rawDpr > 2048 || logicalHeight * rawDpr > 2048) {
    return 1;
  }
  return rawDpr;
}

function getOrCreateCanvasContext(
  scene: Phaser.Scene,
  key: string,
  logicalWidth: number,
  logicalHeight: number,
  allowOverwrite = false,
  forceDpr?: number
): {
  canvasTex: CanvasLikeTexture;
  ctx: CanvasRenderingContext2D;
  alreadyCached: boolean;
  dpr: number;
} | null {
  if (!scene?.textures || typeof scene.textures.createCanvas !== 'function') {
    return null;
  }

  try {
    if (scene.textures.exists?.(key)) {
      if (!allowOverwrite) {
        recordCachedTextureKey(scene.textures, key);
        const existingTex = scene.textures.get?.(key) as unknown as CanvasLikeTexture | undefined;
        const existingCtx =
          existingTex?.getContext?.() ?? existingTex?.canvas?.getContext?.('2d') ?? null;
        if (existingTex && existingCtx) {
          return {
            canvasTex: existingTex,
            ctx: existingCtx,
            alreadyCached: true,
            dpr: forceDpr ?? resolveSafeCanvasDpr(logicalWidth, logicalHeight)
          };
        }
      } else if (typeof scene.textures.remove === 'function') {
        scene.textures.remove(key);
      }
    }

    const dpr = forceDpr ?? resolveSafeCanvasDpr(logicalWidth, logicalHeight);
    const physW = Math.max(1, Math.ceil(logicalWidth * dpr));
    const physH = Math.max(1, Math.ceil(logicalHeight * dpr));
    const canvasTex = scene.textures.createCanvas(
      key,
      physW,
      physH
    ) as unknown as CanvasLikeTexture | null;
    if (!canvasTex) return null;

    const ctx =
      typeof canvasTex.getContext === 'function'
        ? canvasTex.getContext()
        : (canvasTex.canvas?.getContext?.('2d') ?? null);
    if (!ctx) return null;

    ctx.setTransform?.(1, 0, 0, 1, 0, 0);
    ctx.clearRect?.(0, 0, physW, physH);
    if (dpr !== 1) {
      ctx.scale?.(dpr, dpr);
    }
    recordCachedTextureKey(scene.textures, key);
    return { canvasTex, ctx, alreadyCached: false, dpr };
  } catch {
    return null;
  }
}

export function drawViewportAoToContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frameThickness = 12,
  topOffset = 0,
  drawBorderOnly = true,
  overscanPx = 0,
  bottomFrameThickness = frameThickness
): void {
  const safeTop = Math.max(0, Math.min(height - 16, topOffset));
  const arenaH = Math.max(16, height - safeTop);
  const t = Math.max(4, Math.min(frameThickness, Math.min(width, arenaH) * 0.25));
  const bt = Math.max(0, Math.min(bottomFrameThickness, arenaH * 0.3));
  const ix = drawBorderOnly ? overscanPx + t : 0;
  const iy = drawBorderOnly ? overscanPx + safeTop + t : 0;
  const iw = drawBorderOnly ? Math.max(1, width - t * 2) : width;
  const ih = drawBorderOnly ? Math.max(1, arenaH - t - bt) : height;
  const pad = Math.max(0, overscanPx);

  // Top internal AO vignette — stage 1 broad studio falloff (56 px, 0.17 -> 0) + stage 2 tight ledge (14 px, 0.22 -> 0)
  const topDepth = Math.min(56, ih);
  const topGrad = ctx.createLinearGradient(ix, iy, ix, iy + topDepth);
  topGrad.addColorStop(0, shadowColorRgba(0.17));
  topGrad.addColorStop(1, shadowColorRgba(0));
  ctx.fillStyle = topGrad;
  ctx.fillRect(ix - pad, iy, iw + pad * 2, topDepth);

  const topInner = Math.min(14, ih);
  const topInnerGrad = ctx.createLinearGradient(ix, iy, ix, iy + topInner);
  topInnerGrad.addColorStop(0, shadowColorRgba(0.22));
  topInnerGrad.addColorStop(1, shadowColorRgba(0));
  ctx.fillStyle = topInnerGrad;
  ctx.fillRect(ix - pad, iy, iw + pad * 2, topInner);

  if (pad > 0) {
    ctx.fillStyle = shadowColorRgba(0.24);
    ctx.fillRect(ix - pad, iy - pad, iw + pad * 2, pad);
  }

  // Left internal AO vignette — stage 1 broad studio falloff (56 px, 0.17 -> 0) + stage 2 tight ledge (14 px, 0.22 -> 0)
  const leftDepth = Math.min(56, iw);
  const leftGrad = ctx.createLinearGradient(ix, iy, ix + leftDepth, iy);
  leftGrad.addColorStop(0, shadowColorRgba(0.17));
  leftGrad.addColorStop(1, shadowColorRgba(0));
  ctx.fillStyle = leftGrad;
  ctx.fillRect(ix, iy - pad, leftDepth, ih + pad * 2);

  const leftInner = Math.min(14, iw);
  const leftInnerGrad = ctx.createLinearGradient(ix, iy, ix + leftInner, iy);
  leftInnerGrad.addColorStop(0, shadowColorRgba(0.22));
  leftInnerGrad.addColorStop(1, shadowColorRgba(0));
  ctx.fillStyle = leftInnerGrad;
  ctx.fillRect(ix, iy - pad, leftInner, ih + pad * 2);

  if (pad > 0) {
    ctx.fillStyle = shadowColorRgba(0.24);
    ctx.fillRect(ix - pad, iy - pad, pad, ih + pad * 2);
  }

  // Bottom AO vignette (20 px + overscan, 0.07 -> 0)
  const bottomDepth = Math.min(20, ih);
  const bottomGrad = ctx.createLinearGradient(ix, iy + ih, ix, iy + ih - bottomDepth);
  bottomGrad.addColorStop(0, shadowColorRgba(0.07));
  bottomGrad.addColorStop(1, shadowColorRgba(0));
  ctx.fillStyle = bottomGrad;
  ctx.fillRect(ix - pad, iy + ih - bottomDepth, iw + pad * 2, bottomDepth);
  if (pad > 0) {
    ctx.fillStyle = shadowColorRgba(0.07);
    ctx.fillRect(ix - pad, iy + ih, iw + pad * 2, pad);
  }

  // Right AO vignette (20 px + overscan, 0.07 -> 0)
  const rightDepth = Math.min(20, iw);
  const rightGrad = ctx.createLinearGradient(ix + iw, iy, ix + iw - rightDepth, iy);
  rightGrad.addColorStop(0, shadowColorRgba(0.07));
  rightGrad.addColorStop(1, shadowColorRgba(0));
  ctx.fillStyle = rightGrad;
  ctx.fillRect(ix + iw - rightDepth, iy - pad, rightDepth, ih + pad * 2);
  if (pad > 0) {
    ctx.fillStyle = shadowColorRgba(0.07);
    ctx.fillRect(ix + iw, iy - pad, pad, ih + pad * 2);
  }

  // 2 px bottom/right luminous inner catch-light catching 315° light
  ctx.fillStyle = 'rgba(255, 255, 255, 0.90)';
  ctx.fillRect(ix - pad, iy + ih - 2, iw + pad * 2, 2);
  ctx.fillRect(ix + iw - 2, iy - pad, 2, ih + pad * 2);
}

/**
 * Pre-renders the Z0 recessed architectural plate with asymmetric internal AO
 * (top/left 0.14->0, bottom/right 0.05->0, 1 px bottom/right highlight).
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

    drawViewportAoToContext(ctx, w, h, 0, 0, false, 0);

    canvasTex.refresh?.();
    return key;
  } catch {
    return null;
  }
}

/**
 * Pre-renders permanent viewport-locked internal AO (scrollFactor 0) under Top HUD
 * with transparent interior and optional overscan padding for diorama shift (Section 3.4 & 8.6).
 */
export function createViewportAoTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  frameThickness = 12,
  topOffset = 0,
  overscanPx = 0,
  bottomFrameThickness = frameThickness
): string | null {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const pad = Math.max(0, Math.round(overscanPx));
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  if (!scene?.textures || typeof scene.textures.createCanvas !== 'function') {
    return null;
  }

  try {
    if (scene.textures.exists?.(key)) {
      return key;
    }
    const canvasTex = scene.textures.createCanvas(
      key,
      cw,
      ch
    ) as unknown as CanvasLikeTexture | null;
    if (!canvasTex) return null;
    const ctx =
      typeof canvasTex.getContext === 'function'
        ? canvasTex.getContext()
        : (canvasTex.canvas?.getContext?.('2d') ?? null);
    if (!ctx) return null;

    ctx.clearRect?.(0, 0, cw, ch);
    drawViewportAoToContext(ctx, w, h, frameThickness, topOffset, true, pad, bottomFrameThickness);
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
  frameThickness = 12,
  topOffset = 0,
  bottomFrameThickness?: number
): void {
  const safeTop = Math.max(0, Math.min(height - 16, topOffset));
  const arenaH = Math.max(16, height - safeTop);
  const t = Math.max(4, Math.min(frameThickness, Math.min(width, arenaH) * 0.25));
  const bt = Math.max(4, Math.min(bottomFrameThickness ?? t, arenaH * 0.25));
  const innerW = Math.max(0, width - t * 2);
  const innerH = Math.max(0, arenaH - t - bt);

  graphics.setDepth?.(90);
  graphics.setScrollFactor?.(0);

  // Outer maquette frame bars
  graphics.fillStyle(MAQUETTE_FRAME_HEX, 1);
  graphics.fillRect(0, safeTop, width, t);
  graphics.fillRect(0, safeTop + arenaH - bt, width, bt);
  graphics.fillRect(0, safeTop + t, t, innerH);
  graphics.fillRect(width - t, safeTop + t, t, innerH);

  // Recessed 5 px top & left 3D inner wall ledge inside shadowbox opening
  graphics.fillStyle(0xc6c0b4, 0.55);
  graphics.fillRect(t, safeTop + t, innerW, Math.min(4, innerH));
  graphics.fillRect(t, safeTop + t, Math.min(4, innerW), innerH);

  graphics.fillStyle(SHADOW_TINT, 0.28);
  graphics.fillRect(t, safeTop + t, innerW, Math.min(1.5, innerH));
  graphics.fillRect(t, safeTop + t, Math.min(1.5, innerW), innerH);

  // Crisp 2 px white catch-light bevel along bottom & right inner edges
  graphics.fillStyle(0xffffff, 0.88);
  graphics.fillRect(t, safeTop + arenaH - bt - 2, innerW, 2);
  graphics.fillRect(width - t - 2, safeTop + t, 2, innerH);

  // Crisp miter corner seams & rim hairline
  graphics.lineStyle(1, 0xd4cec2, 0.85);
  graphics.lineBetween(0, safeTop, t, safeTop + t);
  graphics.lineBetween(width, safeTop, width - t, safeTop + t);
  graphics.lineBetween(0, safeTop + arenaH, t, safeTop + arenaH - bt);
  graphics.lineBetween(width, safeTop + arenaH, width - t, safeTop + arenaH - bt);
  graphics.strokeRect?.(t, safeTop + t, innerW, innerH);
}

/**
 * Draws a subtle 315° sunlit studio wash across the Z0 backdrop using the element's
 * calibrated top/mid/bottom spectral tints (zero per-frame redraws).
 */
export function drawStudioBackdrop(
  graphics: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  topHex: string | number,
  midHex: string | number,
  botHex: string | number
): void {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const midNum = hexToNumber(midHex);
  graphics.fillStyle?.(midNum, 1);
  graphics.fillRect?.(0, 0, w, h);

  const bands = 14;
  const bandH = Math.ceil(h / bands) + 1;
  const topHsl = hexToHsl(topHex);
  const midHsl = hexToHsl(midHex);
  const botHsl = hexToHsl(botHex);
  const lerpHue = (h1: number, h2: number, t: number) => {
    const diff = ((h2 - h1 + 540) % 360) - 180;
    return (h1 + diff * t + 360) % 360;
  };
  for (let i = 0; i < bands; i++) {
    const t = i / Math.max(1, bands - 1);
    const segColor =
      t < 0.5
        ? hslToNumber(
            lerpHue(topHsl.h, midHsl.h, t * 2),
            topHsl.s + (midHsl.s - topHsl.s) * (t * 2),
            topHsl.l + (midHsl.l - topHsl.l) * (t * 2)
          )
        : hslToNumber(
            lerpHue(midHsl.h, botHsl.h, (t - 0.5) * 2),
            midHsl.s + (botHsl.s - midHsl.s) * ((t - 0.5) * 2),
            midHsl.l + (botHsl.l - midHsl.l) * ((t - 0.5) * 2)
          );
    graphics.fillStyle?.(segColor, 1);
    graphics.fillRect?.(0, Math.floor((i * h) / bands), w, bandH);
  }
}

/**
 * Pre-renders a smooth, band-free 315° sunlit studio wash onto a cached CanvasTexture
 * with subtle paper/plaster micro-grain dithering. Safely returns null in headless mocks.
 */
export function createStudioBackdropTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  topHex: string | number,
  midHex: string | number,
  botHex: string | number,
  atomicNumber?: number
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
    const created = getOrCreateCanvasContext(scene, key, w, h, false, 1);
    if (!created) return null;
    const { canvasTex, ctx } = created;
    const topStr = numberToHex(hexToNumber(topHex));
    const midStr = numberToHex(hexToNumber(midHex));
    const botStr = numberToHex(hexToNumber(botHex));

    if (typeof ctx.createLinearGradient === 'function') {
      const grad = ctx.createLinearGradient(0, 0, w * 0.28, h);
      grad.addColorStop(0, topStr);
      grad.addColorStop(0.5, midStr);
      grad.addColorStop(1, botStr);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = midStr;
    }
    ctx.fillRect(0, 0, w, h);

    // Subtle paper/plaster micro-grain eliminates 8-bit gradient banding and adds tactile depth
    applyPaperGrain(ctx, 0, 0, w, h, 0.34);
    if (typeof atomicNumber === 'number' && atomicNumber >= 1) {
      applyPeriodMaterialOverlay(ctx, 0, 0, w, h, atomicNumber);
    }

    canvasTex.refresh?.();
    return key;
  } catch {
    return null;
  }
}

export type WallKickSides = 'left' | 'right' | 'both';

export interface WallKickInlayRect {
  side: 'left' | 'right';
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Computes exact flush cyan wall-kick inlay strip rectangles on top of a dark
 * family carrier block (Section 3.5.2):
 * - Top/bottom dark caps preserved intact (6-8 px)
 * - Narrow pillars (width <= 28 px, two-sided) preserve >= 40% dark center core + two 4-6 px flanks
 */
export function computeWallKickInlayRects(
  width: number,
  height: number,
  sides: WallKickSides = 'both'
): WallKickInlayRect[] {
  const w = Math.max(4, width);
  const h = Math.max(4, height);
  const capH =
    h >= 20 ? Math.min(8, Math.max(6, Math.round(h * 0.08))) : Math.max(2, Math.floor(h * 0.2));
  const inlayY = Math.min(capH, Math.floor(h * 0.35));
  const inlayH = Math.max(2, h - inlayY * 2);

  if (sides === 'both') {
    // Fixed 5-6 px lateral cyan inlays (5 px on narrow pillars <= 24 px -> 54.5% dark spine on Li Z=3 w=22)
    const targetFlank = w <= 24 ? 5 : 6;
    const minCore = Math.ceil(w * 0.4);
    const maxFlankByCore = Math.max(2, Math.floor((w - minCore) / 2));
    const flankW = Math.min(targetFlank, maxFlankByCore);
    return [
      { side: 'left', x: 0, y: inlayY, width: flankW, height: inlayH },
      { side: 'right', x: w - flankW, y: inlayY, width: flankW, height: inlayH }
    ];
  }

  // Fixed 6 px matte cyan inlay on single bounceable lateral face
  const finalW = Math.min(6, Math.max(4, w - Math.ceil(w * 0.4)));
  const rects: WallKickInlayRect[] = [];
  if (sides === 'left') {
    rects.push({ side: 'left', x: 0, y: inlayY, width: finalW, height: inlayH });
  } else {
    rects.push({ side: 'right', x: w - finalW, y: inlayY, width: finalW, height: inlayH });
  }
  return rects;
}

export const ADJ_TOP = 1;
export const ADJ_RIGHT = 2;
export const ADJ_BOTTOM = 4;
export const ADJ_LEFT = 8;

export interface ExtrudedBlockOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  frontHex: string | number;
  extrude?: number;
  phase?: 'cyan' | 'magenta';
  isWallKick?: boolean;
  wallKickSides?: WallKickSides;
  matterState?: MatterState;
  hasDecay?: boolean;
  isGate?: boolean;
  chamferSize?: number;
  depthPx?: number;
  castShadow?: boolean;
  chemicalFamily?: ChemicalFamily;
  adjacencyMask?: number;
}

export interface CachedBlockTexture {
  key: string;
  padLeft: number;
  padTop: number;
  logicalWidth: number;
  logicalHeight: number;
}

function fillPathPoly(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<readonly [number, number]>
): void {
  if (pts.length < 3 || typeof ctx.beginPath !== 'function') return;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
  ctx.fill();
}

function getEffectiveBlockColors(
  frontHex: string | number,
  matterState?: MatterState
): {
  bevel: BevelColors;
  faceTopHex: string;
  faceMidHex: string;
  faceBotHex: string;
  chamferHex: string;
  rightExtrudeHex: string;
  bottomExtrudeHex: string;
} {
  if (matterState === 'plasma') {
    const bevel = deriveBevelColors('#E68A1E');
    return {
      bevel,
      faceTopHex: '#F5A43B',
      faceMidHex: '#E68A1E',
      faceBotHex: '#CC7614',
      chamferHex: '#FFD166',
      rightExtrudeHex: numberToHex(bevel.rightExtrude),
      bottomExtrudeHex: numberToHex(bevel.bottomExtrude)
    };
  }
  if (matterState === 'cryo') {
    const bevel = deriveBevelColors('#5EB6D9');
    return {
      bevel,
      faceTopHex: '#8ED3ED',
      faceMidHex: '#5EB6D9',
      faceBotHex: '#4397BA',
      chamferHex: '#EDF9FF',
      rightExtrudeHex: numberToHex(bevel.rightExtrude),
      bottomExtrudeHex: numberToHex(bevel.bottomExtrude)
    };
  }
  const bevel = deriveBevelColors(frontHex);
  return {
    bevel,
    faceTopHex: numberToHex(bevel.faceTop),
    faceMidHex: numberToHex(bevel.face),
    faceBotHex: numberToHex(bevel.faceBottom),
    chamferHex: numberToHex(bevel.topLeftChamfer),
    rightExtrudeHex: numberToHex(bevel.rightExtrude),
    bottomExtrudeHex: numberToHex(bevel.bottomExtrude)
  };
}

/**
 * Pre-renders a Z3 architectural extruded block onto a cached HTML5 CanvasTexture
 * with real blurred 315° shadow, L>=16% HSL slices, 315° face linear gradient,
 * 2-3 px chamfer, and architectural wall-kick/plasma/cryo/phase/gate inlays.
 */
export function createExtrudedBlockTexture(
  scene: Phaser.Scene,
  opts: Omit<ExtrudedBlockOptions, 'x' | 'y'>
): CachedBlockTexture | null {
  const w = Math.max(1, Math.round(opts.width));
  const h = Math.max(1, Math.round(opts.height));
  const ext = Math.max(0, Math.round(opts.depthPx ?? 12));
  const chamfer = Math.min(opts.chamferSize ?? 3, w * 0.35, h * 0.35);
  const frontNorm = numberToHex(hexToNumber(opts.frontHex));
  const sides = opts.wallKickSides ?? 'both';
  const matter = opts.matterState ?? 'solid';
  const adjMask = (opts.adjacencyMask ?? 0) & 0x0f;
  const joinTop = (adjMask & ADJ_TOP) !== 0;
  const joinRight = (adjMask & ADJ_RIGHT) !== 0;
  const joinBottom = (adjMask & ADJ_BOTTOM) !== 0;
  const joinLeft = (adjMask & ADJ_LEFT) !== 0;
  const padLeft = BLOCK_SHADOW_PAD.left;
  const padTop = BLOCK_SHADOW_PAD.top;
  const logicalWidth = w + ext + padLeft + BLOCK_SHADOW_PAD.right;
  const logicalHeight = h + ext + padTop + BLOCK_SHADOW_PAD.bottom;

  const key = [
    'maq_blk',
    w,
    h,
    frontNorm,
    ext,
    chamfer,
    opts.phase ?? 'none',
    opts.isWallKick ? `wk_${sides}` : 'solid',
    matter,
    opts.hasDecay ? 'decay' : 'nodecay',
    opts.isGate ? 'gate' : 'plat',
    opts.castShadow === false ? 'noshad' : 'shad',
    opts.chemicalFamily ?? 'std',
    `adj_${adjMask}`
  ].join('_');

  const created = getOrCreateCanvasContext(scene, key, logicalWidth, logicalHeight);
  if (!created) return null;
  if (created.alreadyCached) {
    return { key, padLeft, padTop, logicalWidth, logicalHeight };
  }

  const { canvasTex, ctx } = created;
  const palette = getEffectiveBlockColors(opts.frontHex, opts.matterState);
  const x0 = padLeft;
  const y0 = padTop;

  // 1. Real blurred offset drop shadow on transparent padding
  if (opts.castShadow !== false && typeof ctx.beginPath === 'function') {
    ctx.save?.();
    ctx.shadowColor = SHADOW_COLOR_STR;
    ctx.shadowBlur = matter === 'plasma' ? 8 : 10;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = palette.bottomExtrudeHex;
    fillPathPoly(ctx, [
      [x0, y0],
      [x0 + w, y0],
      [x0 + w + ext, y0 + ext],
      [x0 + w + ext, y0 + h + ext],
      [x0 + ext, y0 + h + ext],
      [x0, y0 + h]
    ]);
    ctx.restore?.();
  }

  // 2. Right & bottom 2.5D mitered extrusions (strictly >= 16% L, zero black)
  if (ext > 0) {
    if (!joinRight) {
      ctx.fillStyle = palette.rightExtrudeHex;
      fillPathPoly(ctx, [
        [x0 + w, y0],
        [x0 + w + ext, y0 + ext],
        [x0 + w + ext, y0 + h + ext],
        [x0 + w, y0 + h]
      ]);
    }

    if (!joinBottom) {
      ctx.fillStyle = palette.bottomExtrudeHex;
      fillPathPoly(ctx, [
        [x0, y0 + h],
        [x0 + w, y0 + h],
        [x0 + w + ext, y0 + h + ext],
        [x0 + ext, y0 + h + ext]
      ]);
    }

    if (
      typeof ctx.beginPath === 'function' &&
      typeof ctx.moveTo === 'function' &&
      typeof ctx.stroke === 'function'
    ) {
      ctx.save?.();
      ctx.lineWidth = 1;
      if (!joinRight && !joinTop) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.beginPath();
        ctx.moveTo(x0 + w, y0);
        ctx.lineTo(x0 + w + ext, y0 + ext);
        ctx.stroke();
      }
      if (!joinRight && !joinBottom) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath();
        ctx.moveTo(x0 + w, y0 + h);
        ctx.lineTo(x0 + w + ext, y0 + h + ext);
        ctx.stroke();
      }
      ctx.restore?.();
    }
  }

  // 3. Smooth matte front face with 315° linear gradient (+4% L -> -3% L)
  if (typeof ctx.createLinearGradient === 'function') {
    const grad = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
    grad.addColorStop(0, palette.faceTopHex);
    grad.addColorStop(0.5, palette.faceMidHex);
    grad.addColorStop(1, palette.faceBotHex);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = palette.faceMidHex;
  }
  ctx.fillRect(x0, y0, w, h);

  // 3b. Subtle chemical-family surface signature (alabaster, brushed metal, ceramic, etc.)
  if (opts.chemicalFamily && matter === 'solid') {
    applyChemicalFamilyTexture(ctx, x0, y0, w, h, opts.chemicalFamily);
  } else {
    applyPaperGrain(ctx, x0, y0, w, h, 0.24);
  }

  // 4. Softened top-left chamfer (suppressed on joined faces) + 1 px bevel highlight
  ctx.save?.();
  if (!joinTop) {
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = palette.chamferHex;
    ctx.fillRect(x0, y0, w, chamfer);
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x0, y0, w, 1);
  }
  if (!joinLeft) {
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = palette.chamferHex;
    ctx.fillRect(x0, y0, chamfer, h);
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x0, y0, 1, h);
  }
  ctx.restore?.();

  // 4b. Architectural 1px engraved joints & subtle inner corner AO where contiguous blocks meet
  if (adjMask !== 0) {
    ctx.save?.();
    ctx.fillStyle = 'rgba(38, 42, 54, 0.22)';
    if (joinTop) ctx.fillRect(x0, y0, w, 1);
    if (joinRight) ctx.fillRect(x0 + w - 1, y0, 1, h);
    if (joinBottom) ctx.fillRect(x0, y0 + h - 1, w, 1);
    if (joinLeft) ctx.fillRect(x0, y0, 1, h);

    // Inner ambient occlusion at perpendicular corners
    ctx.fillStyle = 'rgba(38, 42, 54, 0.12)';
    if (joinTop) ctx.fillRect(x0, y0 + 1, w, Math.min(3, h * 0.2));
    if (joinLeft) ctx.fillRect(x0 + 1, y0, Math.min(3, w * 0.12), h);
    if (joinBottom) ctx.fillRect(x0, y0 + h - Math.min(3, h * 0.2), w, Math.min(2, h * 0.15));
    if (joinRight) ctx.fillRect(x0 + w - Math.min(3, w * 0.12), y0, Math.min(2, w * 0.1), h);
    ctx.restore?.();
  }

  // 5. Matter & functional inlays
  if (matter === 'plasma') {
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(x0 + 1, y0 + 1, Math.max(2, w - 2), Math.min(3, h * 0.28));
    if (typeof ctx.beginPath === 'function' && typeof ctx.stroke === 'function') {
      ctx.save?.();
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.45)';
      ctx.lineWidth = 1.4;
      const chevStep = 24;
      const cy = y0 + h * 0.56;
      for (let cx = x0 + 14; cx <= x0 + w - 12; cx += chevStep) {
        ctx.beginPath();
        ctx.moveTo(cx - 5, cy + 2.5);
        ctx.lineTo(cx, cy - 2.5);
        ctx.lineTo(cx + 5, cy + 2.5);
        ctx.stroke();
      }
      ctx.restore?.();
    }
  } else if (matter === 'cryo') {
    if (typeof ctx.beginPath === 'function' && typeof ctx.rect === 'function') {
      ctx.save?.();
      ctx.beginPath();
      ctx.rect(x0, y0, w, h);
      ctx.clip?.();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      for (let sx = -h; sx < w + h; sx += 26) {
        fillPathPoly(ctx, [
          [x0 + sx, y0 + h],
          [x0 + sx + 8, y0 + h],
          [x0 + sx + 8 + h * 0.85, y0],
          [x0 + sx + h * 0.85, y0]
        ]);
      }
      ctx.restore?.();
    }
    ctx.fillStyle = '#EDF9FF';
    ctx.fillRect(x0 + 1, y0 + 1, Math.max(2, w - 2), 2);
    ctx.fillRect(x0 + 1, y0 + 1, 2, Math.max(2, h - 2));
  }

  if (opts.hasDecay) {
    const grooveX = x0 + Math.min(6, w * 0.14);
    const grooveW = Math.max(0, w - Math.min(6, w * 0.14) * 2);
    if (grooveW > 2) {
      for (let gIdx = 1; gIdx <= 3; gIdx++) {
        const gy = y0 + (h * gIdx) / 4;
        ctx.fillStyle = 'rgba(38, 42, 54, 0.24)';
        ctx.fillRect(grooveX, gy, grooveW, 1);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
        ctx.fillRect(grooveX, gy + 1, grooveW, 1);
      }
    }
  }

  if (opts.isWallKick) {
    const inlayRects = computeWallKickInlayRects(w, h, sides);
    for (const r of inlayRects) {
      const rx = x0 + r.x;
      const ry = y0 + r.y;

      // Recessed shaded teal strip inside dark structural right extrusion (dark slate stays on carrier & caps)
      if (r.side === 'right' && ext > 0 && typeof ctx.beginPath === 'function') {
        const inlayExt = Math.max(3, ext - 4);
        ctx.save?.();
        ctx.shadowColor = 'rgba(82, 196, 214, 0.14)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 0;
        ctx.fillStyle = '#2B8496';
        fillPathPoly(ctx, [
          [x0 + w, ry],
          [x0 + w + inlayExt, ry + inlayExt],
          [x0 + w + inlayExt, ry + r.height + inlayExt],
          [x0 + w, ry + r.height]
        ]);
        ctx.restore?.();

        if (typeof ctx.moveTo === 'function' && typeof ctx.stroke === 'function') {
          ctx.strokeStyle = '#6CCEE0';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x0 + w, ry);
          ctx.lineTo(x0 + w + inlayExt, ry + inlayExt);
          ctx.stroke();

          ctx.strokeStyle = '#1E6373';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x0 + w, ry + r.height);
          ctx.lineTo(x0 + w + inlayExt, ry + r.height + inlayExt);
          ctx.stroke();
        }
      }

      // Matte diffuse cyan bounce cast outward only (zero BlendModes.ADD, never bleeds onto dark spine)
      ctx.save?.();
      ctx.shadowColor = 'rgba(82, 196, 214, 0.18)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = r.side === 'left' ? -3 : 3;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = '#52C4D6';
      ctx.fillRect(rx, ry, r.width, r.height);
      ctx.restore?.();

      // Inner crisp #8AE0EC 1.5 px chamfer along outer active edge + #379CB0 recessed inner seam
      const edgeW = Math.min(1.5, r.width);
      ctx.fillStyle = '#8AE0EC';
      if (r.side === 'left') {
        ctx.fillRect(rx, ry, edgeW, r.height);
        ctx.fillStyle = '#379CB0';
        ctx.fillRect(rx + r.width - 1, ry, 1, r.height);
      } else {
        ctx.fillRect(rx + r.width - edgeW, ry, edgeW, r.height);
        ctx.fillStyle = '#379CB0';
        ctx.fillRect(rx, ry, 1, r.height);
      }
      ctx.fillStyle = '#8AE0EC';
      ctx.fillRect(rx, ry, r.width, 1);
      ctx.fillStyle = '#379CB0';
      ctx.fillRect(rx, ry + r.height - 1, r.width, 1);
    }
  } else if (opts.phase === 'cyan') {
    const barW = Math.max(2, w - 4);
    const barH = Math.min(3, Math.max(2, h * 0.22));
    ctx.fillStyle = '#8AE0EC';
    ctx.fillRect(x0 + 2, y0 + 1.5, barW, barH);
    const notchW = Math.min(14, Math.max(4, w * 0.18));
    ctx.fillStyle = '#D4F7FC';
    ctx.fillRect(x0 + (w - notchW) * 0.5, y0 + 1.5, notchW, Math.max(1.5, barH * 0.6));
  } else if (opts.phase === 'magenta') {
    const innerW = Math.max(6, w - 6);
    const barH = Math.min(3, Math.max(2, h * 0.22));
    const notchW = Math.min(5, innerW * 0.16);
    const segW = Math.max(2, (innerW - notchW * 2) / 3);
    ctx.fillStyle = '#E8A8E6';
    ctx.fillRect(x0 + 3, y0 + 1.5, segW, barH);
    ctx.fillRect(x0 + 3 + segW + notchW, y0 + 1.5, segW, barH);
    ctx.fillRect(x0 + 3 + (segW + notchW) * 2, y0 + 1.5, segW, barH);
    ctx.fillStyle = '#F5D6F4';
    ctx.fillRect(x0 + 3 + segW * 0.35, y0 + Math.min(h - 3, 6), 3, 2);
    ctx.fillRect(x0 + 3 + (segW + notchW) * 2 + segW * 0.5, y0 + Math.min(h - 3, 6), 3, 2);
  }

  if (opts.isGate && typeof ctx.beginPath === 'function') {
    const stripeW = Math.max(2, Math.min(4, Math.min(w, h) * 0.14));
    ctx.save?.();
    ctx.strokeStyle = '#D9A13B';
    ctx.lineWidth = stripeW;
    ctx.beginPath();
    if (w > h * 1.5) {
      ctx.moveTo(x0 + w * 0.25, y0 + h - 3);
      ctx.lineTo(x0 + w * 0.4, y0 + 3);
      ctx.moveTo(x0 + w * 0.6, y0 + h - 3);
      ctx.lineTo(x0 + w * 0.75, y0 + 3);
    } else {
      ctx.moveTo(x0 + 3, y0 + h * 0.35);
      ctx.lineTo(x0 + w - 3, y0 + h * 0.15);
      ctx.moveTo(x0 + 3, y0 + h * 0.78);
      ctx.lineTo(x0 + w - 3, y0 + h * 0.58);
    }
    ctx.stroke?.();
    ctx.restore?.();
  }

  canvasTex.refresh?.();
  return { key, padLeft, padTop, logicalWidth, logicalHeight };
}

/**
 * Pre-renders a decoupled Z2.5 blurred drop shadow onto a cached CanvasTexture
 * (zero hard opaque fill; depth 9 beneath extruded Z3 blocks, Section 8.6).
 */
export function createBlockShadowTexture(
  scene: Phaser.Scene,
  width: number,
  height: number,
  depthPx = 12,
  blurPx = 18
): CachedBlockTexture | null {
  const w = Math.max(4, Math.round(width));
  const h = Math.max(4, Math.round(height));
  const ext = Math.max(0, Math.round(depthPx));
  const safeBlur = Math.max(2, Math.round(blurPx));
  const farDx = 14;
  const farDy = 18;
  const farBlur = Math.max(18, safeBlur + 6);
  const nearBlur = Math.max(8, Math.round(safeBlur * 0.65));
  const padLeft = Math.max(20, safeBlur + 8);
  const padTop = Math.max(20, safeBlur + 8);
  const padRight = Math.max(48, farDx + farBlur + 14);
  const padBottom = Math.max(52, farDy + farBlur + 14);
  const logicalWidth = w + ext + padLeft + padRight;
  const logicalHeight = h + ext + padTop + padBottom;
  const key = `maq_shad2_${w}_${h}_${ext}_${safeBlur}`;

  const created = getOrCreateCanvasContext(scene, key, logicalWidth, logicalHeight, false, 1);
  if (!created) return null;
  if (created.alreadyCached) {
    return { key, padLeft, padTop, logicalWidth, logicalHeight };
  }

  const { canvasTex, ctx } = created;
  const x0 = padLeft;
  const y0 = padTop;

  if (typeof ctx.beginPath === 'function') {
    const useOffCanvasCaster = typeof ctx.translate === 'function';
    const off = useOffCanvasCaster ? Math.max(512, logicalWidth + logicalHeight + 128) : 0;

    // Pass 1: Long ambient diagonal cast shadow
    ctx.save?.();
    if (useOffCanvasCaster) {
      ctx.translate?.(off, 0);
    }
    ctx.shadowColor = shadowColorRgba(0.19);
    ctx.shadowBlur = farBlur;
    ctx.shadowOffsetX = -off;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = useOffCanvasCaster ? '#262a36' : shadowColorRgba(0.16);
    fillPathPoly(ctx, [
      [x0 + farDx, y0 + farDy],
      [x0 + w + farDx, y0 + farDy],
      [x0 + w + ext + farDx, y0 + ext + farDy],
      [x0 + w + ext + farDx, y0 + h + ext + farDy],
      [x0 + ext + farDx, y0 + h + ext + farDy],
      [x0 + farDx, y0 + h + farDy]
    ]);
    ctx.restore?.();

    // Pass 2: Tighter extrusion penumbra right under the block bevel
    ctx.save?.();
    if (useOffCanvasCaster) {
      ctx.translate?.(off, 0);
    }
    ctx.shadowColor = shadowColorRgba(0.24);
    ctx.shadowBlur = nearBlur;
    ctx.shadowOffsetX = -off;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = useOffCanvasCaster ? '#262a36' : shadowColorRgba(0.22);
    fillPathPoly(ctx, [
      [x0, y0],
      [x0 + w, y0],
      [x0 + w + ext, y0 + ext],
      [x0 + w + ext, y0 + h + ext],
      [x0 + ext, y0 + h + ext],
      [x0, y0 + h]
    ]);
    ctx.restore?.();
  } else {
    ctx.fillStyle = SHADOW_COLOR_STR;
    ctx.fillRect(x0, y0, w + ext, h + ext);
  }

  canvasTex.refresh?.();
  return { key, padLeft, padTop, logicalWidth, logicalHeight };
}

/**
 * Pre-renders a soft blurred circular drop shadow disc onto a dpr=1 CanvasTexture
 * via an opaque off-canvas caster so Hero H4's distant shadow blends smoothly onto Z0/Z1.
 */
export function createSoftShadowDiscTexture(
  scene: Phaser.Scene,
  radiusPx = 18,
  blurPx = 11
): CachedBlockTexture | null {
  const r = Math.max(4, Math.round(radiusPx));
  const safeBlur = Math.max(2, Math.round(blurPx));
  const pad = Math.max(16, safeBlur + 10);
  const logicalWidth = (r + pad) * 2;
  const logicalHeight = logicalWidth;
  const key = `maq_soft_disc_${r}_${safeBlur}`;

  const created = getOrCreateCanvasContext(scene, key, logicalWidth, logicalHeight, false, 1);
  if (!created) return null;
  if (created.alreadyCached) {
    return { key, padLeft: pad, padTop: pad, logicalWidth, logicalHeight };
  }

  const { canvasTex, ctx } = created;
  const cx = logicalWidth / 2;
  const cy = logicalHeight / 2;

  if (typeof ctx.beginPath === 'function' && typeof ctx.arc === 'function') {
    const useOffCanvasCaster = typeof ctx.translate === 'function';
    const off = useOffCanvasCaster ? Math.max(512, logicalWidth + logicalHeight + 128) : 0;
    ctx.save?.();
    if (useOffCanvasCaster) {
      ctx.translate?.(off, 0);
    }
    ctx.shadowColor = shadowColorRgba(0.22);
    ctx.shadowBlur = safeBlur;
    ctx.shadowOffsetX = -off;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = useOffCanvasCaster ? '#262a36' : shadowColorRgba(0.22);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath?.();
    ctx.fill?.();
    ctx.restore?.();
  } else {
    ctx.fillStyle = shadowColorRgba(0.22);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  canvasTex.refresh?.();
  return { key, padLeft: pad, padTop: pad, logicalWidth, logicalHeight };
}

/**
 * Pre-renders a breakable cracked tile assembly onto a cached CanvasTexture
 * with soft drop shadow, 1.5 px seams, and ochre #D9A13B perimeter rim.
 */
export function createCrackedBlockTexture(
  scene: Phaser.Scene,
  width: number,
  height: number,
  frontHex: string | number = '#D9D4C8',
  castShadow = true,
  chemicalFamily?: ChemicalFamily
): CachedBlockTexture | null {
  const w = Math.max(12, Math.round(width));
  const h = Math.max(8, Math.round(height));
  const ext = 9;
  const frontNorm = numberToHex(hexToNumber(frontHex));
  const padLeft = castShadow ? BLOCK_SHADOW_PAD.left : 6;
  const padTop = castShadow ? BLOCK_SHADOW_PAD.top : 6;
  const padRight = castShadow ? BLOCK_SHADOW_PAD.right : 6;
  const padBottom = castShadow ? BLOCK_SHADOW_PAD.bottom : 6;
  const logicalWidth = w + ext + padLeft + padRight;
  const logicalHeight = h + ext + padTop + padBottom;
  const key = `maq_crack_${w}_${h}_${frontNorm}_${castShadow ? 'shad' : 'noshad'}_${chemicalFamily ?? 'std'}`;

  const created = getOrCreateCanvasContext(scene, key, logicalWidth, logicalHeight);
  if (!created) return null;
  if (created.alreadyCached) {
    return { key, padLeft, padTop, logicalWidth, logicalHeight };
  }

  const { canvasTex, ctx } = created;
  const palette = getEffectiveBlockColors(frontHex);
  const tileCount = w >= 96 ? 4 : 3;
  const seamPx = 1.5;
  const tileWidth = (w - seamPx * (tileCount - 1)) / tileCount;
  const x0 = padLeft;
  const y0 = padTop;

  // Soft outer shadow behind tile assembly (omitted when decoupled onto Z2.5 layer)
  if (castShadow && typeof ctx.beginPath === 'function') {
    ctx.save?.();
    ctx.shadowColor = SHADOW_COLOR_STR;
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = palette.bottomExtrudeHex;
    fillPathPoly(ctx, [
      [x0, y0],
      [x0 + w, y0],
      [x0 + w + ext, y0 + ext],
      [x0 + w + ext, y0 + h + ext],
      [x0 + ext, y0 + h + ext],
      [x0, y0 + h]
    ]);
    ctx.restore?.();
  }

  // Crisp dark backing inside tile seams
  ctx.fillStyle = 'rgba(38, 42, 54, 0.55)';
  ctx.fillRect(x0, y0, w, h);

  for (let i = 0; i < tileCount; i++) {
    const tx = x0 + i * (tileWidth + seamPx);
    if (ext > 0) {
      ctx.fillStyle = palette.rightExtrudeHex;
      fillPathPoly(ctx, [
        [tx + tileWidth, y0],
        [tx + tileWidth + ext, y0 + ext],
        [tx + tileWidth + ext, y0 + h + ext],
        [tx + tileWidth, y0 + h]
      ]);
      ctx.fillStyle = palette.bottomExtrudeHex;
      fillPathPoly(ctx, [
        [tx, y0 + h],
        [tx + tileWidth, y0 + h],
        [tx + tileWidth + ext, y0 + h + ext],
        [tx + ext, y0 + h + ext]
      ]);
    }
    if (typeof ctx.createLinearGradient === 'function') {
      const grad = ctx.createLinearGradient(tx, y0, tx + tileWidth, y0 + h);
      grad.addColorStop(0, palette.faceTopHex);
      grad.addColorStop(1, palette.faceBotHex);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = palette.faceMidHex;
    }
    ctx.fillRect(tx, y0, tileWidth, h);
    if (chemicalFamily) {
      applyChemicalFamilyTexture(ctx, tx, y0, tileWidth, h, chemicalFamily);
    } else {
      applyPaperGrain(ctx, tx, y0, tileWidth, h, 0.24);
    }
    ctx.fillStyle = palette.chamferHex;
    ctx.fillRect(tx, y0, tileWidth, 2);
    ctx.fillRect(tx, y0, 2, h);
  }

  if (typeof ctx.strokeRect === 'function') {
    ctx.strokeStyle = '#D9A13B';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0, y0, w, h);
  }

  canvasTex.refresh?.();
  return { key, padLeft, padTop, logicalWidth, logicalHeight };
}

/**
 * Pre-renders a recessed Z2 cavity onto a cached CanvasTexture with real soft
 * clipped inner top-left AO shadow and bright bottom-right 315° highlight rim.
 */
export function createRecessedCavityTexture(
  scene: Phaser.Scene,
  width: number,
  height: number,
  cavityHex: string | number,
  phase?: 'cyan' | 'magenta'
): CachedBlockTexture | null {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  const cavNorm = numberToHex(hexToNumber(cavityHex));
  const key = `maq_cav_${w}_${h}_${cavNorm}_${phase ?? 'none'}`;

  const created = getOrCreateCanvasContext(scene, key, w, h);
  if (!created) return null;
  if (created.alreadyCached) {
    return { key, padLeft: 0, padTop: 0, logicalWidth: w, logicalHeight: h };
  }

  const { canvasTex, ctx } = created;
  ctx.fillStyle = cavNorm;
  ctx.fillRect(0, 0, w, h);

  // Deep directional carved recess shading (top/left inner shadows + bottom/right light bounce)
  if (typeof ctx.createLinearGradient === 'function') {
    const topDepth = Math.min(16, Math.max(10, Math.round(h * 0.52)));
    const topGrad = ctx.createLinearGradient(0, 0, 0, topDepth);
    topGrad.addColorStop(0, shadowColorRgba(0.32));
    topGrad.addColorStop(0.45, shadowColorRgba(0.11));
    topGrad.addColorStop(1, shadowColorRgba(0));
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, topDepth);

    const leftDepth = Math.min(16, Math.max(10, Math.round(w * 0.22)));
    const leftGrad = ctx.createLinearGradient(0, 0, leftDepth, 0);
    leftGrad.addColorStop(0, shadowColorRgba(0.28));
    leftGrad.addColorStop(0.45, shadowColorRgba(0.09));
    leftGrad.addColorStop(1, shadowColorRgba(0));
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, leftDepth, h);

    const bounceBottom = Math.min(4, h);
    const botGrad = ctx.createLinearGradient(0, h, 0, h - bounceBottom);
    botGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    botGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = botGrad;
    ctx.fillRect(0, h - bounceBottom, w, bounceBottom);

    const bounceRight = Math.min(4, w);
    const rightGrad = ctx.createLinearGradient(w, 0, w - bounceRight, 0);
    rightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
    rightGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(w - bounceRight, 0, bounceRight, h);
  } else {
    ctx.fillStyle = shadowColorRgba(0.16);
    ctx.fillRect(0, 0, w, Math.min(3, h));
    ctx.fillRect(0, 0, Math.min(2.5, w), h);
  }

  // Crisp 2.5 px recessed wall thickness lip + 1 px top/left crevice
  ctx.fillStyle = shadowColorRgba(0.24);
  ctx.fillRect(0, 0, w, Math.min(2.5, h));
  ctx.fillRect(0, 0, Math.min(2.5, w), h);

  ctx.fillStyle = shadowColorRgba(0.34);
  ctx.fillRect(0, 0, w, 1);
  ctx.fillRect(0, 0, 1, h);

  // Subtle geometric phase corner brackets & dashed centerline so inactive Z2 cavities read instantly
  if (phase) {
    const bracketColor = phase === 'cyan' ? 'rgba(28, 142, 166, 0.42)' : 'rgba(154, 61, 148, 0.42)';
    const arm = Math.min(7, w * 0.2, h * 0.38);
    if (arm >= 2.5) {
      ctx.fillStyle = bracketColor;
      const pad = 3.5;
      // Top-left & top-right brackets
      ctx.fillRect(pad, pad, arm, 1.5);
      ctx.fillRect(pad, pad, 1.5, arm);
      ctx.fillRect(w - pad - arm, pad, arm, 1.5);
      ctx.fillRect(w - pad - 1.5, pad, 1.5, arm);
      // Bottom-left & bottom-right brackets
      ctx.fillRect(pad, h - pad - 1.5, arm, 1.5);
      ctx.fillRect(pad, h - pad - arm, 1.5, arm);
      ctx.fillRect(w - pad - arm, h - pad - 1.5, arm, 1.5);
      ctx.fillRect(w - pad - 1.5, h - pad - arm, 1.5, arm);
    }
    if (w >= 26) {
      ctx.fillStyle = bracketColor;
      const midY = h * 0.5 - 0.75;
      for (let dx = 10; dx < w - 12; dx += 14) {
        ctx.fillRect(dx, midY, Math.min(7, w - 10 - dx), 1.5);
      }
    }
  }

  // Crisp 2 px bright white bottom/right catch-light bevel catching 315° light
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fillRect(0, Math.max(0, h - 2), w, Math.min(2, h));
  ctx.fillRect(Math.max(0, w - 2), 0, Math.min(2, w), h);

  canvasTex.refresh?.();
  return { key, padLeft: 0, padTop: 0, logicalWidth: w, logicalHeight: h };
}

/**
 * Draws a smooth matte Z3 architectural solid with 315° stepped face gradient,
 * 2.5 px top-left chamfer, 9 px right/bottom extrusion (L >= 16%), soft offset shadow,
 * and optional Phase-A / Phase-B / Wall-Kick lateral inlays (Graphics fallback for headless tests).
 */
export function drawExtrudedBlock(
  graphics: Phaser.GameObjects.Graphics,
  opts: ExtrudedBlockOptions
): void {
  const e = Math.max(0, Math.min(1, opts.extrude ?? 1));
  // Retracted phase block: the recessed cavity already reads as inactive; no dark residual bar.
  if (opts.phase && e < 0.04) return;
  const w = Math.max(1, opts.width);
  const h = Math.max(1, opts.height);
  const bx = opts.x - 3 * e;
  const by = opts.y - 4 * e;
  const ext = (opts.depthPx ?? 9) * e;
  const palette = getEffectiveBlockColors(opts.frontHex, opts.matterState);
  const bevel = palette.bevel;
  const rightColor = bevel.rightExtrude;
  const bottomColor = bevel.bottomExtrude;

  // 1. Soft offset drop shadow (+6/+8 px scaled by extrude)
  if (opts.castShadow !== false && e > 0.01) {
    const sx = bx + 6 * e;
    const sy = by + 8 * e;
    graphics.fillStyle(SHADOW_TINT, 0.07 * e);
    graphics.fillRect(sx - 2, sy - 2, w + ext + 4, h + ext + 4);
    graphics.fillStyle(SHADOW_TINT, 0.11 * e);
    graphics.fillRect(sx, sy, w + ext, h + ext);
  }

  // 2. Right & Bottom 2.5D mitered extrusion slabs (strict L >= 16%)
  if (ext > 0.25) {
    graphics.fillStyle(rightColor, 1);
    graphics.fillTriangle(bx + w, by, bx + w + ext, by + ext, bx + w + ext, by + h + ext);
    graphics.fillTriangle(bx + w, by, bx + w + ext, by + h + ext, bx + w, by + h);

    graphics.fillStyle(bottomColor, 1);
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

  // 5. Phase-A / Phase-B / Architectural Wall-Kick lateral inlays
  if (opts.isWallKick) {
    const inlayRects = computeWallKickInlayRects(w, h, opts.wallKickSides ?? 'both');
    for (const r of inlayRects) {
      const rx = bx + r.x;
      const ry = by + r.y;

      // Subtle matte cyan diffuse bounce on the active lateral edge ONLY (zero BlendModes.ADD)
      const bounceX = r.side === 'left' ? rx - 3 : rx;
      graphics.fillStyle(WALL_KICK_FACE, 0.18);
      graphics.fillRect(bounceX, ry - 1, r.width + 3, r.height + 2);

      // Flush inlaid cyan plaque
      graphics.fillStyle(WALL_KICK_FACE, 1);
      graphics.fillRect(rx, ry, r.width, r.height);

      // 1.5 px outer highlight chamfer & inner seam
      const edgeW = Math.min(1.5, r.width);
      graphics.fillStyle(WALL_KICK_EDGE, 0.95);
      graphics.fillRect(rx, ry, r.width, Math.min(1.5, r.height));
      if (r.side === 'left') {
        graphics.fillRect(rx, ry, edgeW, r.height);
        graphics.lineStyle(1, WALL_KICK_SHADOW, 0.85);
        graphics.lineBetween(rx + r.width, ry, rx + r.width, ry + r.height);
      } else {
        graphics.fillRect(rx + r.width - edgeW, ry, edgeW, r.height);
        graphics.lineStyle(1, WALL_KICK_SHADOW, 0.85);
        graphics.lineBetween(rx, ry, rx, ry + r.height);
      }
      graphics.lineBetween(rx, ry + r.height, rx + r.width, ry + r.height);
    }
  } else if (opts.phase === 'cyan') {
    const barW = Math.max(2, w - 4);
    const barH = Math.min(2.5, Math.max(1.5, h * 0.2));
    graphics.fillStyle(WALL_KICK_FACE, 1);
    graphics.fillRect(bx + 2, by + 2, barW, barH);
    graphics.fillStyle(WALL_KICK_EDGE, 0.85);
    graphics.fillRect(bx + 2, by + 2, barW, 1);
  } else if (opts.phase === 'magenta') {
    // Phase-B double-notch top inlay in sculptural orchid #E8A8E6
    const innerW = Math.max(6, w - 6);
    const barH = Math.min(2.5, Math.max(1.5, h * 0.2));
    const notchW = Math.min(4, innerW * 0.16);
    const segW = Math.max(2, (innerW - notchW * 2) / 3);
    graphics.fillStyle(0xe8a8e6, 1);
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
  cavityHex: string | number,
  phase?: 'cyan' | 'magenta'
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

  if (phase) {
    const markerColor = phase === 'cyan' ? 0x1c8ea6 : 0x9a3d94;
    const arm = Math.min(7, w * 0.2, h * 0.38);
    if (arm >= 2.5) {
      graphics.fillStyle(markerColor, 0.42);
      const pad = 3.5;
      graphics.fillRect(x + pad, y + pad, arm, 1.5);
      graphics.fillRect(x + pad, y + pad, 1.5, arm);
      graphics.fillRect(x + w - pad - arm, y + pad, arm, 1.5);
      graphics.fillRect(x + w - pad - 1.5, y + pad, 1.5, arm);
      graphics.fillRect(x + pad, y + h - pad - 1.5, arm, 1.5);
      graphics.fillRect(x + pad, y + h - pad - arm, 1.5, arm);
      graphics.fillRect(x + w - pad - arm, y + h - pad - 1.5, arm, 1.5);
      graphics.fillRect(x + w - pad - 1.5, y + h - pad - arm, 1.5, arm);
    }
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
