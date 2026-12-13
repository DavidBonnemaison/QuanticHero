import { PHYSICS } from '../physics/constants';
import type {
  CollapseConfig,
  PhaseTrigger,
  Platform,
  PlatformPhase,
  QuantumCheckpoint
} from '../types';

export interface TunnelResult {
  canTunnel: boolean;
  exitX: number;
  thickness: number;
}

export interface VerticalTunnelResult {
  canTunnel: boolean;
  exitY: number;
  thickness: number;
}

export const CHECKPOINT_TRIGGER_RADIUS = 38;

/**
 * Checks whether a diving hero with tunnel charges can vertically tunnel
 * through a thin platform (height <= 40 px).
 * Requires vy * upsideDown >= PHYSICS.DIVE_VY * 0.85.
 */
export function checkVerticalDiveTunnel(
  heroX: number,
  heroY: number,
  heroWidth: number,
  heroHeight: number,
  vy: number,
  upsideDown: number,
  platform: Platform
): VerticalTunnelResult | null {
  if (platform.kind === 'wall') {
    return null;
  }
  if (vy * upsideDown < PHYSICS.DIVE_VY * 0.85) {
    return null;
  }

  const heroLeft = heroX - heroWidth / 2;
  const heroRight = heroX + heroWidth / 2;
  const heroTop = heroY - heroHeight / 2;
  const heroBottom = heroY + heroHeight / 2;

  const platLeft = platform.x;
  const platRight = platform.x + platform.width;
  const platTop = platform.y;
  const platBottom = platform.y + platform.height;

  const horizontalOverlap = heroRight > platLeft + 2 && heroLeft < platRight - 2;
  if (!horizontalOverlap) {
    return null;
  }

  const thickness = platform.height;

  if (upsideDown === 1) {
    const isAdjacent = platTop >= heroTop && platTop <= heroBottom + 16;
    if (!isAdjacent) return null;

    if (thickness <= 40) {
      return {
        canTunnel: true,
        exitY: platBottom + heroHeight / 2 + 4,
        thickness
      };
    }
    return {
      canTunnel: false,
      exitY: heroY,
      thickness
    };
  }

  // Inverted gravity: diving upward toward the underside of the platform
  const isAdjacent = platBottom <= heroBottom && platBottom >= heroTop - 16;
  if (!isAdjacent) return null;

  if (thickness <= 40) {
    return {
      canTunnel: true,
      exitY: platTop - heroHeight / 2 - 4,
      thickness
    };
  }
  return {
    canTunnel: false,
    exitY: heroY,
    thickness
  };
}

/**
 * Pure check for whether a physical action event should flip global Cyan <-> Magenta phase
 * given a level's `phaseTrigger` (defaults to `'jump'`).
 */
export function shouldTogglePhaseOnEvent(
  phaseTrigger: PhaseTrigger | undefined,
  event: 'jump' | 'wall' | 'dive'
): boolean {
  return (phaseTrigger ?? 'jump') === event;
}

/**
 * Finds the highest checkpoint index reached by a hero (monotonic progression).
 */
export function findReachedCheckpointIndex(
  heroX: number,
  heroY: number,
  checkpoints: QuantumCheckpoint[],
  currentIndex: number,
  radius = CHECKPOINT_TRIGGER_RADIUS
): number {
  let bestIdx = currentIndex;
  for (let i = 0; i < checkpoints.length; i++) {
    const cp = checkpoints[i];
    if (i > bestIdx && Math.hypot(heroX - cp.x, heroY - cp.y) <= radius) {
      bestIdx = i;
    }
  }
  return bestIdx;
}

/**
 * Checks whether a hero pressing against a screen boundary can quantum-tunnel
 * through the frame of the screen to the opposite edge.
 */
export function checkScreenEdgeTunnel(
  heroX: number,
  dir: 'left' | 'right',
  levelWidth: number
): TunnelResult | null {
  if (dir === 'right' && heroX >= levelWidth - 24) {
    return {
      canTunnel: true,
      exitX: 28,
      thickness: 0
    };
  }
  if (dir === 'left' && heroX <= 24) {
    return {
      canTunnel: true,
      exitX: levelWidth - 28,
      thickness: 0
    };
  }
  return null;
}

/**
 * Checks whether a hero pressing against a platform (or screen edge when platform is null)
 * can quantum-tunnel through it.
 * Condition: platform thickness in movement direction must be <= 80 px,
 * or hero is pressing against the screen boundary (x <= 24 or x >= levelWidth - 24).
 */
export function checkTunnelObstacle(
  heroX: number,
  heroY: number,
  heroWidth: number,
  heroHeight: number,
  dir: 'left' | 'right',
  platform: Platform | null,
  levelWidth?: number
): TunnelResult | null {
  if (!platform) {
    if (levelWidth !== undefined) {
      return checkScreenEdgeTunnel(heroX, dir, levelWidth);
    }
    return null;
  }

  const heroLeft = heroX - heroWidth / 2;
  const heroRight = heroX + heroWidth / 2;
  const heroTop = heroY - heroHeight / 2;
  const heroBottom = heroY + heroHeight / 2;

  const platLeft = platform.x;
  const platRight = platform.x + platform.width;
  const platTop = platform.y;
  const platBottom = platform.y + platform.height;

  // Vertical overlap verification
  const verticalOverlap = heroBottom > platTop + 2 && heroTop < platBottom - 2;
  if (!verticalOverlap) {
    return null;
  }

  const thickness = platform.width;

  if (dir === 'right') {
    // Platform is in front to the right of the hero
    const isAdjacent = platLeft >= heroLeft && platLeft <= heroRight + 16;
    if (!isAdjacent) return null;

    if (thickness <= 80) {
      return {
        canTunnel: true,
        exitX: platRight + heroWidth / 2 + 4,
        thickness
      };
    }
    return {
      canTunnel: false,
      exitX: heroX,
      thickness
    };
  }

  // dir === 'left'
  // Platform is in front to the left of the hero
  const isAdjacent = platRight <= heroRight && platRight >= heroLeft - 16;
  if (!isAdjacent) return null;

  if (thickness <= 80) {
    return {
      canTunnel: true,
      exitX: platLeft - heroWidth / 2 - 4,
      thickness
    };
  }
  return {
    canTunnel: false,
    exitX: heroX,
    thickness
  };
}

export interface PauliHeroCandidate {
  id: number;
  x: number;
  y: number;
  pauliGraceUntil?: number;
  upsideDown?: number;
}

export interface PauliRepulsionEvent {
  heroAId: number;
  heroBId: number;
  impulseA: { vx: number; vy: number };
  impulseB: { vx: number; vy: number };
  newGraceUntil: number;
}

/**
 * Evaluates Pauli Exclusion repulsion between all active hero clones.
 * Threshold: distance < 75 px.
 * Ejection impulse: +/- 620 px/s on X and -580 px/s on Y (multiplied by upsideDown).
 * Grace period: 500 ms.
 */
export function checkPauliRepulsion(
  heroes: PauliHeroCandidate[],
  currentTime: number,
  minDistance = 75,
  graceMs = 500
): PauliRepulsionEvent[] {
  const events: PauliRepulsionEvent[] = [];

  for (let i = 0; i < heroes.length; i++) {
    for (let j = i + 1; j < heroes.length; j++) {
      const heroA = heroes[i];
      const heroB = heroes[j];

      if (
        (heroA.pauliGraceUntil !== undefined && currentTime < heroA.pauliGraceUntil) ||
        (heroB.pauliGraceUntil !== undefined && currentTime < heroB.pauliGraceUntil)
      ) {
        continue;
      }

      const dx = heroB.x - heroA.x;
      const dy = heroB.y - heroA.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < minDistance) {
        const signX = dx >= 0 ? 1 : -1;
        const upA = heroA.upsideDown ?? 1;
        const upB = heroB.upsideDown ?? 1;

        events.push({
          heroAId: heroA.id,
          heroBId: heroB.id,
          impulseA: {
            vx: -620 * signX,
            vy: -580 * upA
          },
          impulseB: {
            vx: 620 * signX,
            vy: -580 * upB
          },
          newGraceUntil: currentTime + graceMs
        });
      }
    }
  }

  return events;
}

/**
 * Toggles phase between cyan and magenta.
 */
export function togglePhase(currentPhase: PlatformPhase): PlatformPhase {
  return currentPhase === 'cyan' ? 'magenta' : 'cyan';
}

export interface DecayPlatformState {
  timerMs: number;
  decayMs: number;
  triggered: boolean;
  collapsed: boolean;
  respawnTimerMs?: number;
  decayPaused?: boolean;
}

export interface DecayPlatformUpdate {
  collapsed: boolean;
  alpha: number;
  solid: boolean;
  shaking: boolean;
}

/**
 * Updates radioactive half-life decay platform state.
 * Under time dilation, effective timer advances at 25% speed.
 * When decayPaused is true (Quantum Pinning), decay timer progression is frozen.
 */
export function updateDecayPlatform(
  state: DecayPlatformState,
  deltaMs: number,
  timeDilationFactor = 1.0
): DecayPlatformUpdate {
  if (state.decayPaused) {
    return {
      collapsed: state.collapsed,
      alpha: state.collapsed ? 0 : 1.0,
      solid: !state.collapsed,
      shaking: false
    };
  }

  if (!state.triggered) {
    return { collapsed: false, alpha: 1.0, solid: true, shaking: false };
  }

  if (state.triggered && !state.collapsed) {
    state.timerMs += deltaMs * timeDilationFactor;
    if (state.timerMs >= state.decayMs) {
      state.collapsed = true;
      return { collapsed: true, alpha: 0, solid: false, shaking: false };
    }
    // Trembling / blinking phase
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(state.timerMs * 0.04));
    return { collapsed: false, alpha, solid: true, shaking: true };
  }

  // Already collapsed - check respawn if enabled
  if (state.respawnTimerMs !== undefined) {
    state.respawnTimerMs += deltaMs * timeDilationFactor;
    if (state.respawnTimerMs >= 2500) {
      state.collapsed = false;
      state.triggered = false;
      state.timerMs = 0;
      state.respawnTimerMs = 0;
      return { collapsed: false, alpha: 1.0, solid: true, shaking: false };
    }
  }

  return { collapsed: true, alpha: 0, solid: false, shaking: false };
}

/**
 * Calculates gravitational collapse step (narrowing spike bars).
 * Divides speed by 4 under time dilation.
 */
export function calculateCollapse(
  collapse: CollapseConfig,
  elapsedMs: number,
  deltaMs: number,
  timeDilationFactor = 1.0
): { active: boolean; stepY: number } {
  if (elapsedMs <= collapse.delayMs) {
    return { active: false, stepY: 0 };
  }
  const effectiveSpeed = collapse.speedY * timeDilationFactor;
  const stepY = effectiveSpeed * (deltaMs / 1000);
  return { active: true, stepY };
}
