import type Phaser from 'phaser';
import { isReducedMotionActive } from '../../audio/BeatPulseTracker';
import { useGameStore } from '../../store';
import { gameEvents } from '../../tools/gameEvents';
import type { LevelData } from '../../types';

export const HINT_MOVE_JUMP = 'move_jump';
export const HINT_QUANTUM_ACTION = 'quantum_action';

const INK_SLATE = 0x2f3a4d;
const INK_BRASS = 0xd9a13b;
const INK_CYAN = 0x52c4d6;

/**
 * Non-blocking diegetic world-space gesture cues (depth 9).
 * Renders crisp engraved drafting arrows/rings near spawn with zero modal text blocks,
 * honors reduced motion, performs zero per-frame allocations, and persists completion.
 */
export class DiegeticGestureGuide {
  private graphics: Phaser.GameObjects.Graphics | null = null;
  private activeHint: 'move_jump' | 'quantum_action' | null = null;
  private anchorX = 120;
  private anchorY = 580;
  private fadeAlpha = 0;
  private completed = false;
  private hasMoved = false;
  private hasJumped = false;
  private unsubEvents: Array<() => void> = [];

  public attach(scene: Phaser.Scene, levelData: LevelData): void {
    this.destroy();
    if (typeof scene.add?.graphics !== 'function') return;

    const doneHints = useGameStore.getState().completedGestureHints ?? [];
    const levelZ = Number(levelData.id);
    const hasQuantumMechanic = Boolean(
      levelData.platforms?.some((p) => Boolean(p.phase)) ||
        (levelData.tunnelCharges ?? 0) > 0 ||
        levelData.particles?.some((p) => p.type === 'tunnel' || p.type === 'timeDilation')
    );

    if (levelZ === 1 && !doneHints.includes(HINT_MOVE_JUMP)) {
      this.activeHint = HINT_MOVE_JUMP;
    } else if (hasQuantumMechanic && !doneHints.includes(HINT_QUANTUM_ACTION)) {
      this.activeHint = HINT_QUANTUM_ACTION;
    } else {
      this.activeHint = null;
      return;
    }

    this.anchorX = levelData.player?.position?.x ?? 120;
    this.anchorY = levelData.player?.position?.y ?? 580;
    this.fadeAlpha = 1;
    this.completed = false;
    this.hasMoved = false;
    this.hasJumped = false;

    this.graphics = scene.add.graphics();
    this.graphics.setDepth?.(9);

    if (this.activeHint === HINT_MOVE_JUMP) {
      this.unsubEvents.push(
        gameEvents.on('hero:jump', () => {
          this.hasJumped = true;
          this.checkComplete();
        })
      );
    } else {
      const finish = () => this.completeNow();
      this.unsubEvents.push(
        gameEvents.on('phase:shift', finish),
        gameEvents.on('tunnel:use', finish),
        gameEvents.on('hero:dive', finish)
      );
    }
  }

  public getActiveHint(): string | null {
    return this.completed ? null : this.activeHint;
  }

  private checkComplete(): void {
    if (this.activeHint === HINT_MOVE_JUMP && this.hasMoved && this.hasJumped) {
      this.completeNow();
    }
  }

  private completeNow(): void {
    if (this.completed || !this.activeHint) return;
    this.completed = true;
    useGameStore.getState().markGestureHintCompleted?.(this.activeHint);
  }

  public update(timeMs: number, deltaMs: number, heroX: number, heroVx: number): void {
    if (!this.graphics || !this.activeHint) return;

    if (!this.completed && this.activeHint === HINT_MOVE_JUMP) {
      if (Math.abs(heroVx) > 25 || Math.abs(heroX - this.anchorX) > 28) {
        this.hasMoved = true;
        this.checkComplete();
      }
    }

    if (this.completed) {
      this.fadeAlpha = Math.max(0, this.fadeAlpha - deltaMs / 320);
      if (this.fadeAlpha <= 0) {
        this.graphics.clear?.();
        return;
      }
    }

    const g = this.graphics;
    g.clear?.();
    const reduced = isReducedMotionActive(useGameStore.getState().reducedEffects);
    const pulse = reduced ? 0 : Math.sin(timeMs * 0.0045);
    const alpha = this.fadeAlpha * (reduced ? 0.58 : 0.62 + pulse * 0.14);

    if (this.activeHint === HINT_MOVE_JUMP) {
      // Engraved horizontal thumb-slide arrow beside spawn
      const ax = this.anchorX + 36;
      const ay = this.anchorY - 6;
      const slideOffset = reduced ? 0 : pulse * 6;
      g.lineStyle?.(2, INK_SLATE, alpha);
      g.beginPath?.();
      g.moveTo?.(ax, ay);
      g.lineTo?.(ax + 44 + slideOffset, ay);
      g.strokePath?.();

      // Arrow head
      const tipX = ax + 44 + slideOffset;
      g.beginPath?.();
      g.moveTo?.(tipX - 8, ay - 6);
      g.lineTo?.(tipX, ay);
      g.lineTo?.(tipX - 8, ay + 6);
      g.strokePath?.();

      // Jump arc glyph upward over first step
      const arcX = this.anchorX + 104;
      const arcY = this.anchorY - 12;
      g.lineStyle?.(1.75, INK_BRASS, alpha);
      g.beginPath?.();
      g.moveTo?.(arcX, arcY);
      g.lineTo?.(arcX + 20, arcY - 26);
      g.lineTo?.(arcX + 42, arcY - 34);
      g.strokePath?.();
      g.strokeCircle?.(arcX + 42, arcY - 34, 4);
    } else {
      // Concentric tap-pulse drafting ring for quantum action
      const cx = this.anchorX + 68;
      const cy = this.anchorY - 28;
      const ringR = reduced ? 16 : 14 + (pulse + 1) * 5;
      g.lineStyle?.(2, INK_CYAN, alpha * 0.9);
      g.strokeCircle?.(cx, cy, ringR);
      g.lineStyle?.(1.5, INK_BRASS, alpha);
      g.strokeCircle?.(cx, cy, 8);
      g.fillStyle?.(INK_SLATE, alpha);
      g.fillCircle?.(cx, cy, 3);
    }
  }

  public destroy(): void {
    for (const unsub of this.unsubEvents) {
      unsub();
    }
    this.unsubEvents = [];
    this.graphics?.destroy?.();
    this.graphics = null;
    this.activeHint = null;
  }
}

export default DiegeticGestureGuide;
