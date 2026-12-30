import type Phaser from 'phaser';
import { getStrings } from '../../i18n/strings';
import { canGhostSurf, getGhostSurfVelocity } from '../../physics/matterStates';
import {
  calibrateSwarmPlayback,
  getSwarmSpectrumTint,
  getVictorySwarmTint
} from '../../services/GhostManager';
import { useGameStore } from '../../store';
import {
  calculateSplitDelta,
  decompressTrajectory,
  formatSplitDelta
} from '../../tools/GhostRecorder';
import { gameEvents } from '../../tools/gameEvents';
import { GhostHero } from '../GhostHero';
import type { GameSceneContext } from './types';

/**
 * Manages Ghost Hero modes (`off / optimal / best / swarm`), instantiation,
 * frame-by-frame replay, live speedrun split delta calculation, and optional Ghost Surfing
 * when `levelData.surfableGhost` is true.
 */
export class GhostController {
  constructor(private readonly ctx: GameSceneContext) {}

  public initForLevel(): void {
    const ctx = this.ctx;
    const store = useGameStore.getState();
    const activeDuel = store.activeDuel;
    const currentLvlNum = Number(ctx.levelData.id);
    const scoreItem = store.scores[currentLvlNum];

    if (activeDuel) {
      ctx.authorTrajectory = activeDuel.ghostTrajectory || undefined;
      ctx.personalTrajectory = scoreItem?.ghostTrajectory;
      ctx.hasAnyGhost = Boolean(activeDuel.ghostTrajectory);
      this.applyGhostMode();
      return;
    }

    const isShared = Boolean(store.sharedLevel);
    const sharedScore = store.scores[0];
    const isSurfableGhost = Boolean(ctx.levelData.surfableGhost && ctx.levelData.authorGhost);
    const isReplay = Boolean(
      isSurfableGhost ||
        (scoreItem?.best && scoreItem.best > 0 && store.maxLevel > currentLvlNum) ||
        (isShared &&
          (store.sharedLevel?.authorGhost || (sharedScore?.best && sharedScore.best > 0)))
    );

    ctx.authorTrajectory = store.sharedLevel?.authorGhost ?? ctx.levelData.authorGhost;
    ctx.personalTrajectory = isShared
      ? store.sharedLevel?.authorGhost
        ? undefined
        : sharedScore?.ghostTrajectory
      : scoreItem?.ghostTrajectory;

    ctx.hasAnyGhost = isReplay && Boolean(ctx.authorTrajectory || ctx.personalTrajectory);

    this.applyGhostMode();
  }

  public destroySwarmGhosts(): void {
    const ctx = this.ctx;
    for (const ghost of ctx.swarmGhosts) {
      ghost.destroy();
    }
    ctx.swarmGhosts = [];
    ctx.swarmPlaybackActive = false;
    ctx.swarmPlaybackElapsedMs = 0;
  }

  public spawnSwarmGhosts(speed = 1): void {
    const ctx = this.ctx;
    this.destroySwarmGhosts();
    const attempts = ctx.swarmBuffer.getAttempts();
    if (attempts.length === 0) return;

    const baseHex = ctx.levelData?.antiHue || ctx.levelData?.hue || '#52c4d6';
    const total = attempts.length;

    for (let i = 0; i < total; i++) {
      const attempt = attempts[i];
      if (!attempt.frames || attempt.frames.length === 0) continue;
      const tint = getSwarmSpectrumTint(baseHex, i, total, attempt.isVictory);
      const ghost = new GhostHero(ctx as unknown as Phaser.Scene, attempt.frames, {
        alpha: 0.22,
        finishedAlpha: 0.08,
        tint,
        variant: 'swarm'
      });
      ghost.setVisible(true);
      ctx.swarmGhosts.push(ghost);
    }

    ctx.swarmPlaybackSpeed = speed;
    ctx.swarmPlaybackElapsedMs = 0;
    ctx.swarmPlaybackMaxMs = ctx.swarmBuffer.getMaxDurationMs();
    ctx.swarmPlaybackActive = ctx.swarmGhosts.length > 0;
  }

  /**
   * Spawns the calibrated victory swarm apotheosis behind the translucent VictoryOverlay:
   * - Max 12 recent attempts
   * - Final checkpoint segment only for runs `> 25 s`
   * - Dynamic speed so total wall-clock replay never exceeds `3.5 s`
   * - Graphite ink filaments for failed runs, brass/gold ribbon for the winning run
   */
  public spawnVictorySwarmReplay(): void {
    const ctx = this.ctx;
    this.destroySwarmGhosts();
    const calibrated = calibrateSwarmPlayback(ctx.swarmBuffer.getAttempts(), {
      lastCheckpointTimeMs: ctx.lastCheckpointTimeMs ?? 0
    });
    if (calibrated.attempts.length === 0) return;

    for (const attempt of calibrated.attempts) {
      if (!attempt.frames || attempt.frames.length === 0) continue;
      const tint = getVictorySwarmTint(attempt.isVictory);
      const ghost = new GhostHero(ctx as unknown as Phaser.Scene, attempt.frames, {
        alpha: attempt.isVictory ? 0.85 : 0.24,
        finishedAlpha: attempt.isVictory ? 0.45 : 0.08,
        tint,
        variant: attempt.isVictory ? 'optimal' : 'swarm'
      });
      ghost.setVisible(true);
      ctx.swarmGhosts.push(ghost);
    }

    ctx.swarmPlaybackSpeed = calibrated.playbackSpeed;
    ctx.swarmPlaybackElapsedMs = 0;
    ctx.swarmPlaybackMaxMs = calibrated.effectiveMaxMs;
    ctx.swarmPlaybackActive = ctx.swarmGhosts.length > 0;
  }

  public applyGhostMode(): void {
    const ctx = this.ctx;
    const store = useGameStore.getState();
    const activeDuel = store.activeDuel;
    const mode = store.ghostMode ?? (store.ghostEnabled ? 'swarm' : 'off');
    const isSurfableGhost = Boolean(ctx.levelData.surfableGhost && ctx.authorTrajectory);

    if (ctx.ghostHero) {
      ctx.ghostHero.destroy();
      ctx.ghostHero = null;
    }

    // Spec-02: Challenger duel ghost takes absolute priority (even on first run or when ghostMode is 'off')
    if (activeDuel?.ghostTrajectory) {
      if (!ctx.isLevelCompleted) {
        this.destroySwarmGhosts();
      }
      ctx.ghostFrames = decompressTrajectory(activeDuel.ghostTrajectory);
      if (ctx.ghostFrames.length > 0) {
        ctx.ghostHero = new GhostHero(ctx as unknown as Phaser.Scene, ctx.ghostFrames, {
          tint: 0xd9a13b,
          alpha: 0.55,
          finishedAlpha: 0.3,
          label: `VS ${activeDuel.challengerName}`,
          variant: 'rival'
        });
        ctx.ghostHero.setVisible(true);
      }

      if (ctx.ghostButton?.active) {
        ctx.ghostButton.setVisible(false);
      }
      if (ctx.splitDeltaText?.active) {
        ctx.splitDeltaText.setVisible(ctx.ghostFrames.length > 0);
      }
      return;
    }

    let trajectoryToLoad: string | undefined;
    if (isSurfableGhost) {
      trajectoryToLoad = ctx.authorTrajectory;
    } else if (mode === 'optimal') {
      trajectoryToLoad = ctx.authorTrajectory ?? ctx.personalTrajectory;
    } else if (mode === 'best') {
      trajectoryToLoad = ctx.personalTrajectory ?? ctx.authorTrajectory;
    }

    if (!isSurfableGhost && mode === 'swarm') {
      ctx.ghostFrames = [];
      if (ctx.swarmBuffer.size > 0) {
        this.spawnSwarmGhosts(1);
      }
    } else {
      if (!ctx.isLevelCompleted) {
        this.destroySwarmGhosts();
      }
      if ((isSurfableGhost || (ctx.hasAnyGhost && mode !== 'off')) && trajectoryToLoad) {
        ctx.ghostFrames = decompressTrajectory(trajectoryToLoad);
        if (ctx.ghostFrames.length > 0) {
          const variant = isSurfableGhost || mode === 'optimal' ? 'optimal' : 'best';
          ctx.ghostHero = new GhostHero(ctx as unknown as Phaser.Scene, ctx.ghostFrames, {
            variant,
            tint: variant === 'optimal' ? 0xd9a13b : 0x52c4d6
          });
          ctx.ghostHero.setVisible(true);
        }
      } else {
        ctx.ghostFrames = [];
      }
    }

    if (ctx.ghostButton?.active) {
      const t = getStrings(store.locale ?? 'en');
      ctx.ghostButton.setText(t.ghost[mode]);
      ctx.ghostButton.setAlpha(mode !== 'off' ? 1 : 0.45);
      ctx.ghostButton.setVisible(ctx.hasAnyGhost || ctx.swarmBuffer.size > 0);
    }

    if (ctx.splitDeltaText?.active) {
      ctx.splitDeltaText.setVisible(mode !== 'off' && ctx.ghostFrames.length > 0);
    }
  }

  public updateSwarmVictoryPlayback(delta: number): void {
    const ctx = this.ctx;
    if (ctx.isLevelCompleted && ctx.swarmPlaybackActive && ctx.swarmGhosts.length > 0) {
      ctx.swarmPlaybackElapsedMs += delta * ctx.swarmPlaybackSpeed;
      if (ctx.swarmPlaybackMaxMs > 0 && ctx.swarmPlaybackElapsedMs > ctx.swarmPlaybackMaxMs + 600) {
        ctx.swarmPlaybackElapsedMs = 0;
      }
      for (const sg of ctx.swarmGhosts) {
        sg.updateReplay(ctx.swarmPlaybackElapsedMs);
      }
    }
  }

  public updateActiveGhostsAndSplit(time: number, elapsedMs: number): boolean {
    const ctx = this.ctx;
    const store = useGameStore.getState();
    const hasActiveDuelGhost = Boolean(store.activeDuel?.ghostTrajectory);
    const isSurfableGhost = Boolean(ctx.levelData.surfableGhost && ctx.ghostHero);
    const currentGhostMode = store.ghostMode ?? (store.ghostEnabled ? 'swarm' : 'off');
    const isGhostActive = hasActiveDuelGhost || isSurfableGhost || currentGhostMode !== 'off';

    if (ctx.ghostHero && isGhostActive) {
      ctx.ghostHero.updateReplay(elapsedMs);
    }
    if (!hasActiveDuelGhost && currentGhostMode === 'swarm' && ctx.swarmGhosts.length > 0) {
      for (const sg of ctx.swarmGhosts) {
        sg.updateReplay(elapsedMs);
      }
    }

    const focusedHero = ctx.heroes.find((h) => h.isFocused) || ctx.heroes[0];
    if (focusedHero?.active && !ctx.isLevelCompleted) {
      ctx.ghostRecorder.recordFrame(
        elapsedMs,
        focusedHero.x,
        focusedHero.y,
        focusedHero.flipX,
        focusedHero.getAnimState(),
        focusedHero.flipY
      );

      if (
        ctx.splitDeltaText &&
        ctx.ghostFrames.length > 0 &&
        isGhostActive &&
        time - ctx.lastSplitUpdateMs >= 100
      ) {
        ctx.lastSplitUpdateMs = time;
        const deltaSec = calculateSplitDelta(
          ctx.ghostFrames,
          focusedHero.x,
          focusedHero.y,
          elapsedMs
        );
        const { text, color } = formatSplitDelta(deltaSec);
        if (text !== ctx.lastSplitString) {
          ctx.lastSplitString = text;
          ctx.splitDeltaText.setText(text);
        }
        if (color !== ctx.lastSplitColor) {
          ctx.lastSplitColor = color;
          ctx.splitDeltaText.setColor(color);
        }
      }
    }

    return isGhostActive;
  }

  /**
   * When `levelData.surfableGhost` is true, allows descending heroes to bounce off the
   * active authorGhost's head (`PHYSICS.GHOST_SURF_VY = -520 px/s`).
   * Otherwise ghosts remain strictly non-interactive visual overlays.
   */
  public updateGhostSurfing(isGhostActive: boolean): void {
    const ctx = this.ctx;
    if (!ctx.levelData?.surfableGhost || !isGhostActive || !ctx.ghostHero) {
      return;
    }

    for (const hero of ctx.heroes) {
      if (!hero.active || !hero.body) continue;
      if (
        canGhostSurf(
          {
            x: hero.x,
            y: hero.y,
            vy: hero.body.velocity.y,
            upsideDown: hero.upsideDown,
            hasSurfedThisJump: hero.hasSurfedThisJump
          },
          ctx.ghostHero
        )
      ) {
        hero.setVelocityY(getGhostSurfVelocity(hero.upsideDown));
        hero.hasSurfedThisJump = true;
        hero.isDiving = false;
        gameEvents.emit('hero:ghost_surf', { x: hero.x, y: hero.y });
      }
    }
  }
}
