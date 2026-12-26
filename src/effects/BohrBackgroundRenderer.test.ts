import type Phaser from 'phaser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { gameEvents } from '../tools/gameEvents';
import { BohrBackgroundRenderer, getElectronShells } from './BohrBackgroundRenderer';

interface MockCircleObj {
  x: number;
  y: number;
  radius: number;
  color: number;
  alpha: number;
  active: boolean;
  scrollFactor: number;
  depth: number;
  destroy: ReturnType<typeof vi.fn>;
}

interface MockGraphicsObj {
  x: number;
  y: number;
  active: boolean;
  scrollFactor: number;
  depth: number;
  scaleX: number;
  scaleY: number;
  rotation: number;
  setScrollFactor: ReturnType<typeof vi.fn>;
  setDepth: ReturnType<typeof vi.fn>;
  setPosition: ReturnType<typeof vi.fn>;
  setScale: ReturnType<typeof vi.fn>;
  setRotation: ReturnType<typeof vi.fn>;
  clear: ReturnType<typeof vi.fn>;
  lineStyle: ReturnType<typeof vi.fn>;
  fillStyle: ReturnType<typeof vi.fn>;
  strokeCircle: ReturnType<typeof vi.fn>;
  fillCircle: ReturnType<typeof vi.fn>;
  beginPath: ReturnType<typeof vi.fn>;
  moveTo: ReturnType<typeof vi.fn>;
  lineTo: ReturnType<typeof vi.fn>;
  closePath: ReturnType<typeof vi.fn>;
  fillPath: ReturnType<typeof vi.fn>;
  strokePath: ReturnType<typeof vi.fn>;
  destroy: ReturnType<typeof vi.fn>;
}

function createMockScene() {
  const createdCircles: MockCircleObj[] = [];
  const createdGraphics: MockGraphicsObj[] = [];
  return {
    createdCircles,
    createdGraphics,
    add: {
      circle: vi.fn((x: number, y: number, radius: number, color: number, alpha: number) => {
        const obj: MockCircleObj = {
          x,
          y,
          radius,
          color,
          alpha,
          active: true,
          scrollFactor: 1,
          depth: 0,
          destroy: vi.fn()
        };
        createdCircles.push(obj);
        return obj;
      }),
      graphics: vi.fn(() => {
        const g: MockGraphicsObj = {
          x: 0,
          y: 0,
          active: true,
          scrollFactor: 1,
          depth: 0,
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
          setScrollFactor: vi.fn(function (this: MockGraphicsObj, sf: number) {
            this.scrollFactor = sf;
            return this;
          }),
          setDepth: vi.fn(function (this: MockGraphicsObj, d: number) {
            this.depth = d;
            return this;
          }),
          setPosition: vi.fn(function (this: MockGraphicsObj, nx: number, ny: number) {
            this.x = nx;
            this.y = ny;
            return this;
          }),
          setScale: vi.fn(function (this: MockGraphicsObj, s: number) {
            this.scaleX = s;
            this.scaleY = s;
            return this;
          }),
          setRotation: vi.fn(function (this: MockGraphicsObj, r: number) {
            this.rotation = r;
            return this;
          }),
          clear: vi.fn().mockReturnThis(),
          lineStyle: vi.fn().mockReturnThis(),
          fillStyle: vi.fn().mockReturnThis(),
          strokeCircle: vi.fn().mockReturnThis(),
          fillCircle: vi.fn().mockReturnThis(),
          beginPath: vi.fn().mockReturnThis(),
          moveTo: vi.fn().mockReturnThis(),
          lineTo: vi.fn().mockReturnThis(),
          closePath: vi.fn().mockReturnThis(),
          fillPath: vi.fn().mockReturnThis(),
          strokePath: vi.fn().mockReturnThis(),
          destroy: vi.fn(function (this: MockGraphicsObj) {
            this.active = false;
          })
        };
        createdGraphics.push(g);
        return g;
      })
    }
  };
}

describe('BohrBackgroundRenderer & getElectronShells', () => {
  beforeEach(() => {
    gameEvents.clear();
  });

  describe('getElectronShells(Z = 1..118)', () => {
    it('computes exact shells for key reference elements', () => {
      expect(getElectronShells(1)).toEqual([1]); // H
      expect(getElectronShells(2)).toEqual([2]); // He
      expect(getElectronShells(6)).toEqual([2, 4]); // C
      expect(getElectronShells(10)).toEqual([2, 8]); // Ne
      expect(getElectronShells(24)).toEqual([2, 8, 13, 1]); // Cr (exception)
      expect(getElectronShells(26)).toEqual([2, 8, 14, 2]); // Fe
      expect(getElectronShells(29)).toEqual([2, 8, 18, 1]); // Cu (exception)
      expect(getElectronShells(79)).toEqual([2, 8, 18, 32, 18, 1]); // Au
      expect(getElectronShells(118)).toEqual([2, 8, 18, 32, 32, 18, 8]); // Og
    });

    it('ensures total electrons equal Z for every element Z = 1..118', () => {
      for (let z = 1; z <= 118; z++) {
        const shells = getElectronShells(z);
        const sum = shells.reduce((acc, n) => acc + n, 0);
        expect(sum).toBe(z);
        expect(shells.every((n) => n > 0)).toBe(true);
      }
    });
  });

  describe('BohrBackgroundRenderer Z1 Bas-Relief Orbital', () => {
    it('renders two-pass bas-relief graphics at scrollFactor 0.25 and depth 1 with zero neon circles', () => {
      const mockScene = createMockScene();
      const renderer = new BohrBackgroundRenderer(
        mockScene as unknown as Phaser.Scene,
        6,
        400,
        300
      );

      expect(renderer.getShells()).toEqual([2, 4]);
      expect(renderer.getOrbitalRingCount()).toBe(2);
      expect(renderer.getTotalElectronCount()).toBe(6);
      expect(mockScene.createdCircles).toHaveLength(0);
      expect(mockScene.createdGraphics).toHaveLength(3);

      const [shadowG, reliefG, valenceG] = mockScene.createdGraphics;
      for (const g of mockScene.createdGraphics) {
        expect(g.scrollFactor).toBe(0.25);
        expect(g.depth).toBe(1);
      }
      // Pass 1 offset +2px, +2px
      expect(shadowG.x).toBe(402);
      expect(shadowG.y).toBe(302);
      expect(reliefG.x).toBe(400);
      expect(reliefG.y).toBe(300);
      expect(valenceG.x).toBe(400);
      expect(valenceG.y).toBe(300);

      expect(shadowG.fillStyle).toHaveBeenCalledWith(0x262a36, 0.08);
      expect(reliefG.lineStyle).toHaveBeenCalledWith(1.5, 0xffffff, 0.72);

      renderer.destroy();
    });

    it('renders periodic block-specific orbitals and caps d/f contrast at <= 6.5% (including Au Z=79 in block d)', () => {
      // s-block: Na (11), period 3 -> 3 concentric rings
      const sScene = createMockScene();
      const sRenderer = new BohrBackgroundRenderer(sScene as unknown as Phaser.Scene, 11, 400, 300);
      expect(sRenderer.getBlock()).toBe('s');
      expect(sRenderer.getOrbitalRingCount()).toBe(3);
      expect(sRenderer.getShadowAlpha()).toBe(0.08);
      expect(sScene.createdGraphics[0].strokeCircle).toHaveBeenCalledTimes(3);
      sRenderer.destroy();

      // d-block: Au (79) must use 4-lobe clover and <= 6.5% contrast (precedence rule)
      const auScene = createMockScene();
      const auRenderer = new BohrBackgroundRenderer(
        auScene as unknown as Phaser.Scene,
        79,
        400,
        300
      );
      expect(auRenderer.getBlock()).toBe('d');
      expect(auRenderer.getOrbitalRingCount()).toBe(4);
      expect(auRenderer.getShadowAlpha()).toBeLessThanOrEqual(0.065);
      expect(auScene.createdGraphics[0].fillStyle).toHaveBeenCalledWith(0x262a36, 0.065);
      auRenderer.destroy();

      // f-block: La (57, lanthanide -> 6 lobes) vs U (92, actinide -> 8 lobes), <= 6.5% contrast
      const laScene = createMockScene();
      const laRenderer = new BohrBackgroundRenderer(
        laScene as unknown as Phaser.Scene,
        57,
        400,
        300
      );
      expect(laRenderer.getBlock()).toBe('f');
      expect(laRenderer.getOrbitalRingCount()).toBe(6);
      expect(laRenderer.getShadowAlpha()).toBeLessThanOrEqual(0.065);
      laRenderer.destroy();

      const uScene = createMockScene();
      const uRenderer = new BohrBackgroundRenderer(uScene as unknown as Phaser.Scene, 92, 400, 300);
      expect(uRenderer.getBlock()).toBe('f');
      expect(uRenderer.getOrbitalRingCount()).toBe(8);
      expect(uRenderer.getShadowAlpha()).toBeLessThanOrEqual(0.065);
      uRenderer.destroy();
    });

    it('pre-renders true double-pass recessed Z1 grooves onto CanvasTexture when supported', () => {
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
        arc: vi.fn(),
        clip: vi.fn(),
        fill: vi.fn(),
        stroke: vi.fn(),
        fillStyle: '',
        strokeStyle: '',
        shadowColor: '',
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
        globalAlpha: 1,
        lineWidth: 1
      };
      const createdImages: Array<{
        key: string;
        setOrigin: ReturnType<typeof vi.fn>;
        setDisplaySize: ReturnType<typeof vi.fn>;
        setScrollFactor: ReturnType<typeof vi.fn>;
        setDepth: ReturnType<typeof vi.fn>;
        setScale: ReturnType<typeof vi.fn>;
        setRotation: ReturnType<typeof vi.fn>;
        setPosition: ReturnType<typeof vi.fn>;
        destroy: ReturnType<typeof vi.fn>;
      }> = [];
      const canvasScene = {
        textures: {
          exists: vi.fn(() => false),
          createCanvas: vi.fn(() => ({
            getContext: vi.fn(() => mockCtx),
            refresh: vi.fn()
          }))
        },
        add: {
          image: vi.fn((_x: number, _y: number, key: string) => {
            const img = {
              key,
              setOrigin: vi.fn().mockReturnThis(),
              setDisplaySize: vi.fn().mockReturnThis(),
              setScrollFactor: vi.fn().mockReturnThis(),
              setDepth: vi.fn().mockReturnThis(),
              setScale: vi.fn().mockReturnThis(),
              setRotation: vi.fn().mockReturnThis(),
              setPosition: vi.fn().mockReturnThis(),
              destroy: vi.fn()
            };
            createdImages.push(img);
            return img;
          }),
          graphics: vi.fn(() => createMockScene().add.graphics())
        }
      };

      const renderer = new BohrBackgroundRenderer(
        canvasScene as unknown as Phaser.Scene,
        2,
        195,
        422
      );
      expect(renderer.getOrbitalTextureKey()).toContain('bohr_z1_s_p1');
      expect(canvasScene.add.image).toHaveBeenCalledWith(195, 422, renderer.getOrbitalTextureKey());
      const mainImg = createdImages.find((img) => img.key === renderer.getOrbitalTextureKey());
      expect(mainImg).toBeDefined();
      expect(mainImg?.setDepth).toHaveBeenCalledWith(1);
      expect(mainImg?.setScrollFactor).toHaveBeenCalledWith(0.25);
      expect(mockCtx.clip).toHaveBeenCalled();
      expect(mockCtx.strokeStyle).toBe('rgba(255, 255, 255, 0.72)');

      renderer.resize(300, 500);
      expect(mainImg?.setPosition).toHaveBeenCalledWith(300, 500);
      renderer.destroy();
      expect(mainImg?.destroy).toHaveBeenCalledTimes(1);
    });

    it('adds muted engraved stone valence nodes on addValenceElectron() and clears them on resetValenceElectrons()', () => {
      const mockScene = createMockScene();
      const renderer = new BohrBackgroundRenderer(
        mockScene as unknown as Phaser.Scene,
        6,
        400,
        300
      );

      expect(renderer.getValenceElectronCount()).toBe(4);
      expect(renderer.getTotalElectronCount()).toBe(6);

      const newValence = renderer.addValenceElectron();
      expect(newValence).toBe(5);
      expect(renderer.getValenceElectronCount()).toBe(5);
      expect(renderer.getTotalElectronCount()).toBe(7);

      const valenceG = mockScene.createdGraphics[2];
      expect(valenceG.fillStyle).toHaveBeenCalledWith(0x8c877b, 0.28);
      expect(valenceG.fillCircle).toHaveBeenCalledTimes(1);
      expect(mockScene.createdCircles).toHaveLength(0);

      renderer.resetValenceElectrons();
      expect(renderer.getShells()).toEqual([2, 4]);
      expect(renderer.getValenceElectronCount()).toBe(4);
      expect(renderer.getTotalElectronCount()).toBe(6);

      renderer.destroy();
    });

    it('pulses on bgm:beat, rotates at 0.16 rad/s with counter-rotating Z1b, and respects reducedEffects', () => {
      const mockScene = createMockScene();
      const renderer = new BohrBackgroundRenderer(
        mockScene as unknown as Phaser.Scene,
        10,
        400,
        300
      );

      expect(renderer.getBeatPulse()).toBe(0);
      gameEvents.emit('bgm:beat', { step: 0, bpm: 108 });
      expect(renderer.getBeatPulse()).toBe(1);

      renderer.update(100, 50, false);
      expect(renderer.getBeatPulse()).toBeLessThan(1);
      expect(renderer.getBeatPulse()).toBeGreaterThan(0);
      expect(renderer.getRotation()).toBeCloseTo(0.16 * 0.05, 5);
      expect(renderer.getDeepRotation()).toBeLessThan(0);
      expect(mockScene.createdGraphics[0].scaleX).toBeGreaterThan(1);

      // When reducedEffects is true, rotation and counter-rotation pause and scale locks to 1
      const rotBefore = renderer.getRotation();
      const deepRotBefore = renderer.getDeepRotation();
      renderer.update(150, 50, true);
      expect(renderer.getRotation()).toBe(rotBefore);
      expect(renderer.getDeepRotation()).toBe(deepRotBefore);
      expect(mockScene.createdGraphics[0].scaleX).toBe(1);

      renderer.destroy();
    });

    it('repositions all bas-relief layers cleanly on resize()', () => {
      const mockScene = createMockScene();
      const renderer = new BohrBackgroundRenderer(
        mockScene as unknown as Phaser.Scene,
        6,
        400,
        300
      );

      renderer.resize(640, 400);
      expect(renderer.getCenter()).toEqual({ x: 640, y: 400 });

      const [shadowG, reliefG, valenceG] = mockScene.createdGraphics;
      expect(shadowG.x).toBe(642);
      expect(shadowG.y).toBe(402);
      expect(reliefG.x).toBe(640);
      expect(reliefG.y).toBe(400);
      expect(valenceG.x).toBe(640);
      expect(valenceG.y).toBe(400);

      renderer.destroy();
    });

    it('builds Z1b deep orbital & teardrop p-orbital with zero CanvasTexture.refresh/clearRect in update(), and sparks Geiger dust on Z>=57', () => {
      const createdTextures: Array<{
        key: string;
        clearRect: ReturnType<typeof vi.fn>;
        refresh: ReturnType<typeof vi.fn>;
      }> = [];
      const makeMockCtx = (key: string) => {
        const clearRect = vi.fn();
        const refresh = vi.fn();
        createdTextures.push({ key, clearRect, refresh });
        return {
          ctx: {
            setTransform: vi.fn(),
            clearRect,
            scale: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            closePath: vi.fn(),
            arc: vi.fn(),
            clip: vi.fn(),
            fill: vi.fn(),
            stroke: vi.fn(),
            fillStyle: '',
            strokeStyle: '',
            shadowColor: '',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
            globalAlpha: 1,
            lineWidth: 1
          },
          refresh
        };
      };
      const baseScene = createMockScene();
      const canvasScene = {
        textures: {
          exists: vi.fn(() => false),
          createCanvas: vi.fn((key: string) => {
            const entry = makeMockCtx(key);
            return {
              getContext: vi.fn(() => entry.ctx),
              refresh: entry.refresh
            };
          })
        },
        add: {
          image: vi.fn(() => ({
            setOrigin: vi.fn().mockReturnThis(),
            setDisplaySize: vi.fn().mockReturnThis(),
            setScrollFactor: vi.fn().mockReturnThis(),
            setDepth: vi.fn().mockReturnThis(),
            setScale: vi.fn().mockReturnThis(),
            setRotation: vi.fn().mockReturnThis(),
            setPosition: vi.fn().mockReturnThis(),
            setAlpha: vi.fn().mockReturnThis(),
            destroy: vi.fn()
          })),
          graphics: baseScene.add.graphics
        }
      };

      const renderer = new BohrBackgroundRenderer(
        canvasScene as unknown as Phaser.Scene,
        92,
        195,
        422
      );
      expect(renderer.getDeepOrbitalTextureKey()).toContain('bohr_z1b_deep_');
      expect(renderer.getOrbitalTextureKey()).toContain('bohr_z1_f_');

      // Record initial clear/refresh counts at creation time
      const clearCountsAtBuild = createdTextures.map((t) => t.clearRect.mock.calls.length);
      const refreshCountsAtBuild = createdTextures.map((t) => t.refresh.mock.calls.length);

      // Emit Geiger pulse for Z = 92
      gameEvents.emit('bgm:geiger', { step: 1, atomicNumber: 92 });
      expect(renderer.getGeigerMoteCount()).toBeGreaterThan(0);

      // Run 60 frames with parallax + muted ambientBreath
      for (let i = 0; i < 60; i++) {
        renderer.update(i * 16, 16, false, 0.5, -0.4, {
          isMuted: true,
          ambientBreath: 0.75
        });
      }

      // Strictly ZERO CanvasTexture clearRect() or refresh() calls inside update()
      expect(createdTextures.map((t) => t.clearRect.mock.calls.length)).toEqual(clearCountsAtBuild);
      expect(createdTextures.map((t) => t.refresh.mock.calls.length)).toEqual(refreshCountsAtBuild);
      // Geiger motes decay within 90 ms (960 ms > 90 ms)
      expect(renderer.getGeigerMoteCount()).toBe(0);

      renderer.destroy();
    });

    it('applies monumental zoom-compensated Z1/Z1b scaling, lemniscate p-orbital, follow-mode wrapping, and zero redraws on syncCameraViewport()', () => {
      const createdTextures: Array<{
        key: string;
        clearRect: ReturnType<typeof vi.fn>;
        refresh: ReturnType<typeof vi.fn>;
      }> = [];
      const createdImages: Array<{
        key: string;
        x: number;
        y: number;
        scaleX: number;
        scaleY: number;
        setOrigin: ReturnType<typeof vi.fn>;
        setDisplaySize: ReturnType<typeof vi.fn>;
        setScrollFactor: ReturnType<typeof vi.fn>;
        setDepth: ReturnType<typeof vi.fn>;
        setScale: ReturnType<typeof vi.fn>;
        setRotation: ReturnType<typeof vi.fn>;
        setPosition: ReturnType<typeof vi.fn>;
        setAlpha: ReturnType<typeof vi.fn>;
        destroy: ReturnType<typeof vi.fn>;
      }> = [];

      const makeMockCtx = (key: string) => {
        const clearRect = vi.fn();
        const refresh = vi.fn();
        createdTextures.push({ key, clearRect, refresh });
        return {
          ctx: {
            setTransform: vi.fn(),
            clearRect,
            scale: vi.fn(),
            save: vi.fn(),
            restore: vi.fn(),
            beginPath: vi.fn(),
            moveTo: vi.fn(),
            lineTo: vi.fn(),
            closePath: vi.fn(),
            arc: vi.fn(),
            rect: vi.fn(),
            clip: vi.fn(),
            fill: vi.fn(),
            stroke: vi.fn(),
            fillStyle: '',
            strokeStyle: '',
            shadowColor: '',
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
            globalAlpha: 1,
            lineWidth: 1
          },
          refresh
        };
      };

      const baseScene = createMockScene();
      const canvasScene = {
        textures: {
          exists: vi.fn(() => false),
          createCanvas: vi.fn((key: string) => {
            const entry = makeMockCtx(key);
            return {
              getContext: vi.fn(() => entry.ctx),
              refresh: entry.refresh
            };
          })
        },
        add: {
          image: vi.fn((x: number, y: number, key: string) => {
            const img = {
              key,
              x,
              y,
              scaleX: 1,
              scaleY: 1,
              setOrigin: vi.fn().mockReturnThis(),
              setDisplaySize: vi.fn().mockReturnThis(),
              setScrollFactor: vi.fn().mockReturnThis(),
              setDepth: vi.fn().mockReturnThis(),
              setScale: vi.fn(function (this: typeof img, sx: number, sy?: number) {
                this.scaleX = sx;
                this.scaleY = sy ?? sx;
                return this;
              }),
              setRotation: vi.fn().mockReturnThis(),
              setPosition: vi.fn(function (this: typeof img, nx: number, ny: number) {
                this.x = nx;
                this.y = ny;
                return this;
              }),
              setAlpha: vi.fn().mockReturnThis(),
              destroy: vi.fn()
            };
            createdImages.push(img);
            return img;
          }),
          graphics: baseScene.add.graphics
        }
      };

      const renderer = new BohrBackgroundRenderer(
        canvasScene as unknown as Phaser.Scene,
        10,
        195,
        422
      );
      expect(renderer.getOrbitalTextureKey()).toContain('bohr_z1_p_p2');
      expect(renderer.getViewportLockedObjects()).toEqual([]);

      const clearCounts = createdTextures.map((t) => t.clearRect.mock.calls.length);
      const refreshCounts = createdTextures.map((t) => t.refresh.mock.calls.length);

      renderer.syncCameraViewport(390, 844, 0.5735, 1100, 0);
      renderer.update(16, 16, false, 0.5, -0.25);

      const mainImg = createdImages.find((img) => img.key === renderer.getOrbitalTextureKey());
      const deepImg = createdImages.find((img) => img.key === renderer.getDeepOrbitalTextureKey());
      const expectedZoomScale = (390 * 0.88) / 520 / 0.5735;
      expect(mainImg?.scaleX).toBeGreaterThan(expectedZoomScale * 0.99);
      expect(deepImg?.scaleX).toBeGreaterThan(expectedZoomScale);
      expect(mainImg?.x).not.toBe(195);
      expect(createdTextures.map((t) => t.clearRect.mock.calls.length)).toEqual(clearCounts);
      expect(createdTextures.map((t) => t.refresh.mock.calls.length)).toEqual(refreshCounts);

      renderer.destroy();
    });

    it('orbits spectral ground-state electrons across multiple shells in update() and freezes cleanly under reducedEffects', () => {
      const mockSceneNe = createMockScene();
      const rendererNe = new BohrBackgroundRenderer(
        mockSceneNe as unknown as Phaser.Scene,
        10,
        400,
        300
      );
      const mockSceneAu = createMockScene();
      const rendererAu = new BohrBackgroundRenderer(
        mockSceneAu as unknown as Phaser.Scene,
        79,
        400,
        300
      );

      expect(rendererNe.getGroundElectronCount()).toBeGreaterThan(0);
      expect(rendererAu.getGroundElectronCount()).toBeGreaterThan(0);
      expect(rendererNe.getSpectralColors().length).toBeGreaterThan(0);

      const anglesBefore = rendererNe.getGroundElectronAngles();
      rendererNe.update(16, 50, false);
      const anglesAfter = rendererNe.getGroundElectronAngles();
      expect(anglesAfter).not.toEqual(anglesBefore);

      // Freeze when reducedEffects is active
      rendererNe.update(66, 50, true);
      expect(rendererNe.getGroundElectronAngles()).toEqual(anglesAfter);

      rendererNe.destroy();
      rendererAu.destroy();
    });

    it('includes chemicalFamily in deep and main orbital texture cache keys', () => {
      const makeCanvasScene = () => {
        const base = createMockScene();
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
          arc: vi.fn(),
          rect: vi.fn(),
          clip: vi.fn(),
          fill: vi.fn(),
          stroke: vi.fn(),
          fillStyle: '',
          strokeStyle: '',
          shadowColor: '',
          shadowBlur: 0,
          shadowOffsetX: 0,
          shadowOffsetY: 0,
          globalAlpha: 1,
          lineWidth: 1
        };
        return {
          textures: {
            exists: vi.fn(() => false),
            createCanvas: vi.fn(() => ({
              getContext: vi.fn(() => mockCtx),
              refresh: vi.fn()
            }))
          },
          add: {
            image: vi.fn(() => ({
              setOrigin: vi.fn().mockReturnThis(),
              setDisplaySize: vi.fn().mockReturnThis(),
              setScrollFactor: vi.fn().mockReturnThis(),
              setDepth: vi.fn().mockReturnThis(),
              setScale: vi.fn().mockReturnThis(),
              setRotation: vi.fn().mockReturnThis(),
              setPosition: vi.fn().mockReturnThis(),
              setAlpha: vi.fn().mockReturnThis(),
              destroy: vi.fn()
            })),
            graphics: base.add.graphics
          }
        } as unknown as Phaser.Scene;
      };

      const rNoble = new BohrBackgroundRenderer(makeCanvasScene(), 10, 200, 300);
      const rHalogen = new BohrBackgroundRenderer(makeCanvasScene(), 9, 200, 300);
      expect(rNoble.getDeepOrbitalTextureKey()).toContain('noble_gas');
      expect(rHalogen.getDeepOrbitalTextureKey()).toContain('nonmetal_halogen');
      expect(rNoble.getOrbitalTextureKey()).toContain('noble_gas');
      expect(rHalogen.getOrbitalTextureKey()).toContain('nonmetal_halogen');
      expect(rNoble.getDeepOrbitalTextureKey()).not.toBe(rHalogen.getDeepOrbitalTextureKey());
      rNoble.destroy();
      rHalogen.destroy();
    });
  });
});
