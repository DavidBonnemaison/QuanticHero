import { beforeAll, describe, expect, it } from 'vitest';
import { loadLevel } from '../data/levels';
import type { LevelData } from '../types';

describe('Quantum Entanglement Mode & Physics', () => {
  const levels: Record<string, LevelData> = {};

  beforeAll(async () => {
    for (const id of [36, 40]) {
      const lvl = await loadLevel(id);
      if (lvl) levels[`level${id}`] = lvl;
    }
  });

  describe('Portrait Entanglement Signature Levels Validation (Z=36 Kr & Z=40 Zr)', () => {
    it('defines signature entanglement levels 36 (Kr) and 40 (Zr) with proper symbols, atoms, and portrait bounds', () => {
      expect(levels.level36).toBeDefined();
      expect(levels.level40).toBeDefined();

      expect(levels.level36.symbol).toBe('Kr');
      expect(levels.level36.atom).toBe('Krypton');
      expect(levels.level36.width).toBeGreaterThanOrEqual(1400);
      expect(levels.level36.roomCameraMode).toBe('follow');

      expect(levels.level40.symbol).toBe('Zr');
      expect(levels.level40.atom).toBe('Zirconium');
      expect(levels.level40.width).toBeGreaterThanOrEqual(1400);
      expect(levels.level40.roomCameraMode).toBe('follow');
    });

    it('configures inverted_gravity dual-portal entanglement for Z=36 Kr and Z=40 Zr', () => {
      for (const id of [36, 40]) {
        const lvl = levels[`level${id}`];
        expect(lvl.entanglement?.mode).toBe('inverted_gravity');
        expect(lvl.entanglement?.portalMode).toBe('dual');
        expect(lvl.entanglement?.betaSpawn).toBeDefined();
        expect(lvl.entanglement?.betaDoor).toBeDefined();
        expect(lvl.entanglement?.betaSpawn?.y).not.toBe(lvl.player.position.y);
        expect(lvl.entanglement?.betaDoor?.y).not.toBe(lvl.door.y);
      }
    });

    it('provides informative explanations and bilingual quantumChallenge for every entanglement level', () => {
      for (const id of [36, 40]) {
        const lvl = levels[`level${id}`];
        expect(lvl.explanations).toBeDefined();
        expect(lvl.explanations?.length).toBeGreaterThan(0);
        expect(lvl.quantumChallenge?.labelEn.length).toBeGreaterThan(0);
        expect(lvl.quantumChallenge?.labelFr.length).toBeGreaterThan(0);
      }
    });
  });

  describe('Adaptive Camera Centroid & Dynamic Bounding Box Framing', () => {
    const calculateCameraView = (
      alphaX: number,
      alphaY: number,
      betaX: number,
      betaY: number,
      screenWidth = 800,
      screenHeight = 600,
      paddingX = 240,
      paddingY = 200
    ) => {
      const cx = (alphaX + betaX) / 2;
      const cy = (alphaY + betaY) / 2;
      const dx = Math.abs(alphaX - betaX);
      const dy = Math.abs(alphaY - betaY);

      const requiredZoomX = screenWidth / (dx + paddingX);
      const requiredZoomY = screenHeight / (dy + paddingY);
      const targetZoom = Math.min(1.0, Math.max(0.6, Math.min(requiredZoomX, requiredZoomY)));

      return { cx, cy, dx, dy, targetZoom };
    };

    it('centers on the midpoint of Alpha and Beta', () => {
      const view = calculateCameraView(200, 800, 600, 800);
      expect(view.cx).toBe(400);
      expect(view.cy).toBe(800);
    });

    it('maintains 1.0x zoom when heroes are close together', () => {
      const view = calculateCameraView(300, 500, 350, 500);
      expect(view.dx).toBe(50);
      expect(view.targetZoom).toBe(1.0);
    });

    it('adjusts zoom dynamically as heroes move apart horizontally', () => {
      const view = calculateCameraView(100, 500, 900, 500);
      expect(view.dx).toBe(800);
      // requiredZoomX = 800 / (800 + 240) = 800 / 1040 = 0.769
      expect(view.targetZoom).toBeCloseTo(0.769, 2);
    });

    it('clamps minimum zoom at 0.6x when heroes are at opposite edges of large levels', () => {
      const view = calculateCameraView(50, 900, 1550, 100);
      expect(view.dx).toBe(1500);
      expect(view.dy).toBe(800);
      expect(view.targetZoom).toBe(0.6);
    });
  });

  describe('Quantum Laser Beam Wave Envelope', () => {
    it('envelope reaches 0 at endpoints and peaks in the center (t=0.5)', () => {
      const envelope = (t: number) => Math.sin(t * Math.PI);

      expect(envelope(0)).toBeCloseTo(0, 5);
      expect(envelope(1)).toBeCloseTo(0, 5);
      expect(envelope(0.5)).toBeCloseTo(1, 5);
    });

    it('amplitude modulates with sinusoidal pulsation', () => {
      const getAmplitude = (time: number) => 8 + 4 * Math.sin(time * 0.004);

      // Base is 8, varies between 4 and 12
      expect(getAmplitude(0)).toBe(8);
      expect(getAmplitude(1000)).toBeGreaterThanOrEqual(4);
      expect(getAmplitude(1000)).toBeLessThanOrEqual(12);
    });
  });
});
