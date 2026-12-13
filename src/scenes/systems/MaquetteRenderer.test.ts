import { describe, expect, it, vi } from 'vitest';
import {
  BUMPER_EDGE,
  BUMPER_FACE,
  BUMPER_SHADOW,
  DANGER_EDGE,
  DANGER_FACE,
  DANGER_SHADOW,
  MAQUETTE_FRAME_HEX,
  PHASE_TRANSITION_DURATION_MS,
  SHADOW_COLOR_STR,
  SHADOW_TINT,
  WALL_KICK_EDGE,
  WALL_KICK_FACE,
  WALL_KICK_SHADOW,
  createArenaBackdropTexture,
  deriveBevelColors,
  drawCrackedTileBlock,
  drawExtrudedBlock,
  drawRecessedCavity,
  drawTwoFacetSpikes,
  drawViewportFrame,
  easeOutCubic,
  hexToHsl,
  hexToNumber,
  numberToHex
} from './MaquetteRenderer';

function makeMockGraphics() {
  return {
    depth: 0,
    scrollFactor: 1,
    setDepth: vi.fn(function (this: { depth: number }, d: number) {
      this.depth = d;
      return this;
    }),
    setScrollFactor: vi.fn(function (this: { scrollFactor: number }, sf: number) {
      this.scrollFactor = sf;
      return this;
    }),
    fillStyle: vi.fn().mockReturnThis(),
    lineStyle: vi.fn().mockReturnThis(),
    fillRect: vi.fn().mockReturnThis(),
    strokeRect: vi.fn().mockReturnThis(),
    fillTriangle: vi.fn().mockReturnThis(),
    lineBetween: vi.fn().mockReturnThis()
  };
}

describe('MaquetteRenderer', () => {
  it('exposes exact Section 3 & 4.1 invariant constants and easeOutCubic curve', () => {
    expect(SHADOW_TINT).toBe(0x262a36);
    expect(SHADOW_COLOR_STR).toContain('rgba(38, 42, 54');
    expect(DANGER_FACE).toBe(0xc94b32);
    expect(DANGER_SHADOW).toBe(0x9e3520);
    expect(DANGER_EDGE).toBe(0xe26a50);
    expect(WALL_KICK_FACE).toBe(0x52c4d6);
    expect(WALL_KICK_SHADOW).toBe(0x379cb0);
    expect(WALL_KICK_EDGE).toBe(0x8ae0ec);
    expect(BUMPER_FACE).toBe(0xd9a13b);
    expect(BUMPER_SHADOW).toBe(0xb07d20);
    expect(BUMPER_EDGE).toBe(0xecc26b);
    expect(MAQUETTE_FRAME_HEX).toBe(0xece7dc);
    expect(PHASE_TRANSITION_DURATION_MS).toBe(110);

    expect(easeOutCubic(-0.5)).toBe(0);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(0.5)).toBeCloseTo(0.875, 5);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(2)).toBe(1);
  });

  it('converts hex colors and derives deterministic 315° bevel planes bounded to [8%, 96%]', () => {
    expect(hexToNumber('#2F3A4D')).toBe(0x2f3a4d);
    expect(hexToNumber('#fff')).toBe(0xffffff);
    expect(numberToHex(0x2f3a4d)).toBe('#2f3a4d');

    const baseL = hexToHsl('#667788').l;
    const bevel = deriveBevelColors('#667788');
    expect(hexToHsl(bevel.topLeftChamfer).l).toBeCloseTo(baseL + 12, 0);
    expect(hexToHsl(bevel.faceTop).l).toBeCloseTo(baseL + 4, 0);
    expect(hexToHsl(bevel.faceBottom).l).toBeCloseTo(baseL - 3, 0);
    expect(hexToHsl(bevel.rightExtrude).l).toBeCloseTo(baseL - 14, 0);
    expect(hexToHsl(bevel.bottomExtrude).l).toBeCloseTo(baseL - 22, 0);

    // Clamping boundaries [8%, 96%]
    const veryDark = deriveBevelColors('#050505');
    expect(hexToHsl(veryDark.bottomExtrude).l).toBeGreaterThanOrEqual(7.5);
    expect(hexToHsl(veryDark.face).l).toBeGreaterThanOrEqual(7.5);

    const veryLight = deriveBevelColors('#fcfcfc');
    expect(hexToHsl(veryLight.topLeftChamfer).l).toBeLessThanOrEqual(96.5);
    expect(hexToHsl(veryLight.face).l).toBeLessThanOrEqual(96.5);
  });

  it('handles createArenaBackdropTexture safely in headless mocks and renders asymmetric AO when canvas exists', () => {
    const headlessScene = { textures: {} } as unknown as Phaser.Scene;
    expect(createArenaBackdropTexture(headlessScene, 'bg-s', 800, 600, '#F3EFE6')).toBeNull();

    const stops: Array<[number, string]> = [];
    const mockGradient = {
      addColorStop: vi.fn((offset: number, color: string) => stops.push([offset, color]))
    };
    const mockCtx = {
      fillStyle: '',
      fillRect: vi.fn(),
      createLinearGradient: vi.fn(() => mockGradient)
    };
    const mockCanvasTex = {
      getContext: vi.fn(() => mockCtx),
      refresh: vi.fn()
    };
    const canvasScene = {
      textures: {
        exists: vi.fn(() => false),
        createCanvas: vi.fn(() => mockCanvasTex)
      }
    } as unknown as Phaser.Scene;

    const key = createArenaBackdropTexture(canvasScene, 'bg-s', 390, 844, '#F3EFE6');
    expect(key).toBe('bg-s');
    expect(mockCtx.createLinearGradient).toHaveBeenCalledTimes(4);
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 390, 844);
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 843, 390, 1);
    expect(mockCtx.fillRect).toHaveBeenCalledWith(389, 0, 1, 844);
    expect(stops.some(([, c]) => c === 'rgba(38, 42, 54, 0.14)')).toBe(true);
    expect(stops.some(([, c]) => c === 'rgba(38, 42, 54, 0.05)')).toBe(true);
    expect(mockCanvasTex.refresh).toHaveBeenCalledTimes(1);
  });

  it('draws the outer maquette frame at depth 90 and scrollFactor 0', () => {
    const g = makeMockGraphics();
    drawViewportFrame(g as unknown as Phaser.GameObjects.Graphics, 390, 844, 12);

    expect(g.depth).toBe(90);
    expect(g.scrollFactor).toBe(0);
    expect(g.fillStyle).toHaveBeenCalledWith(MAQUETTE_FRAME_HEX, 1);
    expect(g.fillRect).toHaveBeenCalledWith(0, 0, 390, 12);
    expect(g.fillRect).toHaveBeenCalledWith(0, 832, 390, 12);
    expect(g.strokeRect).toHaveBeenCalledWith(12, 12, 366, 820);
  });

  it('renders smooth extruded Z3 blocks for solid, Phase-A, Phase-B, and Wall-Kick without black or additive glow', () => {
    const gPhaseA = makeMockGraphics();
    drawExtrudedBlock(gPhaseA as unknown as Phaser.GameObjects.Graphics, {
      x: 100,
      y: 200,
      width: 120,
      height: 24,
      frontHex: '#2F3A4D',
      extrude: 1,
      phase: 'cyan'
    });
    expect(gPhaseA.fillTriangle).toHaveBeenCalled();
    expect(gPhaseA.fillStyle).toHaveBeenCalledWith(WALL_KICK_FACE, 1);
    expect(gPhaseA.fillStyle).not.toHaveBeenCalledWith(0x000000, expect.anything());
    expect(gPhaseA.fillStyle).not.toHaveBeenCalledWith(0x050814, expect.anything());

    const gPhaseB = makeMockGraphics();
    drawExtrudedBlock(gPhaseB as unknown as Phaser.GameObjects.Graphics, {
      x: 100,
      y: 200,
      width: 120,
      height: 24,
      frontHex: '#2F3A4D',
      extrude: 1,
      phase: 'magenta'
    });
    expect(gPhaseB.fillStyle).toHaveBeenCalledWith(WALL_KICK_SHADOW, 1);

    const gWall = makeMockGraphics();
    drawExtrudedBlock(gWall as unknown as Phaser.GameObjects.Graphics, {
      x: 20,
      y: 100,
      width: 20,
      height: 140,
      frontHex: '#2F3A4D',
      isWallKick: true
    });
    expect(gWall.fillStyle).toHaveBeenCalledWith(WALL_KICK_FACE, 0.18);
    expect(gWall.fillStyle).toHaveBeenCalledWith(WALL_KICK_EDGE, 0.95);
  });

  it('renders recessed Z2 cavities, 2-facet terracotta spikes, and geometric cracked tiles', () => {
    const gCav = makeMockGraphics();
    drawRecessedCavity(gCav as unknown as Phaser.GameObjects.Graphics, 50, 80, 100, 20, '#D9E5E8');
    expect(gCav.fillStyle).toHaveBeenCalledWith(0xd9e5e8, 0.94);
    expect(gCav.fillStyle).toHaveBeenCalledWith(SHADOW_TINT, 0.16);
    expect(gCav.lineStyle).toHaveBeenCalledWith(1, 0xffffff, 0.72);

    for (const orientation of ['up', 'down', 'left', 'right'] as const) {
      const gSpike = makeMockGraphics();
      drawTwoFacetSpikes(
        gSpike as unknown as Phaser.GameObjects.Graphics,
        10,
        20,
        64,
        20,
        orientation
      );
      expect(gSpike.fillStyle).toHaveBeenCalledWith(DANGER_EDGE, 1);
      expect(gSpike.fillStyle).toHaveBeenCalledWith(DANGER_SHADOW, 1);
      expect(gSpike.lineStyle).toHaveBeenCalledWith(1, DANGER_FACE, 0.85);
      // Neutral shadow only (no terracotta base rectangle)
      expect(gSpike.fillStyle).not.toHaveBeenCalledWith(DANGER_FACE, expect.anything());
    }

    const gCrack = makeMockGraphics();
    drawCrackedTileBlock(
      gCrack as unknown as Phaser.GameObjects.Graphics,
      100,
      200,
      120,
      20,
      '#D9D4C8'
    );
    expect(gCrack.lineStyle).toHaveBeenCalledWith(1.5, BUMPER_FACE, 0.95);
    expect(gCrack.strokeRect).toHaveBeenCalled();
  });
});
