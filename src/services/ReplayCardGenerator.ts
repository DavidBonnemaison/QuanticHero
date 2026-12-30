import QRCode from 'qrcode';
import { SPECTROSCOPY_DATABASE, getCalibratedSpectralLines } from '../data/spectroscopy';
import { type Locale, getStrings } from '../i18n/strings';
import { type GhostFrame, decompressTrajectory } from '../tools/GhostRecorder';
import type { CoherenceTier, IsotopeMedal, LevelData } from '../types';
import { getMedalDisplayInfo } from './MedalService';

/** Portrait 4:5 specimen plate format (Spec DA v2.3 Section 6.3, V1.4b). */
export const REPLAY_CARD_WIDTH = 1080;
export const REPLAY_CARD_HEIGHT = 1350;

export interface ReplayCardInput {
  level: LevelData;
  timeMs: number;
  jumps: number;
  medal: IsotopeMedal;
  coherenceTier?: CoherenceTier;
  ghostTrajectory?: string;
  badge?: 'DAILY ISOTOPE' | 'DUEL VICTORY' | string;
  shareUrl?: string;
  locale?: Locale;
}

export interface ShareReplayCardOptions {
  shareUrl?: string;
  text?: string;
  filename?: string;
}

export type ShareReplayCardResult = 'shared' | 'downloaded' | 'cancelled';

/**
 * Formats a run duration in milliseconds as MM:SS.CC (e.g., 7420 -> "00:07.42").
 */
export function formatCardTime(timeMs: number): string {
  if (!Number.isFinite(timeMs) || timeMs < 0) {
    return '00:00.00';
  }
  const totalMs = Math.floor(timeMs);
  const minutes = Math.floor(totalMs / 60000);
  const seconds = Math.floor((totalMs % 60000) / 1000);
  const centiseconds = Math.floor((totalMs % 1000) / 10);

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  const cc = String(centiseconds).padStart(2, '0');
  return `${mm}:${ss}.${cc}`;
}

function drawChamferRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  cut = 6
): void {
  const c = Math.min(cut, width / 4, height / 4);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + width - c, y);
  ctx.lineTo(x + width, y + c);
  ctx.lineTo(x + width, y + height - c);
  ctx.lineTo(x + width - c, y + height);
  ctx.lineTo(x + c, y + height);
  ctx.lineTo(x, y + height - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function getCoherenceStyle(tier: CoherenceTier): { label: string; color: string; bg: string } {
  switch (tier) {
    case 'HYPER':
      return { label: 'HYPER', color: '#1F2733', bg: '#D9A13B' };
    case 'x3':
      return { label: 'x3 FLOW', color: '#F6F3EC', bg: '#5D5499' };
    case 'x2':
      return { label: 'x2 FLOW', color: '#1F2733', bg: '#52C4D6' };
    default:
      return { label: 'x1', color: '#596270', bg: '#E3DDD0' };
  }
}

function getBadgeStyle(badge: string): { color: string; bg: string; border: string } {
  const upper = badge.toUpperCase();
  if (upper.includes('VICTORY') || upper.includes('VICTOIRE')) {
    return {
      color: '#F6F3EC',
      bg: '#2E8B6E',
      border: '#2F3A4D'
    };
  }
  if (upper.includes('DAILY') || upper.includes('ISOTOPE DU JOUR')) {
    return {
      color: '#1F2733',
      bg: '#D9A13B',
      border: '#2F3A4D'
    };
  }
  return {
    color: '#F6F3EC',
    bg: '#2F3A4D',
    border: '#2F3A4D'
  };
}

function resolveAtomicNumber(level: LevelData): number | null {
  const rawId = String(level.id || '').trim();
  const numericZ = Number(rawId);
  if (Number.isInteger(numericZ) && numericZ >= 1 && numericZ <= 118) {
    return numericZ;
  }

  const symbolClean = (level.symbol || '').trim().toLowerCase();
  if (symbolClean) {
    const bySymbol = SPECTROSCOPY_DATABASE.find((el) => el.symbol.toLowerCase() === symbolClean);
    if (bySymbol) {
      return bySymbol.z;
    }
  }

  const atomClean = (level.atom || '').trim().toLowerCase();
  if (atomClean) {
    const byAtom = SPECTROSCOPY_DATABASE.find((el) => el.name.toLowerCase() === atomClean);
    if (byAtom) {
      return byAtom.z;
    }
  }

  return null;
}

function resolveAtomicZLabel(level: LevelData): string {
  const z = resolveAtomicNumber(level);
  return z !== null ? `Z=${z}` : 'CUSTOM';
}

function drawBackground(ctx: CanvasRenderingContext2D): void {
  // Alabaster museum specimen card background
  ctx.fillStyle = '#F3EFE6';
  ctx.fillRect(0, 0, REPLAY_CARD_WIDTH, REPLAY_CARD_HEIGHT);

  // Subtle deterministic paper grain flecks
  ctx.fillStyle = 'rgba(38, 42, 54, 0.03)';
  for (let i = 0; i < 420; i++) {
    const gx = (i * 197 + 43) % REPLAY_CARD_WIDTH;
    const gy = (i * 311 + 89) % REPLAY_CARD_HEIGHT;
    ctx.fillRect(gx, gy, i % 3 === 0 ? 2 : 1, 1.5);
  }

  // Subtle engraved double architectural border
  ctx.strokeStyle = '#2F3A4D';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, REPLAY_CARD_WIDTH - 72, REPLAY_CARD_HEIGHT - 72);

  ctx.strokeStyle = '#DDD6C8';
  ctx.lineWidth = 2;
  ctx.strokeRect(50, 50, REPLAY_CARD_WIDTH - 100, REPLAY_CARD_HEIGHT - 100);

  // Brass lithograph corner registration marks
  ctx.strokeStyle = '#D9A13B';
  ctx.lineWidth = 3;
  const corners: Array<[number, number, number, number]> = [
    [50, 50, 1, 1],
    [REPLAY_CARD_WIDTH - 50, 50, -1, 1],
    [50, REPLAY_CARD_HEIGHT - 50, 1, -1],
    [REPLAY_CARD_WIDTH - 50, REPLAY_CARD_HEIGHT - 50, -1, -1]
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * 28);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + dx * 28, cy);
    ctx.stroke();
  }

  // Soft engraved orbital watermark centered on the trajectory plate
  const centerX = REPLAY_CARD_WIDTH / 2;
  const centerY = 670;
  const radii = [150, 230, 320, 410];
  ctx.save();
  for (let i = 0; i < radii.length; i++) {
    const r = radii[i];
    ctx.beginPath();
    ctx.arc(centerX, centerY, r, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(38, 42, 54, 0.06)' : 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

function drawElementPlaque(ctx: CanvasRenderingContext2D, input: ReplayCardInput): void {
  const centerX = REPLAY_CARD_WIDTH / 2;
  const t = getStrings(input.locale ?? 'en');
  const zLabel = resolveAtomicZLabel(input.level);
  const zNum = resolveAtomicNumber(input.level);
  const symbol = input.level.symbol || '?';
  const atomUpper = (input.level.atom || 'UNKNOWN').toUpperCase();

  // Top eyebrow header
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 30px "Space Grotesk", "Inter", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(t.replayCard.elementSynthesized, centerX, 108);

  if (input.badge && input.badge.trim().length > 0) {
    const rawBadge = input.badge.trim().toUpperCase();
    const badgeText =
      rawBadge === 'DAILY ISOTOPE'
        ? t.replayCard.dailyIsotope
        : rawBadge === 'DUEL VICTORY'
          ? t.replayCard.duelVictory
          : rawBadge;
    const style = getBadgeStyle(badgeText);
    const pillW = Math.min(460, Math.max(220, badgeText.length * 16 + 44));
    const pillH = 42;
    drawChamferRectPath(ctx, centerX - pillW / 2, 138, pillW, pillH, 5);
    ctx.fillStyle = style.bg;
    ctx.fill();
    ctx.strokeStyle = style.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = style.color;
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(badgeText, centerX, 159);
  }

  // Raised ivory specimen plaque
  const plaqueX = 88;
  const plaqueY = 198;
  const plaqueW = REPLAY_CARD_WIDTH - 176;
  const plaqueH = 166;

  // Offset 315° drop shadow
  ctx.fillStyle = 'rgba(38, 42, 54, 0.14)';
  ctx.fillRect(plaqueX + 6, plaqueY + 8, plaqueW, plaqueH);

  drawChamferRectPath(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 8);
  ctx.fillStyle = '#F6F3EC';
  ctx.fill();
  ctx.strokeStyle = '#DDD6C8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Atomic Z square tile on left
  ctx.fillStyle = '#2F3A4D';
  ctx.fillRect(plaqueX + 26, plaqueY + 26, 114, 114);
  ctx.fillStyle = '#F6F3EC';
  ctx.font = 'bold 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(zLabel, plaqueX + 83, plaqueY + 83);

  // Symbol + atom name (clamped maxWidth for long element names)
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 74px "Space Grotesk", sans-serif';
  ctx.fillText(symbol, plaqueX + 170, plaqueY + 72);

  ctx.fillStyle = '#596270';
  ctx.font = 'bold 26px "Inter", sans-serif';
  ctx.fillText(atomUpper, plaqueX + 172, plaqueY + 126, plaqueW - 200);

  // Calibrated spectral emission ruler bar
  const rulerX = 88;
  const rulerY = 398;
  const rulerW = REPLAY_CARD_WIDTH - 176;
  const rulerH = 22;
  ctx.fillStyle = '#E4DFD4';
  ctx.fillRect(rulerX, rulerY, rulerW, rulerH);
  ctx.strokeStyle = '#CFC8BA';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(rulerX, rulerY, rulerW, rulerH);

  const lines = getCalibratedSpectralLines(zNum ?? 10);
  for (const line of lines) {
    const lx = rulerX + 10 + line.position * (rulerW - 20);
    ctx.fillStyle = line.color;
    ctx.fillRect(lx - 2.5, rulerY + 2, 5, rulerH - 4);
  }
}

function drawMinimapAndTrajectory(ctx: CanvasRenderingContext2D, input: ReplayCardInput): void {
  const mapX = 88;
  const mapY = 448;
  const mapW = REPLAY_CARD_WIDTH - 176;
  const mapH = 420;

  // Recessed cavity tray (#E4DFD4)
  ctx.fillStyle = '#E4DFD4';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.fillStyle = 'rgba(38, 42, 54, 0.14)';
  ctx.fillRect(mapX, mapY, mapW, 6);
  ctx.fillRect(mapX, mapY, 6, mapH);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mapX, mapY + mapH);
  ctx.lineTo(mapX + mapW, mapY + mapH);
  ctx.lineTo(mapX + mapW, mapY);
  ctx.stroke();

  const levelW = Math.max(1, input.level.width || 800);
  const levelH = Math.max(1, input.level.height || 600);
  const pad = 34;
  const scale = Math.min((mapW - pad * 2) / levelW, (mapH - pad * 2) / levelH);
  const offX = mapX + (mapW - levelW * scale) / 2;
  const offY = mapY + (mapH - levelH * scale) / 2;
  const mx = (wx: number) => offX + wx * scale;
  const my = (wy: number) => offY + wy * scale;

  // Platforms
  for (const p of input.level.platforms ?? []) {
    ctx.fillStyle = p.phase === 'cyan' ? '#52C4D6' : p.phase === 'magenta' ? '#9A3D94' : '#F6F3EC';
    ctx.fillRect(mx(p.x), my(p.y), Math.max(6, p.width * scale), Math.max(6, p.height * scale));
    ctx.strokeStyle = 'rgba(38, 42, 54, 0.2)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx(p.x), my(p.y), Math.max(6, p.width * scale), Math.max(6, p.height * scale));
  }

  // Exit ring
  const door = input.level.door;
  if (door) {
    const dx = mx(door.x - 48);
    const dy = my(door.y - 64);
    ctx.beginPath();
    ctx.arc(dx, dy, 16, 0, Math.PI * 2);
    ctx.strokeStyle = '#2F3A4D';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dx, dy, 8, 0, Math.PI * 2);
    ctx.strokeStyle = '#52C4D6';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Ghost trajectory curve — 2 crisp passes (slate core + ochre speed accent)
  let frames: GhostFrame[] = [];
  if (input.ghostTrajectory && input.ghostTrajectory.trim().length > 0) {
    try {
      frames = decompressTrajectory(input.ghostTrajectory);
    } catch {
      frames = [];
    }
  }

  if (frames.length >= 2) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(mx(frames[0].x), my(frames[0].y));
    for (let i = 1; i < frames.length; i++) {
      ctx.lineTo(mx(frames[i].x), my(frames[i].y));
    }
    ctx.strokeStyle = '#2F3A4D';
    ctx.lineWidth = 7;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(mx(frames[0].x), my(frames[0].y));
    for (let i = 1; i < frames.length; i++) {
      ctx.lineTo(mx(frames[i].x), my(frames[i].y));
    }
    ctx.strokeStyle = '#D9A13B';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // Start node marker
  if (input.level.player?.position) {
    ctx.beginPath();
    ctx.arc(
      mx(input.level.player.position.x),
      my(input.level.player.position.y),
      7,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#52C4D6';
    ctx.fill();
  }

  ctx.fillStyle = '#596270';
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    getStrings(input.locale ?? 'en').levelFinished.trajectoryCaption,
    mapX + mapW / 2,
    mapY + mapH - 22
  );
}

function drawTelemetry(ctx: CanvasRenderingContext2D, input: ReplayCardInput): void {
  const t = getStrings(input.locale ?? 'en');
  const cardX = 88;
  const cardY = 898;
  const cardW = REPLAY_CARD_WIDTH - 176;
  const cardH = 224;

  ctx.fillStyle = '#F6F3EC';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = '#DDD6C8';
  ctx.lineWidth = 2;
  ctx.strokeRect(cardX, cardY, cardW, cardH);

  // Time
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 64px "JetBrains Mono", monospace';
  ctx.fillText(formatCardTime(input.timeMs), cardX + 36, cardY + 72);

  ctx.fillStyle = '#596270';
  ctx.font = 'bold 20px "Inter", sans-serif';
  ctx.fillText(t.replayCard.time, cardX + 40, cardY + 118);

  // 3 flat geometric brass stars on right
  const starCount = input.medal === 'gold' ? 3 : input.medal === 'silver' ? 2 : 1;
  ctx.textAlign = 'right';
  ctx.font = '56px "Space Grotesk", sans-serif';
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < starCount ? '#D9A13B' : '#CFC8BA';
    ctx.fillText('★', cardX + cardW - 36 - (2 - i) * 62, cardY + 76);
  }

  // Divider
  ctx.beginPath();
  ctx.moveTo(cardX + 32, cardY + 146);
  ctx.lineTo(cardX + cardW - 32, cardY + 146);
  ctx.strokeStyle = '#DDD6C8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Single clean jumps metric + optional coherence tier badge
  const jumpsVal = Math.max(0, Math.round(input.jumps));
  const jumpsStr = `${jumpsVal}${t.replayCard.jumpSuffix}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#596270';
  ctx.font = 'bold 20px "Inter", sans-serif';
  ctx.fillText(t.replayCard.jumps, cardX + 36, cardY + 186);
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.fillText(jumpsStr, cardX + 140, cardY + 186);

  if (input.coherenceTier) {
    const style = getCoherenceStyle(input.coherenceTier);
    const badgeW = 170;
    const badgeH = 38;
    const bx = cardX + cardW - 36 - badgeW;
    const by = cardY + 167;
    drawChamferRectPath(ctx, bx, by, badgeW, badgeH, 4);
    ctx.fillStyle = style.bg;
    ctx.fill();
    ctx.strokeStyle = '#2F3A4D';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = style.color;
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(style.label, bx + badgeW / 2, by + 19);
  }
}

function drawQrCodeMiniature(
  ctx: CanvasRenderingContext2D,
  shareUrl: string,
  x: number,
  y: number,
  size: number
): void {
  if (!shareUrl || shareUrl.length > 1800) return;

  try {
    const qr = QRCode.create(shareUrl, { errorCorrectionLevel: 'L' });
    const count = qr.modules.size;
    if (count <= 0) return;

    const pad = 6;
    const inner = size - pad * 2;
    const cell = inner / count;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = '#2F3A4D';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, size, size);

    ctx.fillStyle = '#2F3A4D';
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.modules.get(row, col)) {
          ctx.fillRect(
            x + pad + col * cell,
            y + pad + row * cell,
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }
  } catch {
    // Gracefully skip QR code if URL exceeds QR capacity or fails encoding
  }
}

function drawFooter(ctx: CanvasRenderingContext2D, input: ReplayCardInput): void {
  const t = getStrings(input.locale ?? 'en');
  const dividerY = 1152;
  ctx.beginPath();
  ctx.moveTo(88, dividerY);
  ctx.lineTo(REPLAY_CARD_WIDTH - 88, dividerY);
  ctx.strokeStyle = '#CFC8BA';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2F3A4D';
  ctx.font = 'bold 40px "Space Grotesk", sans-serif';
  ctx.fillText('QUANTUM HERO', 88, 1218);

  ctx.fillStyle = '#596270';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillText(t.replayCard.specimenCard, 88, 1258);

  if (input.shareUrl) {
    const qrSize = 112;
    drawQrCodeMiniature(ctx, input.shareUrl, REPLAY_CARD_WIDTH - 88 - qrSize, 1174, qrSize);
  }
}

/**
 * Renders a 1080×1350 (4:5) light Maquette Épurée Replay Specimen Card onto an offscreen canvas.
 */
export async function renderReplayCardCanvas(input: ReplayCardInput): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas');
  canvas.width = REPLAY_CARD_WIDTH;
  canvas.height = REPLAY_CARD_HEIGHT;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to acquire 2D canvas context for replay card');
  }

  drawBackground(ctx);
  drawElementPlaque(ctx, input);
  drawMinimapAndTrajectory(ctx, input);
  drawTelemetry(ctx, input);
  drawFooter(ctx, input);

  return canvas;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = /data:([^;]+);/.exec(parts[0] ?? '');
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const base64 = parts[1] ?? '';
  const binary = typeof atob === 'function' ? atob(base64) : '';
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Generates a PNG Blob for the 1080×1350 Replay Card.
 */
export async function generateReplayCardBlob(input: ReplayCardInput): Promise<Blob> {
  const canvas = await renderReplayCardCanvas(input);

  if (typeof canvas.toBlob === 'function') {
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((result) => resolve(result), 'image/png');
    });
    if (blob) {
      return blob;
    }
  }

  if (typeof canvas.toDataURL === 'function') {
    const dataUrl = canvas.toDataURL('image/png');
    if (dataUrl) {
      return dataUrlToBlob(dataUrl);
    }
  }

  return new Blob([], { type: 'image/png' });
}

function buildDefaultFilename(level: LevelData): string {
  const safeSymbol = (level.symbol || 'atom').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const safeId = String(level.id || '0')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-');
  return `quantum-hero-${safeSymbol}-${safeId}.png`;
}

/**
 * Generates a PNG File ready for Web Share API or download.
 */
export async function generateReplayCardFile(
  input: ReplayCardInput,
  filename?: string
): Promise<File> {
  const blob = await generateReplayCardBlob(input);
  const resolvedName = filename?.trim() || buildDefaultFilename(input.level);
  return new File([blob], resolvedName, { type: 'image/png' });
}

/**
 * Shares the 1080×1350 Replay Card via Web Share API (with files) when supported,
 * or falls back cleanly to downloading the PNG and copying the share URL to clipboard.
 */
export async function shareReplayCard(
  input: ReplayCardInput,
  options: ShareReplayCardOptions = {}
): Promise<ShareReplayCardResult> {
  const resolvedShareUrl = options.shareUrl ?? input.shareUrl;
  const effectiveInput: ReplayCardInput = {
    ...input,
    shareUrl: resolvedShareUrl
  };

  const cardFile = await generateReplayCardFile(effectiveInput, options.filename);
  const locale = input.locale ?? 'en';
  const t = getStrings(locale);
  const shareText =
    options.text ??
    `QUANTUM HERO — ${input.level.symbol} ${input.level.atom} • ${formatCardTime(input.timeMs)} • ${Math.max(0, Math.round(input.jumps))}${t.replayCard.jumpSuffix} (${getMedalDisplayInfo(input.medal, locale).shortLabel})`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const canShareFiles =
      typeof navigator.canShare === 'function' ? navigator.canShare({ files: [cardFile] }) : true;

    if (canShareFiles) {
      try {
        await navigator.share({
          files: [cardFile],
          title: `${t.menu.title} — ${input.level.symbol} ${input.level.atom}`,
          text: shareText,
          ...(resolvedShareUrl ? { url: resolvedShareUrl } : {})
        });
        return 'shared';
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'cancelled';
        }
        // Otherwise fall back cleanly to desktop download
      }
    }
  }

  // Desktop fallback: trigger PNG download + copy link to clipboard
  if (
    typeof document !== 'undefined' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  ) {
    const objectUrl = URL.createObjectURL(cardFile);
    try {
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = cardFile.name;
      link.rel = 'noopener';
      document.body?.appendChild(link);
      link.click();
      document.body?.removeChild(link);
    } finally {
      if (typeof URL.revokeObjectURL === 'function') {
        const revoke = URL.revokeObjectURL;
        window.setTimeout(() => {
          revoke(objectUrl);
        }, 10_000);
      }
    }
  }

  if (resolvedShareUrl && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(resolvedShareUrl);
    } catch {
      // Clipboard write is best-effort on desktop fallback
    }
  }

  return 'downloaded';
}
