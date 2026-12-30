import type Phaser from 'phaser';
import type { GameSceneContext } from './types';

const LOOKAHEAD_MIN_PX = 10;
const LOOKAHEAD_MAX_PX = 420;
const BRASS_HEX = 0xd9a13b;
const TERRACOTTA_HEX = 0xc94b32;
const CYAN_HEX = 0x248ea3;

/**
 * Engraved right-edge horizon ticks on portrait viewports.
 * Announces upcoming off-screen platforms (brass), spikes/lasers (terracotta chevron),
 * and portal (cyan ring) between 10 px and 420 px past the right edge of the camera.
 * Zero per-frame allocations.
 */
export class HorizonSightlines {
  private graphics: Phaser.GameObjects.Graphics | null = null;
  private lastSignature = '';

  public attach(ctx: GameSceneContext): void {
    this.destroy();
    if (typeof ctx.add?.graphics !== 'function') return;
    const g = ctx.add.graphics();
    g.setScrollFactor?.(0);
    g.setDepth?.(94);
    this.graphics = g;
    ctx.betaPipCamera?.ignore?.(g);
  }

  public update(ctx: GameSceneContext, dpr: number): void {
    const g = this.graphics;
    if (!g || !ctx.cameras?.main || !ctx.levelData) return;

    const cam = ctx.cameras.main;
    const logicalW = cam.width / dpr;
    const logicalH = cam.height / dpr;
    const mode = ctx.levelData.roomCameraMode ?? 'follow';
    const isPortrait = logicalW < logicalH;

    if (!isPortrait || mode !== 'follow' || ctx.isPaused || ctx.isLevelCompleted) {
      if (this.lastSignature !== 'hidden') {
        this.lastSignature = 'hidden';
        g.clear?.();
      }
      return;
    }

    const wv = cam.worldView;
    if (!wv || wv.width <= 0 || wv.height <= 0) return;

    const rightEdge = wv.x + wv.width;
    const edgeScreenX = Math.round(cam.width - 14 * dpr);
    const minY = Math.round(66 * dpr);
    const maxY = Math.round(cam.height - 20 * dpr);
    const scaleY = cam.height / wv.height;

    const toScreenY = (worldY: number) =>
      Math.max(minY, Math.min(maxY, Math.round((worldY - wv.y) * scaleY)));

    g.clear?.();
    this.lastSignature = 'drawn';

    // Platforms (brass tick)
    const platforms = ctx.levelData.platforms ?? [];
    for (let i = 0; i < platforms.length; i++) {
      const p = platforms[i];
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const dx = p.x - rightEdge;
      if (dx < LOOKAHEAD_MIN_PX || dx > LOOKAHEAD_MAX_PX) continue;
      const sy = toScreenY(p.y);
      const t = 1 - dx / LOOKAHEAD_MAX_PX;
      const alpha = 0.28 + t * 0.56;
      const tickW = (6 + t * 6) * dpr;
      g.fillStyle?.(BRASS_HEX, alpha);
      g.fillRect?.(edgeScreenX - tickW, sy - 1.5 * dpr, tickW, 3 * dpr);
    }

    // Spikes & rhythm lasers (terracotta chevron)
    const spikes = ctx.levelData.spikes ?? [];
    for (let i = 0; i < spikes.length; i++) {
      const s = spikes[i];
      if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.y)) continue;
      const dx = s.x - rightEdge;
      if (dx < LOOKAHEAD_MIN_PX || dx > LOOKAHEAD_MAX_PX) continue;
      const sy = toScreenY(s.y);
      const t = 1 - dx / LOOKAHEAD_MAX_PX;
      const alpha = 0.35 + t * 0.55;
      const size = (4 + t * 2.5) * dpr;
      g.lineStyle?.(1.8 * dpr, TERRACOTTA_HEX, alpha);
      g.beginPath?.();
      g.moveTo?.(edgeScreenX - size, sy - size * 0.75);
      g.lineTo?.(edgeScreenX - 1 * dpr, sy);
      g.lineTo?.(edgeScreenX - size, sy + size * 0.75);
      g.strokePath?.();
    }

    const lasers = ctx.levelData.rhythmLasers ?? [];
    for (let i = 0; i < lasers.length; i++) {
      const l = lasers[i];
      const lx = l.x;
      const dx = lx - rightEdge;
      if (dx < LOOKAHEAD_MIN_PX || dx > LOOKAHEAD_MAX_PX) continue;
      const sy = toScreenY(l.y);
      const t = 1 - dx / LOOKAHEAD_MAX_PX;
      const size = (4.5 + t * 2) * dpr;
      g.lineStyle?.(2 * dpr, TERRACOTTA_HEX, 0.38 + t * 0.52);
      g.beginPath?.();
      g.moveTo?.(edgeScreenX - size, sy - size * 0.8);
      g.lineTo?.(edgeScreenX, sy);
      g.lineTo?.(edgeScreenX - size, sy + size * 0.8);
      g.strokePath?.();
    }

    // Portal (cyan concentric ring)
    const door = ctx.levelData.door;
    if (door) {
      const dx = door.x - rightEdge;
      if (dx >= LOOKAHEAD_MIN_PX && dx <= LOOKAHEAD_MAX_PX + 120) {
        const sy = toScreenY(door.y);
        const t = Math.max(0, 1 - dx / (LOOKAHEAD_MAX_PX + 120));
        const r = (5 + t * 2.5) * dpr;
        g.lineStyle?.(2 * dpr, CYAN_HEX, 0.5 + t * 0.45);
        g.strokeCircle?.(edgeScreenX - r - 2 * dpr, sy, r);
        g.fillStyle?.(CYAN_HEX, 0.6 + t * 0.35);
        g.fillCircle?.(edgeScreenX - r - 2 * dpr, sy, 2 * dpr);
      }
    }
  }

  public destroy(): void {
    this.graphics?.destroy?.();
    this.graphics = null;
    this.lastSignature = '';
  }
}
