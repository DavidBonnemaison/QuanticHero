import type Phaser from 'phaser';
import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { getKishotenketsuBeat } from '../../data/elementNamesFr';
import { useGameStore } from '../../store';
import type { LevelData } from '../../types';

const INK_SLATE = 0x2f3a4d;
const INK_BRASS = 0xd9a13b;
const INK_CYAN = 0x248ea3;

export type FrescoMotif = 'jump' | 'phase' | 'tunnel' | 'gravity' | 'wormhole';

export function resolveFrescoMotif(levelData: LevelData): FrescoMotif {
  if ((levelData.wormholes?.length ?? 0) > 0) return 'wormhole';
  if (levelData.platforms?.some((p) => Boolean(p.phase))) return 'phase';
  if (levelData.particles?.some((p) => p.type === 'tunnel')) return 'tunnel';
  if ((levelData.gravityWells?.length ?? 0) > 0 || (levelData.localGravityZones?.length ?? 0) > 0) {
    return 'gravity';
  }
  return 'jump';
}

/**
 * Minimalist zero-text engraved wall fresco rendered on Ki introduction rooms (depth 4).
 * Replaces prose banners with a crisp architectural drafting diagram that gently
 * reveals over 1.5 s (static when reducedEffects is enabled).
 */
export class WallFrescoRenderer {
  private graphics: Phaser.GameObjects.Graphics | null = null;
  private motif: FrescoMotif | null = null;
  private anchorX = 180;
  private anchorY = 460;
  private elapsedMs = 0;

  public attach(scene: Phaser.Scene, levelData: LevelData): boolean {
    this.destroy();
    const z = Number.parseInt(String(levelData.id ?? ''), 10);
    if (!Number.isFinite(z) || z < 1 || z > 118) return false;
    if (getKishotenketsuBeat(z) !== 'Ki') return false;
    if (typeof scene.add?.graphics !== 'function') return false;

    this.motif = resolveFrescoMotif(levelData);
    this.anchorX = (levelData.player?.position?.x ?? 120) + 120;
    this.anchorY = (levelData.player?.position?.y ?? 520) - 96;
    this.elapsedMs = 0;

    const g = scene.add.graphics();
    g.setDepth?.(4);
    this.graphics = g;
    this.draw(0);
    return true;
  }

  public getMotif(): FrescoMotif | null {
    return this.motif;
  }

  public update(deltaMs: number): void {
    if (!this.graphics || !this.motif) return;
    if (this.elapsedMs >= 1600) return;
    this.elapsedMs += Math.max(0, deltaMs);
    this.draw(this.elapsedMs);
  }

  private draw(elapsedMs: number): void {
    const g = this.graphics;
    if (!g || !this.motif) return;
    const reduced = isReducedMotionActive(useGameStore.getState?.()?.reducedEffects);
    const t = reduced ? 1 : Math.min(1, elapsedMs / 1500);
    const alpha = 0.22 * (0.3 + 0.7 * t);

    g.clear?.();
    const cx = this.anchorX;
    const cy = this.anchorY;

    // Subtle engraved drafting frame
    g.lineStyle?.(1.5, INK_SLATE, alpha * 0.85);
    g.strokeRect?.(cx - 56, cy - 36, 112, 72);

    if (this.motif === 'phase') {
      g.lineStyle?.(2.5, INK_CYAN, alpha * 1.4);
      g.strokeRect?.(cx - 38, cy - 6, 30, 12);
      g.lineStyle?.(2, INK_BRASS, alpha * 1.3);
      g.strokeRect?.(cx + 8, cy - 6, 30, 12);
      g.lineStyle?.(1.5, INK_SLATE, alpha);
      g.strokeCircle?.(cx, cy - 20, 7);
    } else if (this.motif === 'tunnel') {
      g.lineStyle?.(2.5, INK_SLATE, alpha * 1.2);
      g.strokeRect?.(cx - 6, cy - 24, 12, 48);
      g.lineStyle?.(2, INK_CYAN, alpha * 1.5);
      g.beginPath?.();
      g.moveTo?.(cx - 38, cy);
      g.lineTo?.(cx + 38, cy);
      g.strokePath?.();
    } else if (this.motif === 'gravity') {
      g.lineStyle?.(2, INK_BRASS, alpha * 1.4);
      g.beginPath?.();
      g.moveTo?.(cx - 24, cy + 16);
      g.lineTo?.(cx - 24, cy - 16);
      g.moveTo?.(cx + 24, cy - 16);
      g.lineTo?.(cx + 24, cy + 16);
      g.strokePath?.();
    } else if (this.motif === 'wormhole') {
      g.lineStyle?.(2, INK_CYAN, alpha * 1.4);
      g.strokeCircle?.(cx - 26, cy, 12);
      g.lineStyle?.(2, INK_BRASS, alpha * 1.4);
      g.strokeCircle?.(cx + 26, cy, 12);
    } else {
      // Classic parabolic leap arc engraved on alabaster wall
      g.lineStyle?.(2.2, INK_BRASS, alpha * 1.45);
      g.beginPath?.();
      g.moveTo?.(cx - 36, cy + 16);
      g.lineTo?.(cx - 12, cy - 14);
      g.lineTo?.(cx + 12, cy - 18);
      g.lineTo?.(cx + 36, cy + 14);
      g.strokePath?.();
      g.fillStyle?.(INK_SLATE, alpha * 1.3);
      g.fillCircle?.(cx + 36, cy + 14, 4);
    }
  }

  public destroy(): void {
    this.graphics?.destroy?.();
    this.graphics = null;
    this.motif = null;
    this.elapsedMs = 0;
  }
}
