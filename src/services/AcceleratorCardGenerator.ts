import { drawMutationGlyphCanvas } from '../components/MutationGlyph';
import { getCalibratedSpectralLines } from '../data/spectroscopy';
import { type Locale, getStrings } from '../i18n/strings';
import {
  type AcceleratorElementInfo,
  resolveAcceleratorElement
} from '../roguelite/AcceleratorRunManager';
import { detectActiveSynergies, getMutationById } from '../roguelite/mutations';
import {
  REPLAY_CARD_HEIGHT,
  REPLAY_CARD_WIDTH,
  type ShareReplayCardResult,
  formatCardTime
} from './ReplayCardGenerator';

export interface AcceleratorCardInput {
  maxZ: number;
  roomsCleared: number;
  totalTimeMs: number;
  mutations: string[];
  isNewRecord?: boolean;
  locale?: Locale;
}

function drawChamferRect(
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

function drawLithographBackground(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#F3EFE6';
  ctx.fillRect(0, 0, REPLAY_CARD_WIDTH, REPLAY_CARD_HEIGHT);

  // Subtle deterministic paper grain flecks
  ctx.fillStyle = 'rgba(38, 42, 54, 0.03)';
  for (let i = 0; i < 420; i++) {
    const gx = (i * 197 + 43) % REPLAY_CARD_WIDTH;
    const gy = (i * 311 + 89) % REPLAY_CARD_HEIGHT;
    ctx.fillRect(gx, gy, i % 3 === 0 ? 2 : 1, 1.5);
  }

  // Double architectural lithograph border
  ctx.strokeStyle = '#2F3A4D';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, REPLAY_CARD_WIDTH - 72, REPLAY_CARD_HEIGHT - 72);
  ctx.strokeStyle = '#DDD6C8';
  ctx.lineWidth = 2;
  ctx.strokeRect(50, 50, REPLAY_CARD_WIDTH - 100, REPLAY_CARD_HEIGHT - 100);

  // Brass corner registration marks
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

  // Soft orbital watermark
  const centerX = REPLAY_CARD_WIDTH / 2;
  const centerY = 760;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(centerX, centerY, 150 + i * 85, 0, Math.PI * 2);
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(38, 42, 54, 0.05)' : 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

export function buildAcceleratorShareText(input: AcceleratorCardInput): string {
  const el: AcceleratorElementInfo = resolveAcceleratorElement(input.maxZ);
  const formattedTime = formatCardTime(input.totalTimeMs);
  const locale = input.locale ?? 'en';
  const mutNames = input.mutations
    .map((id) => {
      const m = getMutationById(id);
      if (!m) return id;
      return locale === 'fr' ? m.nameFr : m.nameEn;
    })
    .slice(0, 8);
  const synergies = detectActiveSynergies(input.mutations).map((s) =>
    locale === 'fr' ? s.nameFr : s.nameEn
  );

  const lines =
    locale === 'fr'
      ? [
          'QUANTICHERO · ACCÉLÉRATEUR DE PARTICULES',
          `Z = ${el.z} (${el.symbol} - ${el.name}) | SALLES: ${input.roomsCleared} | TEMPS: ${formattedTime}`,
          mutNames.length > 0 ? `MUTATIONS: ${mutNames.join(', ')}` : 'MUTATIONS: AUCUNE',
          ...(synergies.length > 0 ? [`SYNERGIES: ${synergies.join(', ')}`] : [])
        ]
      : [
          'QUANTICHERO · PARTICLE ACCELERATOR',
          `Z = ${el.z} (${el.symbol} - ${el.name}) | ROOMS: ${input.roomsCleared} | TIME: ${formattedTime}`,
          mutNames.length > 0 ? `MUTATIONS: ${mutNames.join(', ')}` : 'MUTATIONS: NONE',
          ...(synergies.length > 0 ? [`SYNERGIES: ${synergies.join(', ')}`] : [])
        ];

  return lines.join('\n');
}

export async function renderAcceleratorCardCanvas(
  input: AcceleratorCardInput
): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = REPLAY_CARD_WIDTH;
  canvas.height = REPLAY_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const el = resolveAcceleratorElement(input.maxZ);
  const locale = input.locale ?? 'en';
  const t = getStrings(locale);

  drawLithographBackground(ctx);

  // Header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 30px "Space Grotesk", sans-serif';
  ctx.fillText(
    locale === 'fr' ? 'ACCÉLÉRATEUR DE PARTICULES' : 'PARTICLE ACCELERATOR',
    REPLAY_CARD_WIDTH / 2,
    112
  );

  if (input.isNewRecord) {
    drawChamferRect(ctx, REPLAY_CARD_WIDTH / 2 - 140, 146, 280, 42, 4);
    ctx.fillStyle = '#D9A13B';
    ctx.fill();
    ctx.strokeStyle = '#2F3A4D';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#1F2733';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(locale === 'fr' ? 'NOUVEAU RECORD' : 'NEW RECORD', REPLAY_CARD_WIDTH / 2, 167);
  }

  // Element emblem plaque
  const plaqueX = 88;
  const plaqueY = 216;
  const plaqueW = REPLAY_CARD_WIDTH - 176;
  const plaqueH = 248;

  ctx.fillStyle = 'rgba(38, 42, 54, 0.14)';
  ctx.fillRect(plaqueX + 6, plaqueY + 8, plaqueW, plaqueH);
  drawChamferRect(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 8);
  ctx.fillStyle = '#F6F3EC';
  ctx.fill();
  ctx.strokeStyle = '#DDD6C8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Dark slate Z tile
  ctx.fillStyle = '#2F3A4D';
  ctx.fillRect(plaqueX + 34, plaqueY + 34, 180, 180);
  ctx.fillStyle = '#D9A13B';
  ctx.fillRect(plaqueX + 34, plaqueY + 34, 180, 11);

  ctx.fillStyle = '#F6F3EC';
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px "Space Grotesk", sans-serif';
  ctx.fillText(el.symbol, plaqueX + 124, plaqueY + 128);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#596270';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText(`Z = ${el.z}`, plaqueX + 248, plaqueY + 84);

  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 50px "Space Grotesk", sans-serif';
  ctx.fillText(el.name.toUpperCase(), plaqueX + 248, plaqueY + 148, plaqueW - 280);

  // Calibrated spectral emission ruler bar
  const rulerY = 486;
  const rulerH = 20;
  ctx.fillStyle = '#E4DFD4';
  ctx.fillRect(plaqueX, rulerY, plaqueW, rulerH);
  ctx.strokeStyle = '#CFC8BA';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(plaqueX, rulerY, plaqueW, rulerH);

  const lines = getCalibratedSpectralLines(el.z);
  for (const line of lines) {
    const lx = plaqueX + 10 + line.position * (plaqueW - 20);
    ctx.fillStyle = line.color;
    ctx.fillRect(lx - 2.5, rulerY + 2, 5, rulerH - 4);
  }

  // Two recessed telemetry cards
  const statY = 532;
  const statH = 152;
  const gap = 28;
  const statW = (plaqueW - gap) / 2;

  for (let i = 0; i < 2; i++) {
    const sx = plaqueX + i * (statW + gap);
    ctx.fillStyle = '#E4DFD4';
    ctx.fillRect(sx, statY, statW, statH);
    ctx.strokeStyle = '#CFC8BA';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx, statY, statW, statH);
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#596270';
  ctx.font = 'bold 22px "Inter", sans-serif';
  ctx.fillText(locale === 'fr' ? 'SALLES FRANCHIES' : 'ROOMS CLEARED', plaqueX + 34, statY + 44);
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 62px "JetBrains Mono", monospace';
  ctx.fillText(String(input.roomsCleared), plaqueX + 34, statY + 104);

  const timeX = plaqueX + statW + gap;
  ctx.fillStyle = '#596270';
  ctx.font = 'bold 22px "Inter", sans-serif';
  ctx.fillText(locale === 'fr' ? 'TEMPS TOTAL' : 'TOTAL TIME', timeX + 34, statY + 44);
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 50px "JetBrains Mono", monospace';
  ctx.fillText(formatCardTime(input.totalTimeMs), timeX + 34, statY + 104);

  // Mutations tray with vector engraved glyphs (zero ASCII brackets)
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 24px "Space Grotesk", sans-serif';
  ctx.fillText(
    locale === 'fr'
      ? `MUTATIONS ACTIVES (${input.mutations.length})`
      : `ACTIVE MUTATIONS (${input.mutations.length})`,
    plaqueX,
    732
  );

  const uniqueMutIds = Array.from(new Set(input.mutations)).slice(0, 8);
  let chipX = plaqueX;
  let chipY = 766;
  for (const id of uniqueMutIds) {
    const def = getMutationById(id);
    const label = def ? (locale === 'fr' ? def.nameFr : def.nameEn) : id;
    ctx.font = 'bold 21px "Inter", sans-serif';
    const textW = typeof ctx.measureText === 'function' ? ctx.measureText(label).width : 150;
    const chipW = Math.min(430, textW + 62);
    if (chipX + chipW > plaqueX + plaqueW) {
      chipX = plaqueX;
      chipY += 54;
    }
    drawChamferRect(ctx, chipX, chipY, chipW, 44, 4);
    ctx.fillStyle = '#F6F3EC';
    ctx.fill();
    ctx.strokeStyle = '#2F3A4D';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    drawMutationGlyphCanvas(ctx, id, chipX + 24, chipY + 22, 22, '#2F3A4D');

    ctx.fillStyle = '#1F2733';
    ctx.fillText(label, chipX + 44, chipY + 23, chipW - 56);
    chipX += chipW + 14;
  }

  // Wrapped synergies pills with vector crest
  const synergies = detectActiveSynergies(input.mutations);
  if (synergies.length > 0) {
    let synX = plaqueX;
    let synY = Math.max(958, chipY + 66);
    ctx.fillStyle = '#7C5210';
    ctx.font = 'bold 19px "JetBrains Mono", monospace';
    ctx.fillText(locale === 'fr' ? 'SYNERGIES' : 'SYNERGIES', plaqueX, synY - 24);
    for (const s of synergies) {
      const label = locale === 'fr' ? s.nameFr : s.nameEn;
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      const textW = typeof ctx.measureText === 'function' ? ctx.measureText(label).width : 160;
      const pillW = Math.min(plaqueW, textW + 60);
      if (synX + pillW > plaqueX + plaqueW) {
        synX = plaqueX;
        synY += 52;
      }
      if (synY + 42 > 1134) break;
      drawChamferRect(ctx, synX, synY, pillW, 42, 4);
      ctx.fillStyle = '#F3E4C3';
      ctx.fill();
      ctx.strokeStyle = '#D9A13B';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      drawMutationGlyphCanvas(ctx, 'synergy', synX + 22, synY + 21, 20, '#7C5210');

      ctx.fillStyle = '#7C5210';
      ctx.fillText(label, synX + 42, synY + 22, pillW - 54);
      synX += pillW + 12;
    }
  }

  // Footer
  ctx.beginPath();
  ctx.moveTo(88, 1152);
  ctx.lineTo(REPLAY_CARD_WIDTH - 88, 1152);
  ctx.strokeStyle = '#CFC8BA';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#2F3A4D';
  ctx.font = 'bold 40px "Space Grotesk", sans-serif';
  ctx.fillText('QUANTICHERO', 88, 1218);
  ctx.fillStyle = '#596270';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillText(t.replayCard.acceleratorRecord, 88, 1258);

  return canvas;
}

export async function generateAcceleratorCard(input: AcceleratorCardInput): Promise<Blob | null> {
  const canvas = await renderAcceleratorCardCanvas(input);
  if (!canvas) return null;

  return new Promise((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } else {
      resolve(null);
    }
  });
}

/**
 * Shares the Accelerator lithograph card via Web Share API (PNG File) when supported,
 * returns 'cancelled' on AbortError, or falls back to PNG download.
 */
export async function shareAcceleratorCard(
  input: AcceleratorCardInput
): Promise<ShareReplayCardResult> {
  const blob = await generateAcceleratorCard(input);
  if (!blob) return 'downloaded';

  const el = resolveAcceleratorElement(input.maxZ);
  const filename = `quantichero-accelerator-z${el.z}.png`;
  const file = new File([blob], filename, { type: 'image/png' });
  const text = buildAcceleratorShareText(input);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    const canShareFiles =
      typeof navigator.canShare === 'function' ? navigator.canShare({ files: [file] }) : true;

    if (canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title:
            input.locale === 'fr'
              ? `Quantum Hero — Accélérateur Z=${el.z}`
              : `Quantum Hero — Accelerator Z=${el.z}`,
          text
        });
        return 'shared';
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return 'cancelled';
        }
      }
    }
  }

  if (
    typeof document !== 'undefined' &&
    typeof URL !== 'undefined' &&
    typeof URL.createObjectURL === 'function'
  ) {
    const url = URL.createObjectURL(blob);
    try {
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.rel = 'noopener';
      document.body?.appendChild(anchor);
      anchor.click();
      document.body?.removeChild(anchor);
    } finally {
      if (typeof URL.revokeObjectURL === 'function') {
        const revoke = URL.revokeObjectURL;
        window.setTimeout(() => {
          revoke(url);
        }, 10_000);
      }
    }
  }

  return 'downloaded';
}
