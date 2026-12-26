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
  computeWallKickInlayRects,
  createArenaBackdropTexture,
  createExtrudedBlockTexture,
  createRecessedCavityTexture,
  createSoftShadowDiscTexture,
  createViewportAoTexture,
  deriveBevelColors,
  drawCrackedTileBlock,
  drawExtrudedBlock,
  drawRecessedCavity,
  drawStudioBackdrop,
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

  it('converts hex colors and enforces strict lightness floor L >= 16% across derived bevel planes', () => {
    expect(hexToNumber('#2F3A4D')).toBe(0x2f3a4d);
    expect(hexToNumber('#fff')).toBe(0xffffff);
    expect(numberToHex(0x2f3a4d)).toBe('#2f3a4d');

    const baseL = hexToHsl('#667788').l;
    const bevel = deriveBevelColors('#667788');
    expect(hexToHsl(bevel.topLeftChamfer).l).toBeCloseTo(baseL + 14, 0);
    expect(hexToHsl(bevel.faceTop).l).toBeCloseTo(baseL + 5, 0);
    expect(hexToHsl(bevel.faceBottom).l).toBeCloseTo(baseL - 4, 0);
    expect(hexToHsl(bevel.rightExtrude).l).toBeCloseTo(baseL - 14, 0);
    expect(hexToHsl(bevel.bottomExtrude).l).toBeCloseTo(baseL - 22, 0);

    // Clamping boundaries [16%, 96%] — never pure black extrusions even on #2F3A4D / #3D3A4B / #050505
    const veryDark = deriveBevelColors('#050505');
    expect(hexToHsl(veryDark.bottomExtrude).l).toBeGreaterThanOrEqual(15.5);
    expect(hexToHsl(veryDark.rightExtrude).l).toBeGreaterThanOrEqual(15.5);
    expect(hexToHsl(veryDark.face).l).toBeGreaterThanOrEqual(15.5);

    const lithiumBevel = deriveBevelColors('#3D3A4B');
    expect(hexToHsl(lithiumBevel.bottomExtrude).l).toBeGreaterThanOrEqual(15.5);
    expect(hexToHsl(lithiumBevel.rightExtrude).l).toBeGreaterThan(
      hexToHsl(lithiumBevel.bottomExtrude).l
    );

    const veryLight = deriveBevelColors('#fcfcfc');
    expect(hexToHsl(veryLight.topLeftChamfer).l).toBeLessThanOrEqual(96.5);
    expect(hexToHsl(veryLight.face).l).toBeLessThanOrEqual(96.5);
  });

  it('computes architectural wall-kick inlays keeping dark top/bottom caps and >=40% center core on narrow pillars', () => {
    const narrowBoth = computeWallKickInlayRects(22, 380, 'both');
    expect(narrowBoth).toHaveLength(2);
    expect(narrowBoth[0].y).toBe(8);
    const coreWidth = 22 - (narrowBoth[0].width + narrowBoth[1].width);
    expect(coreWidth / 22).toBeGreaterThanOrEqual(0.4);
    expect(narrowBoth[0].width).toBeGreaterThanOrEqual(4);
    expect(narrowBoth[0].width).toBeLessThanOrEqual(6);

    const leftWallOnlyRight = computeWallKickInlayRects(24, 300, 'right');
    expect(leftWallOnlyRight).toHaveLength(1);
    expect(leftWallOnlyRight[0].side).toBe('right');
    expect(leftWallOnlyRight[0].width).toBeGreaterThanOrEqual(6);
    expect(leftWallOnlyRight[0].width).toBeLessThanOrEqual(8);
  });

  it('creates cached CanvasTextures for extruded blocks, plasma, wall-kick, cavities, and viewport AO safely', () => {
    const headlessScene = { textures: {} } as unknown as Phaser.Scene;
    expect(createArenaBackdropTexture(headlessScene, 'bg-s', 800, 600, '#F3EFE6')).toBeNull();
    expect(
      createExtrudedBlockTexture(headlessScene, { width: 100, height: 24, frontHex: '#3D3A4B' })
    ).toBeNull();

    const makeMockCanvasScene = () => {
      const createdKeys = new Set<string>();
      const contexts: Array<Record<string, unknown>> = [];
      const mockScene = {
        textures: {
          exists: vi.fn((k: string) => createdKeys.has(k)),
          remove: vi.fn((k: string) => createdKeys.delete(k)),
          createCanvas: vi.fn((key: string) => {
            createdKeys.add(key);
            const stops: Array<[number, string]> = [];
            const mockCtx = {
              fillStyle: '',
              strokeStyle: '',
              shadowColor: '',
              shadowBlur: 0,
              shadowOffsetX: 0,
              shadowOffsetY: 0,
              globalAlpha: 1,
              lineWidth: 1,
              setTransform: vi.fn(),
              clearRect: vi.fn(),
              scale: vi.fn(),
              save: vi.fn(),
              restore: vi.fn(),
              beginPath: vi.fn(),
              moveTo: vi.fn(),
              lineTo: vi.fn(),
              closePath: vi.fn(),
              rect: vi.fn(),
              clip: vi.fn(),
              fill: vi.fn(),
              stroke: vi.fn(),
              fillRect: vi.fn(),
              strokeRect: vi.fn(),
              createLinearGradient: vi.fn(() => ({
                addColorStop: vi.fn((o: number, c: string) => stops.push([o, c]))
              })),
              _stops: stops
            };
            contexts.push(mockCtx);
            return {
              getContext: vi.fn(() => mockCtx),
              refresh: vi.fn()
            };
          })
        }
      } as unknown as Phaser.Scene;
      return { mockScene, contexts };
    };

    const { mockScene, contexts } = makeMockCanvasScene();
    const key = createArenaBackdropTexture(mockScene, 'bg-s', 390, 844, '#F3EFE6');
    expect(key).toBe('bg-s');

    const plasmaTex = createExtrudedBlockTexture(mockScene, {
      width: 160,
      height: 24,
      frontHex: '#D9A13B',
      matterState: 'plasma'
    });
    expect(plasmaTex).not.toBeNull();
    expect(contexts[contexts.length - 1].createLinearGradient).toHaveBeenCalled();

    const cavTex = createRecessedCavityTexture(mockScene, 120, 22, '#D9E5E8');
    expect(cavTex).not.toBeNull();

    const aoKey = createViewportAoTexture(mockScene, 'ao_test', 390, 844, 12, 44);
    expect(aoKey).toBe('ao_test');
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
    expect(mockCtx.createLinearGradient).toHaveBeenCalledTimes(6);
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 0, 390, 844);
    expect(mockCtx.fillRect).toHaveBeenCalledWith(0, 842, 390, 2);
    expect(mockCtx.fillRect).toHaveBeenCalledWith(388, 0, 2, 844);
    expect(stops.some(([, c]) => c === 'rgba(38, 42, 54, 0.22)')).toBe(true);
    expect(stops.some(([, c]) => c === 'rgba(38, 42, 54, 0.17)')).toBe(true);
    expect(stops.some(([, c]) => c === 'rgba(38, 42, 54, 0.07)')).toBe(true);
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
    expect(gPhaseB.fillStyle).toHaveBeenCalledWith(0xe8a8e6, 1);

    const gWall = makeMockGraphics();
    drawExtrudedBlock(gWall as unknown as Phaser.GameObjects.Graphics, {
      x: 20,
      y: 100,
      width: 22,
      height: 140,
      frontHex: '#3D3A4B',
      isWallKick: true,
      wallKickSides: 'both'
    });
    expect(gWall.fillStyle).toHaveBeenCalledWith(0x3d3a4b, 1);
    expect(gWall.fillStyle).toHaveBeenCalledWith(WALL_KICK_FACE, 0.18);
    expect(gWall.fillStyle).toHaveBeenCalledWith(WALL_KICK_EDGE, 0.95);
  });

  it('renders recessed Z2 cavities with phase brackets, studio backdrop bands, 2-facet terracotta spikes, and geometric cracked tiles', () => {
    const gBg = makeMockGraphics();
    drawStudioBackdrop(
      gBg as unknown as Phaser.GameObjects.Graphics,
      800,
      600,
      '#EFE0DC',
      '#EADAD6',
      '#DFCDC8'
    );
    expect(gBg.fillStyle).toHaveBeenCalledWith(0xefe0dc, 1);
    expect(gBg.fillStyle).toHaveBeenCalledWith(0xeadad6, 1);
    expect(gBg.fillStyle).toHaveBeenCalledWith(0xdfcdc8, 1);

    const gCav = makeMockGraphics();
    drawRecessedCavity(gCav as unknown as Phaser.GameObjects.Graphics, 50, 80, 100, 20, '#D9E5E8');
    expect(gCav.fillStyle).toHaveBeenCalledWith(0xd9e5e8, 0.94);
    expect(gCav.fillStyle).toHaveBeenCalledWith(SHADOW_TINT, 0.16);
    expect(gCav.lineStyle).toHaveBeenCalledWith(1, 0xffffff, 0.72);

    const gCavCyan = makeMockGraphics();
    drawRecessedCavity(
      gCavCyan as unknown as Phaser.GameObjects.Graphics,
      50,
      80,
      100,
      20,
      '#BEE5EE',
      'cyan'
    );
    expect(gCavCyan.fillStyle).toHaveBeenCalledWith(0x1c8ea6, 0.42);

    const gCavMagenta = makeMockGraphics();
    drawRecessedCavity(
      gCavMagenta as unknown as Phaser.GameObjects.Graphics,
      50,
      80,
      100,
      20,
      '#E5C8E8',
      'magenta'
    );
    expect(gCavMagenta.fillStyle).toHaveBeenCalledWith(0x9a3d94, 0.42);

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

  it('locks wall-kick inlays to fixed 5-6 px strips, creates decoupled Z2.5 shadows, and supports overscanned AO canvas', async () => {
    const { computeWallKickInlayRects, createBlockShadowTexture, createViewportAoTexture } =
      await import('./MaquetteRenderer');

    const narrowBoth = computeWallKickInlayRects(22, 120, 'both');
    expect(narrowBoth).toHaveLength(2);
    expect(narrowBoth[0].width).toBe(5);
    expect(narrowBoth[1].width).toBe(5);
    // Remaining structural spine >= 40% (12 / 22 = 54.5%)
    expect((22 - narrowBoth[0].width - narrowBoth[1].width) / 22).toBeGreaterThanOrEqual(0.4);

    const wideLeft = computeWallKickInlayRects(80, 140, 'left');
    expect(wideLeft).toHaveLength(1);
    expect(wideLeft[0].width).toBe(6);

    const createdCanvases: Array<{
      key: string;
      w: number;
      h: number;
      refresh: ReturnType<typeof vi.fn>;
    }> = [];
    const mockCtx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      scale: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      fillRect: vi.fn(),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      fillStyle: '',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0
    };
    const mockScene = {
      textures: {
        exists: vi.fn(() => false),
        createCanvas: vi.fn((key: string, w: number, h: number) => {
          const entry = {
            key,
            w,
            h,
            getContext: vi.fn(() => mockCtx),
            refresh: vi.fn()
          };
          createdCanvases.push(entry);
          return entry;
        })
      }
    } as unknown as Phaser.Scene;

    const shad = createBlockShadowTexture(mockScene, 100, 24, 9, 10);
    expect(shad).not.toBeNull();
    expect(shad?.logicalWidth).toBeGreaterThan(109);
    expect(createdCanvases[0].refresh).toHaveBeenCalledTimes(1);

    const aoKey = createViewportAoTexture(mockScene, 'ao_os8', 390, 844, 12, 44, 8);
    expect(aoKey).toBe('ao_os8');
    expect(createdCanvases[1].w).toBe(390 + 16);
    expect(createdCanvases[1].h).toBe(844 + 16);

    const disc = createSoftShadowDiscTexture(mockScene, 20, 10);
    expect(disc).not.toBeNull();
    expect(disc?.logicalWidth).toBe(80);
    expect(disc?.logicalHeight).toBe(80);
    expect(createdCanvases[2].w).toBe(80);
    expect(createdCanvases[2].h).toBe(80);
  });

  it('encodes 4-neighbor adjacency masks and cracked chemicalFamily in texture cache keys', async () => {
    const { ADJ_RIGHT, createCrackedBlockTexture, createExtrudedBlockTexture } = await import(
      './MaquetteRenderer'
    );
    const mockCtx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      scale: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      fillRect: vi.fn(),
      stroke: vi.fn(),
      strokeRect: vi.fn(),
      rect: vi.fn(),
      clip: vi.fn(),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      fillStyle: '',
      strokeStyle: '',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      globalAlpha: 1,
      lineWidth: 1
    };
    const mockScene = {
      textures: {
        exists: vi.fn(() => false),
        createCanvas: vi.fn((key: string) => ({
          key,
          getContext: vi.fn(() => mockCtx),
          refresh: vi.fn()
        }))
      }
    } as unknown as Phaser.Scene;

    const solo = createExtrudedBlockTexture(mockScene, {
      width: 64,
      height: 24,
      frontHex: '#D9D4C8',
      adjacencyMask: 0
    });
    const joined = createExtrudedBlockTexture(mockScene, {
      width: 64,
      height: 24,
      frontHex: '#D9D4C8',
      adjacencyMask: ADJ_RIGHT
    });
    expect(solo?.key).toContain('adj_0');
    expect(joined?.key).toContain(`adj_${ADJ_RIGHT}`);
    expect(solo?.key).not.toBe(joined?.key);

    const crackNoble = createCrackedBlockTexture(mockScene, 64, 20, '#D9D4C8', false, 'noble_gas');
    const crackMetal = createCrackedBlockTexture(
      mockScene,
      64,
      20,
      '#D9D4C8',
      false,
      'transition_metal'
    );
    expect(crackNoble?.key).toContain('noble_gas');
    expect(crackMetal?.key).toContain('transition_metal');
    expect(crackNoble?.key).not.toBe(crackMetal?.key);
  });
});
