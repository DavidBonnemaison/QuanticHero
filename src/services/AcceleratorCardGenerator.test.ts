import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildAcceleratorShareText,
  generateAcceleratorCard,
  renderAcceleratorCardCanvas,
  shareAcceleratorCard
} from './AcceleratorCardGenerator';
import { REPLAY_CARD_HEIGHT, REPLAY_CARD_WIDTH } from './ReplayCardGenerator';

function createMockCtx() {
  return {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 12 }))
  };
}

describe('AcceleratorCardGenerator', () => {
  let mockCtx: ReturnType<typeof createMockCtx>;
  let origGetContext: typeof HTMLCanvasElement.prototype.getContext;
  let origToBlob: typeof HTMLCanvasElement.prototype.toBlob;

  beforeEach(() => {
    mockCtx = createMockCtx();
    origGetContext = HTMLCanvasElement.prototype.getContext;
    origToBlob = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.getContext = vi.fn(
      () => mockCtx as unknown as CanvasRenderingContext2D
    ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.toBlob = vi.fn((cb: BlobCallback) => {
      cb(new Blob(['png'], { type: 'image/png' }));
    });
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = origGetContext;
    HTMLCanvasElement.prototype.toBlob = origToBlob;
    vi.restoreAllMocks();
  });

  it('builds localized FR and EN share summaries without ASCII brackets', () => {
    const fr = buildAcceleratorShareText({
      maxZ: 26,
      roomsCleared: 14,
      totalTimeMs: 92400,
      mutations: ['hyper_spin', 'phase_dash'],
      locale: 'fr'
    });
    expect(fr).toContain('ACCÉLÉRATEUR');
    expect(fr).toContain('Z = 26');
    expect(fr).toContain('SALLES: 14');
    expect(fr).not.toContain('[SYN]');
    expect(fr).not.toContain('[>>]');

    const en = buildAcceleratorShareText({
      maxZ: 14,
      roomsCleared: 9,
      totalTimeMs: 54120,
      mutations: [],
      locale: 'en'
    });
    expect(en).toContain('PARTICLE ACCELERATOR');
    expect(en).toContain('MUTATIONS: NONE');
  });

  it('renders a 1080x1350 lithograph card with vector glyphs and wrapped synergies', async () => {
    const canvas = await renderAcceleratorCardCanvas({
      maxZ: 26,
      roomsCleared: 12,
      totalTimeMs: 65120,
      mutations: [
        'hyper_spin',
        'phase_dash',
        'broglie_wake',
        'phonon_rebound',
        'double_quantum',
        'particle_magnet'
      ],
      isNewRecord: true,
      locale: 'fr'
    });
    expect(canvas?.width).toBe(REPLAY_CARD_WIDTH);
    expect(canvas?.height).toBe(REPLAY_CARD_HEIGHT);

    const texts = mockCtx.fillText.mock.calls.map((c) => String(c[0]));
    expect(texts).toContain('ACCÉLÉRATEUR DE PARTICULES');
    expect(texts).toContain('NOUVEAU RECORD');
    expect(texts).toContain('Z = 26');
    expect(texts).toContain('QUANTICHERO');
    expect(texts).toContain('ARCHIVE ACCÉLÉRATEUR');
    expect(texts.some((t) => t.includes('[SYN]'))).toBe(false);
    expect(texts.some((t) => t.includes('[>>]'))).toBe(false);
    expect(mockCtx.translate).toHaveBeenCalled();
  });

  it('returns cancelled on Web Share AbortError, shared on success, and downloaded on fallback', async () => {
    const sampleInput = {
      maxZ: 10,
      roomsCleared: 5,
      totalTimeMs: 32000,
      mutations: ['hyper_spin'],
      locale: 'en' as const
    };
    const blob = await generateAcceleratorCard(sampleInput);
    expect(blob).toBeInstanceOf(Blob);

    const abortErr = new Error('cancelled');
    abortErr.name = 'AbortError';
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: vi.fn().mockRejectedValue(abortErr)
    });
    Object.defineProperty(navigator, 'canShare', {
      configurable: true,
      value: vi.fn().mockReturnValue(true)
    });
    expect(await shareAcceleratorCard(sampleInput)).toBe('cancelled');

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined)
    });
    expect(await shareAcceleratorCard(sampleInput)).toBe('shared');

    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: undefined
    });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:acc'),
      revokeObjectURL: vi.fn()
    });
    expect(await shareAcceleratorCard(sampleInput)).toBe('downloaded');
    expect(clickSpy).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
