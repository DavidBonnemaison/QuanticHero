import type { Locale } from '../i18n/strings';
import {
  type AcceleratorElementInfo,
  resolveAcceleratorElement
} from '../roguelite/AcceleratorRunManager';
import { detectActiveSynergies, getMutationById } from '../roguelite/mutations';
import { REPLAY_CARD_HEIGHT, REPLAY_CARD_WIDTH, formatCardTime } from './ReplayCardGenerator';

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
          'QUANTUM HERO // ACCELERATEUR DE PARTICULES',
          `Z = ${el.z} (${el.symbol} - ${el.name}) | SALLES: ${input.roomsCleared} | TEMPS: ${formattedTime}`,
          mutNames.length > 0 ? `MUTATIONS: ${mutNames.join(', ')}` : 'MUTATIONS: AUCUNE',
          ...(synergies.length > 0 ? [`SYNERGIES: ${synergies.join(', ')}`] : [])
        ]
      : [
          'QUANTUM HERO // PARTICLE ACCELERATOR',
          `Z = ${el.z} (${el.symbol} - ${el.name}) | ROOMS: ${input.roomsCleared} | TIME: ${formattedTime}`,
          mutNames.length > 0 ? `MUTATIONS: ${mutNames.join(', ')}` : 'MUTATIONS: NONE',
          ...(synergies.length > 0 ? [`SYNERGIES: ${synergies.join(', ')}`] : [])
        ];

  return lines.join('\n');
}

export async function generateAcceleratorCard(input: AcceleratorCardInput): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = REPLAY_CARD_WIDTH;
  canvas.height = REPLAY_CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const el = resolveAcceleratorElement(input.maxZ);
  const locale = input.locale ?? 'en';

  // Alabaster museum specimen background (1080×1350)
  ctx.fillStyle = '#F3EFE6';
  ctx.fillRect(0, 0, REPLAY_CARD_WIDTH, REPLAY_CARD_HEIGHT);

  ctx.strokeStyle = '#2F3A4D';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, REPLAY_CARD_WIDTH - 72, REPLAY_CARD_HEIGHT - 72);
  ctx.strokeStyle = '#DDD6C8';
  ctx.lineWidth = 2;
  ctx.strokeRect(50, 50, REPLAY_CARD_WIDTH - 100, REPLAY_CARD_HEIGHT - 100);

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
  const plaqueY = 224;
  const plaqueW = REPLAY_CARD_WIDTH - 176;
  const plaqueH = 260;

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
  ctx.fillRect(plaqueX + 36, plaqueY + 36, 188, 188);
  ctx.fillStyle = '#D9A13B';
  ctx.fillRect(plaqueX + 36, plaqueY + 36, 188, 12);

  ctx.fillStyle = '#F6F3EC';
  ctx.textAlign = 'center';
  ctx.font = 'bold 88px "Space Grotesk", sans-serif';
  ctx.fillText(el.symbol, plaqueX + 130, plaqueY + 134);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#596270';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.fillText(`Z = ${el.z}`, plaqueX + 260, plaqueY + 88);

  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 52px "Space Grotesk", sans-serif';
  ctx.fillText(el.name.toUpperCase(), plaqueX + 260, plaqueY + 152);

  // Two recessed telemetry cards
  const statY = 530;
  const statH = 160;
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
  ctx.fillText(locale === 'fr' ? 'SALLES FRANCHIES' : 'ROOMS CLEARED', plaqueX + 34, statY + 46);
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 64px "JetBrains Mono", monospace';
  ctx.fillText(String(input.roomsCleared), plaqueX + 34, statY + 108);

  const timeX = plaqueX + statW + gap;
  ctx.fillStyle = '#596270';
  ctx.font = 'bold 22px "Inter", sans-serif';
  ctx.fillText(locale === 'fr' ? 'TEMPS TOTAL' : 'TOTAL TIME', timeX + 34, statY + 46);
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 52px "JetBrains Mono", monospace';
  ctx.fillText(formatCardTime(input.totalTimeMs), timeX + 34, statY + 108);

  // Mutations tray
  ctx.fillStyle = '#1F2733';
  ctx.font = 'bold 24px "Space Grotesk", sans-serif';
  ctx.fillText(
    locale === 'fr'
      ? `MUTATIONS ACTIVES (${input.mutations.length})`
      : `ACTIVE MUTATIONS (${input.mutations.length})`,
    plaqueX,
    746
  );

  const uniqueMutIds = Array.from(new Set(input.mutations)).slice(0, 8);
  let chipX = plaqueX;
  let chipY = 782;
  for (const id of uniqueMutIds) {
    const def = getMutationById(id);
    const label = def ? `${def.icon} ${locale === 'fr' ? def.nameFr : def.nameEn}` : id;
    ctx.font = 'bold 22px "Inter", sans-serif';
    const textW = typeof ctx.measureText === 'function' ? ctx.measureText(label).width : 160;
    const chipW = Math.min(420, textW + 34);
    if (chipX + chipW > plaqueX + plaqueW) {
      chipX = plaqueX;
      chipY += 56;
    }
    drawChamferRect(ctx, chipX, chipY, chipW, 44, 4);
    ctx.fillStyle = '#E7E2D7';
    ctx.fill();
    ctx.strokeStyle = '#2F3A4D';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#1F2733';
    ctx.fillText(label, chipX + 16, chipY + 23);
    chipX += chipW + 14;
  }

  // Synergies row
  const synergies = detectActiveSynergies(input.mutations);
  if (synergies.length > 0) {
    ctx.fillStyle = '#B07D20';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    const synText = synergies
      .map((s) => `[SYN] ${locale === 'fr' ? s.nameFr : s.nameEn}`)
      .join('   ');
    ctx.fillText(synText, plaqueX, 1020);
  }

  // Footer
  ctx.beginPath();
  ctx.moveTo(88, 1152);
  ctx.lineTo(REPLAY_CARD_WIDTH - 88, 1152);
  ctx.strokeStyle = '#CFC8BA';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#2F3A4D';
  ctx.font = 'bold 40px "Space Grotesk", sans-serif';
  ctx.fillText('QUANTUM HERO', 88, 1218);
  ctx.fillStyle = '#596270';
  ctx.font = 'bold 20px "JetBrains Mono", monospace';
  ctx.fillText('ACCELERATOR RUN RECORD', 88, 1258);

  return new Promise((resolve) => {
    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => resolve(blob), 'image/png');
    } else {
      resolve(null);
    }
  });
}
