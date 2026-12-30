import {
  type DecayPlatformState,
  calculateCollapse,
  checkPauliRepulsion,
  checkTunnelObstacle,
  updateDecayPlatform
} from '../mechanics/quantumMechanics';
import { PHYSICS } from '../physics/constants';
import { applyToroidalScreenWrap, getScreenWrapAxes } from '../physics/entanglementTether';
import {
  computeWormholeExit,
  getPlasmaBounceVelocity,
  isHeroInWormholeInlet,
  isHeroOverlappingRect,
  stepGasUpdraft
} from '../physics/matterStates';
import {
  type MovingPlatformSimState,
  applyLowGravity,
  clampFallVelocity,
  createMovingPlatformState,
  getAsymmetricGravityMultiplier,
  getCollapseBounds,
  isHeroOnPressurePlate,
  stepHeroControl,
  stepMovingPlatform
} from '../physics/stepHeroPhysics';
import {
  BUMPER_COOLDOWN_MS,
  computeBumperImpulse,
  computeGravityWellAccel,
  resolveLocalGravity
} from '../physics/zeroButtonMechanics';
import { type GhostFrame, compressTrajectory, decompressTrajectory } from '../tools/GhostRecorder';
import type {
  CollapseConfig,
  DirectionalBumper,
  Door,
  EntanglementConfig,
  Gate,
  GravityWell,
  LevelData,
  LocalGravityZone,
  Particle,
  PhaseTrigger,
  Platform,
  PressurePlate,
  Spike,
  TetherPylon,
  Wormhole
} from '../types';

export interface SimHeroState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  touchingGround: boolean;
  recoilTimer: number;
  recoilVx: number;
  velocityMultiplier: number;
  upsideDown: number;
  timeMs: number;
  flipX: boolean;
  animState: 'idle' | 'left' | 'right' | 'jump';
  currentPhase?: 'cyan' | 'magenta';
  gravityMultiplier?: number;
  tunnelCharges?: number;
  isPauliCharged?: boolean;
  hasClone?: boolean;
  timeDilationUntilMs?: number;
  collapseOffsetY?: number;
  activeGates?: string[];
  triggeredPlates?: string[];
  collectedParticleIndices?: number[];
  decayStates?: Record<number, DecayPlatformState>;
  movingPlatforms?: Record<number, MovingPlatformSimState>;
  pauliGraceUntil?: number;
  groundedPlatformIndex?: number;
  lastGroundedTimeMs?: number;
  lastJumpPressedTimeMs?: number;
  hasJumpedSinceGrounded?: boolean;
  prevJumpPressed?: boolean;
  jumpCutApplied?: boolean;
  isDiving?: boolean;
  lastDiveEndTimeMs?: number;
  waveDashUntilMs?: number;
  hasCondenseAbility?: boolean;
  broglieScaffolds?: Array<{
    x: number;
    y: number;
    width: number;
    height: number;
    expiresAtMs: number;
  }>;
  wormholeCooldownUntil?: number;
  bumperCooldownUntil?: number;
  baseUpsideDown?: number;
}

export interface SimInput {
  left: boolean;
  right: boolean;
  jump: boolean;
  dive?: boolean;
  condense?: boolean;
}

export interface SimWorld {
  width: number;
  height: number;
  gravityY?: number;
  platforms: Platform[];
  spikes?: Spike[];
  particles?: Particle[];
  gates?: Gate[];
  pressurePlates?: PressurePlate[];
  collapse?: CollapseConfig;
  bounceWalls?: boolean;
  /** Enforce 4-sided solid platform underside head-bonk (defaults to true to match Phaser). */
  solidUnderside?: boolean;
  wormholes?: Wormhole[];
  screenWrap?: boolean | 'horizontal' | 'vertical' | 'both';
  entanglement?: EntanglementConfig;
  tetherPylons?: TetherPylon[];
  phaseTrigger?: PhaseTrigger;
  directionalBumpers?: DirectionalBumper[];
  gravityWells?: GravityWell[];
  localGravityZones?: LocalGravityZone[];
}

export interface TrajectoryPoint {
  x: number;
  y: number;
  t: number;
}

export interface SimulationResult {
  success: boolean;
  totalTimeMs: number;
  frames: GhostFrame[];
  path: TrajectoryPoint[];
  authorGhost: string;
  authorTime: number;
  failureReason?: string;
  finalHeroState: SimHeroState;
}

/**
 * Creates initial hero state positioned on a platform or coordinates.
 */
export function createInitialHeroState(
  x: number,
  y: number,
  velocityMultiplier = 1,
  upsideDown = 1
): SimHeroState {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    touchingGround: true,
    recoilTimer: 0,
    recoilVx: 0,
    velocityMultiplier,
    upsideDown,
    timeMs: 0,
    flipX: false,
    animState: 'idle',
    currentPhase: 'cyan',
    gravityMultiplier: 1,
    activeGates: [],
    triggeredPlates: [],
    isPauliCharged: false,
    pauliGraceUntil: 0,
    collectedParticleIndices: [],
    decayStates: {},
    movingPlatforms: {}
  };
}

/**
 * Executes a single discrete physics frame (60 Hz / DELTA_FIXED_MS) replicating Hero.ts & GameScene.ts.
 */
export function stepSimulation(
  hero: SimHeroState,
  input: SimInput,
  world: SimWorld,
  deltaMs: number = PHYSICS.DELTA_FIXED_MS
): SimHeroState {
  const next: SimHeroState = { ...hero, timeMs: hero.timeMs + deltaMs };
  const mult = next.velocityMultiplier;
  const timeDilationFactor =
    next.timeDilationUntilMs && next.timeMs < next.timeDilationUntilMs ? 0.25 : 1.0;

  // 0a. Step moving platforms
  const nextMovingPlatforms: Record<number, MovingPlatformSimState> = {
    ...(hero.movingPlatforms ?? {})
  };
  for (let idx = 0; idx < world.platforms.length; idx++) {
    const p = world.platforms[idx];
    if (p.movesTo) {
      const prevMp = nextMovingPlatforms[idx] ?? createMovingPlatformState(p, idx);
      nextMovingPlatforms[idx] = stepMovingPlatform(prevMp, deltaMs, timeDilationFactor);
    }
  }
  next.movingPlatforms = nextMovingPlatforms;

  // 0b. Step radioactive decay platforms via shared updateDecayPlatform
  const nextDecayStates: Record<number, DecayPlatformState> = {};
  if (hero.decayStates) {
    for (const [key, st] of Object.entries(hero.decayStates)) {
      nextDecayStates[Number(key)] = { ...st };
    }
  }
  for (let idx = 0; idx < world.platforms.length; idx++) {
    const p = world.platforms[idx];
    if (p.decayMs && p.decayMs > 0) {
      const ds: DecayPlatformState = nextDecayStates[idx] ?? {
        timerMs: 0,
        decayMs: p.decayMs,
        triggered: false,
        collapsed: false,
        respawnTimerMs: 0
      };
      updateDecayPlatform(ds, deltaMs, timeDilationFactor);
      nextDecayStates[idx] = ds;
    }
  }
  next.decayStates = nextDecayStates;

  const getEffectivePlatform = (p: Platform, idx: number): Platform => {
    const mp = nextMovingPlatforms[idx];
    return mp ? { ...p, x: mp.x, y: mp.y } : p;
  };

  // 1. Recoil timer & control update (shared framerate-independent physics core)
  if (next.touchingGround) {
    next.lastGroundedTimeMs = next.timeMs;
    next.hasJumpedSinceGrounded = false;
    next.jumpCutApplied = false;
    if (next.isDiving) {
      next.isDiving = false;
      next.lastDiveEndTimeMs = next.timeMs;
    }
  }

  const ctrl = stepHeroControl(
    {
      vx: next.vx,
      vy: next.vy,
      touchingGround: next.touchingGround,
      recoilTimer: next.recoilTimer,
      recoilVx: next.recoilVx,
      velocityMultiplier: mult,
      upsideDown: next.upsideDown,
      flipX: next.flipX,
      animState: next.animState,
      isActive: true,
      nowMs: next.timeMs,
      lastGroundedTimeMs: next.lastGroundedTimeMs,
      lastJumpPressedTimeMs: next.lastJumpPressedTimeMs,
      hasJumpedSinceGrounded: next.hasJumpedSinceGrounded,
      prevJumpPressed: next.prevJumpPressed,
      jumpCutApplied: next.jumpCutApplied,
      isDiving: next.isDiving,
      lastDiveEndTimeMs: next.lastDiveEndTimeMs,
      waveDashUntilMs: next.waveDashUntilMs
    },
    input,
    deltaMs
  );
  next.vx = ctrl.vx;
  next.vy = ctrl.vy;
  next.recoilTimer = ctrl.recoilTimer;
  next.recoilVx = ctrl.recoilVx;
  next.flipX = ctrl.flipX;
  next.animState = ctrl.animState;

  const hasPhasedEntities =
    world.platforms.some((p) => Boolean(p.phase)) ||
    (world.spikes?.some((s) => Boolean(s.phase)) ?? false);
  const phaseTrigger = world.phaseTrigger ?? 'jump';
  const togglePhase = () => {
    if (hasPhasedEntities) {
      next.currentPhase = next.currentPhase === 'cyan' ? 'magenta' : 'cyan';
    }
  };

  if (ctrl.jumped) {
    next.touchingGround = false;
    next.hasJumpedSinceGrounded = true;
    next.jumpCutApplied = false;
    next.lastJumpPressedTimeMs = Number.NEGATIVE_INFINITY;
    next.lastGroundedTimeMs = Number.NEGATIVE_INFINITY;
    next.isDiving = false;
    if (ctrl.waveDashed) {
      next.waveDashUntilMs = next.timeMs + PHYSICS.WAVE_DASH_DURATION_MS;
      next.lastDiveEndTimeMs = Number.NEGATIVE_INFINITY;
    }
    if (phaseTrigger === 'jump') {
      togglePhase();
    }
  } else {
    if (ctrl.dived) {
      next.isDiving = true;
      if (phaseTrigger === 'dive') {
        togglePhase();
      }
    }
    if (ctrl.jumpCut) {
      next.jumpCutApplied = true;
    }
    const jumpJustPressed = input.jump && !(next.prevJumpPressed ?? false);
    if (!next.touchingGround && jumpJustPressed) {
      next.lastJumpPressedTimeMs = next.timeMs;
    }
  }
  next.prevJumpPressed = input.jump;

  // 2. Physics integration (local gravity zones + gravity wells + asymmetric gravity + terminal velocity)
  const dt = deltaMs / 1000;
  let localGravScale = 1;
  if (world.localGravityZones && world.localGravityZones.length > 0) {
    const resolved = resolveLocalGravity(next.x, next.y, world.localGravityZones);
    if (resolved.active) {
      if (next.baseUpsideDown === undefined) {
        next.baseUpsideDown = next.upsideDown === -1 ? -1 : 1;
      }
      next.upsideDown = resolved.gravitySign;
      localGravScale = resolved.gravityScale;
    } else if (next.baseUpsideDown !== undefined) {
      next.upsideDown = next.baseUpsideDown;
      next.baseUpsideDown = undefined;
    }
  }

  if (world.gravityWells && world.gravityWells.length > 0) {
    let totalAx = 0;
    let totalAy = 0;
    for (const well of world.gravityWells) {
      const { ax, ay } = computeGravityWellAccel(next.x, next.y, well);
      totalAx += ax;
      totalAy += ay;
    }
    if (totalAx !== 0 || totalAy !== 0) {
      next.vx += totalAx * dt;
      next.vy += totalAy * dt;
    }
  }

  const gravityMultiplier = (next.gravityMultiplier ?? 1) * localGravScale;
  const asymFactor = getAsymmetricGravityMultiplier(next.vy, next.upsideDown, next.touchingGround);
  const gravity =
    (world.gravityY ?? PHYSICS.GRAVITY_Y) * gravityMultiplier * asymFactor * next.upsideDown;
  next.vy = clampFallVelocity(next.vy + gravity * dt, next.upsideDown, Boolean(next.isDiving));

  let carryDx = 0;
  if (hero.touchingGround && hero.groundedPlatformIndex !== undefined) {
    const groundedMp = nextMovingPlatforms[hero.groundedPlatformIndex];
    if (groundedMp) {
      carryDx = groundedMp.dx;
    }
  }

  let newX = next.x + next.vx * dt + carryDx;
  let newY = next.y + next.vy * dt;

  // 3. Scene Boundary collisions (walls and ceiling)
  const halfW = PHYSICS.HERO_WIDTH / 2;
  const halfH = PHYSICS.HERO_HEIGHT / 2;
  const wrapAxes = getScreenWrapAxes(world.screenWrap);

  // Left wall (x = 0)
  if (!wrapAxes.horizontal && newX - halfW <= 0) {
    newX = halfW;
    if (world.bounceWalls !== false) {
      if (next.recoilVx <= 0) {
        next.recoilVx = PHYSICS.WALL_RECOIL_VX * mult;
        next.recoilTimer = PHYSICS.WALL_RECOIL_TIMER_MS;
        if (next.touchingGround) {
          next.vy = PHYSICS.WALL_RECOIL_VY_JUMP * next.upsideDown;
        } else if (next.vy * next.upsideDown > -50) {
          next.vy = PHYSICS.WALL_RECOIL_VY * next.upsideDown;
        }
        if (phaseTrigger === 'wall') togglePhase();
      }
    } else {
      next.vx = 0;
    }
  }

  // Right wall (x = world.width)
  if (!wrapAxes.horizontal && newX + halfW >= world.width) {
    newX = world.width - halfW;
    if (world.bounceWalls !== false) {
      if (next.recoilVx >= 0) {
        next.recoilVx = -PHYSICS.WALL_RECOIL_VX * mult;
        next.recoilTimer = PHYSICS.WALL_RECOIL_TIMER_MS;
        if (next.touchingGround) {
          next.vy = PHYSICS.WALL_RECOIL_VY_JUMP * next.upsideDown;
        } else if (next.vy * next.upsideDown > -50) {
          next.vy = PHYSICS.WALL_RECOIL_VY * next.upsideDown;
        }
        if (phaseTrigger === 'wall') togglePhase();
      }
    } else {
      next.vx = 0;
    }
  }

  // Neon internal bounce walls (kind === 'wall')
  for (const p of world.platforms) {
    if (p.kind === 'wall') {
      const vOverlap = newY + halfH > p.y && newY - halfH < p.y + p.height;
      if (vOverlap) {
        const hOverlap = newX + halfW >= p.x && newX - halfW <= p.x + p.width;
        if (hOverlap) {
          const prevTop = hero.y - halfH;
          const prevBottom = hero.y + halfH;
          const insideX = newX + halfW > p.x + 4 && newX - halfW < p.x + p.width - 4;
          // Underside cap head-bonk (matches Phaser 4-sided static body)
          if (insideX && prevTop >= p.y + p.height - 8 && next.vy < 0) {
            newY = p.y + p.height + halfH;
            next.vy = Math.max(0, next.vy);
            continue;
          }
          // Top cap landing (do not wall-kick horizontally when dropping onto the top edge)
          if (insideX && prevBottom <= p.y + 8 && next.vy >= 0) {
            newY = p.y - halfH;
            next.vy = 0;
            continue;
          }
          const wallCenterX = p.x + p.width / 2;
          if (hero.x < wallCenterX) {
            newX = p.x - halfW;
            next.recoilVx = -PHYSICS.WALL_RECOIL_VX * mult;
            next.recoilTimer = PHYSICS.WALL_RECOIL_TIMER_MS;
            next.vy = -400 * next.upsideDown;
          } else {
            newX = p.x + p.width + halfW;
            next.recoilVx = PHYSICS.WALL_RECOIL_VX * mult;
            next.recoilTimer = PHYSICS.WALL_RECOIL_TIMER_MS;
            next.vy = -400 * next.upsideDown;
          }
          if (phaseTrigger === 'wall') togglePhase();
        }
      }
    }
  }

  // Ceiling (y = 0)
  if (!wrapAxes.vertical && newY - halfH <= 0) {
    newY = halfH;
    if (next.upsideDown === 1 && next.vy < 50) {
      next.vy = PHYSICS.CEILING_BOUNCE_VY;
    } else if (next.upsideDown === -1 && next.vy > -50) {
      next.vy = -PHYSICS.CEILING_BOUNCE_VY;
    }
  }

  // 4. In-flight airborne particle collection
  if (world.particles && world.particles.length > 0) {
    const collected = new Set(next.collectedParticleIndices ?? []);
    for (let i = 0; i < world.particles.length; i++) {
      if (collected.has(i)) continue;
      const part = world.particles[i];
      const distX = Math.abs(newX - part.x);
      const distY = Math.abs(newY - part.y);

      if (distX < halfW + 18 && distY < halfH + 18) {
        collected.add(i);
        next.collectedParticleIndices = Array.from(collected);

        if (part.type === 'speed') {
          next.velocityMultiplier = PHYSICS.HERO_SPEED_BOOST;
        } else if (part.type === 'lowGravity') {
          next.gravityMultiplier = applyLowGravity(next.gravityMultiplier ?? 1);
        } else if (part.type === 'antiGravity') {
          next.upsideDown = -next.upsideDown;
        } else if (part.type === 'tunnel') {
          next.tunnelCharges = 1;
        } else if (part.type === 'pauli') {
          next.isPauliCharged = true;
          next.pauliGraceUntil = next.timeMs + 500;
        } else if (part.type === 'duplicate') {
          next.hasClone = true;
        } else if (part.type === 'timeDilation') {
          next.timeDilationUntilMs = next.timeMs + PHYSICS.TIME_DILATION_DURATION_MS;
        } else if (part.type === 'condense') {
          next.hasCondenseAbility = true;
        }
      }
    }
  }

  // 4b. De Broglie wave crystallization (solidify trail into temporary scaffold mid-air)
  let activeScaffolds = (hero.broglieScaffolds ?? []).filter((s) => next.timeMs < s.expiresAtMs);
  if (input.condense && next.hasCondenseAbility && !next.touchingGround) {
    const scaffoldWidth = 72;
    const scaffoldHeight = 14;
    const scaffoldY = next.upsideDown === 1 ? newY + halfH + 2 : newY - halfH - scaffoldHeight - 2;
    activeScaffolds = [
      ...activeScaffolds,
      {
        x: newX - scaffoldWidth / 2,
        y: scaffoldY,
        width: scaffoldWidth,
        height: scaffoldHeight,
        expiresAtMs: next.timeMs + PHYSICS.BROGLIE_SCAFFOLD_DURATION_MS
      }
    ];
  }
  next.broglieScaffolds = activeScaffolds;

  // Update gravitational collapse offset (slowed during time dilation)
  if (world.collapse) {
    const activeDilation =
      next.timeDilationUntilMs && next.timeMs < next.timeDilationUntilMs ? 0.25 : 1.0;
    const { active, stepY } = calculateCollapse(
      world.collapse,
      next.timeMs,
      deltaMs,
      activeDilation
    );
    if (active && stepY > 0) {
      next.collapseOffsetY = (next.collapseOffsetY ?? 0) + stepY;
    }
  }

  // 5. Quantum Tunneling obstacle check (shared checkTunnelObstacle)
  let tunneledPlatformIdx = -1;
  if (next.tunnelCharges && next.tunnelCharges > 0) {
    const dir = input.left
      ? 'left'
      : input.right
        ? 'right'
        : next.vx > 0
          ? 'right'
          : next.vx < 0
            ? 'left'
            : null;
    if (dir) {
      for (let idx = 0; idx < world.platforms.length; idx++) {
        const effP = getEffectivePlatform(world.platforms[idx], idx);
        const result = checkTunnelObstacle(newX, newY, 40, 40, dir, effP);
        if (result?.canTunnel) {
          newX = result.exitX;
          next.tunnelCharges--;
          tunneledPlatformIdx = idx;
          break;
        }
      }
    }
  }

  // 5b. Pressure plates detection (shared 16x20 hitbox via isHeroOnPressurePlate)
  if (world.pressurePlates && world.pressurePlates.length > 0) {
    for (const pl of world.pressurePlates) {
      const isOnPlate = isHeroOnPressurePlate(newX, newY, pl);

      if (isOnPlate) {
        if (!next.activeGates?.includes(pl.targetGateId)) {
          next.activeGates = [...(next.activeGates ?? []), pl.targetGateId];
        }
        if (!next.triggeredPlates?.includes(pl.id)) {
          next.triggeredPlates = [...(next.triggeredPlates ?? []), pl.id];
        }
      } else if (pl.requireLock) {
        const platIdx = world.platforms.findIndex(
          (p) =>
            pl.x + pl.width > p.x && pl.x < p.x + p.width && Math.abs(pl.y + pl.height - p.y) <= 10
        );
        const platUnder = platIdx >= 0 ? world.platforms[platIdx] : undefined;
        const platIntangible =
          Boolean(platUnder?.phase && next.currentPhase && platUnder.phase !== next.currentPhase) ||
          Boolean(
            platUnder?.decayMs && platUnder.decayMs > 0 && nextDecayStates[platIdx]?.collapsed
          ) ||
          Boolean(platUnder?.decayMs && platUnder.decayMs > 0);
        if (!next.hasClone || platIntangible) {
          next.activeGates = (next.activeGates ?? []).filter((id) => id !== pl.targetGateId);
        }
      }
    }
  }

  // 5c. Gates barrier collision (solid if not unlocked)
  if (world.gates && world.gates.length > 0) {
    for (const g of world.gates) {
      if (next.activeGates?.includes(g.id)) continue;
      const vOverlap = newY + halfH > g.y && newY - halfH < g.y + g.height;
      if (vOverlap) {
        const hOverlap = newX + halfW >= g.x && newX - halfW <= g.x + g.width;
        if (hOverlap) {
          if (hero.x < g.x + g.width / 2) {
            newX = g.x - halfW;
            next.vx = 0;
          } else {
            newX = g.x + g.width + halfW;
            next.vx = 0;
          }
        }
      }
    }
  }

  // 5d. Solid platform horizontal wall collision (e.g. ceiling-to-floor tunneling barriers)
  for (let idx = 0; idx < world.platforms.length; idx++) {
    if (idx === tunneledPlatformIdx) continue;
    const p = getEffectivePlatform(world.platforms[idx], idx);
    if (p.kind === 'wall' || p.matterState === 'gas' || p.ephemeral || p.height < 60) continue;
    if (p.phase && next.currentPhase && p.phase !== next.currentPhase) continue;
    if (p.decayMs && p.decayMs > 0 && nextDecayStates[idx]?.collapsed) continue;
    const vOverlap = newY + halfH > p.y + 8 && newY - halfH < p.y + p.height - 8;
    if (vOverlap) {
      const hOverlap = newX + halfW > p.x && newX - halfW < p.x + p.width;
      if (hOverlap) {
        if (hero.x < p.x + p.width / 2) {
          newX = p.x - halfW;
          next.vx = 0;
        } else {
          newX = p.x + p.width + halfW;
          next.vx = 0;
        }
      }
    }
  }

  // 6. Platform landing & ground check
  let landed = false;
  let landedPlatformIndex: number | undefined;
  if (next.upsideDown === 1) {
    const prevBottom = hero.y + halfH;
    const nextBottom = newY + halfH;

    for (let idx = 0; idx < world.platforms.length; idx++) {
      const p = getEffectivePlatform(world.platforms[idx], idx);
      if (p.kind === 'wall' || p.matterState === 'gas') continue;

      // Phase Shift filter: non-active phase platforms are intangible
      if (p.phase && next.currentPhase && p.phase !== next.currentPhase) {
        continue;
      }

      // Half-life decay filter: platform collapsed after decayMs
      if (p.decayMs && p.decayMs > 0 && nextDecayStates[idx]?.collapsed) {
        continue;
      }

      // Horizontal overlap check with body width
      const heroLeft = newX - halfW;
      const heroRight = newX + halfW;
      const pLeft = p.x;
      const pRight = p.x + p.width;

      if (heroRight > pLeft && heroLeft < pRight) {
        // Landing from above or already standing
        const mpDy = nextMovingPlatforms[idx]?.dy ?? 0;
        if (
          next.vy >= 0 &&
          prevBottom <= p.y + 12 + Math.abs(mpDy) &&
          nextBottom >= p.y - 2 - Math.abs(mpDy)
        ) {
          newY = p.y - halfH;
          landedPlatformIndex = idx;
          if (p.matterState === 'plasma') {
            next.vy = getPlasmaBounceVelocity(next.upsideDown);
            next.isDiving = false;
            landed = false;
          } else {
            next.vy = 0;
            landed = true;
          }

          // Trigger decay platform on contact
          if (
            p.decayMs &&
            p.decayMs > 0 &&
            nextDecayStates[idx] &&
            !nextDecayStates[idx].triggered
          ) {
            nextDecayStates[idx] = { ...nextDecayStates[idx], triggered: true };
          }
          break;
        }
      }
    }
  } else {
    // upsideDown === -1: hero stands against underside of platform
    const prevTop = hero.y - halfH;
    const nextTop = newY - halfH;

    for (let idx = 0; idx < world.platforms.length; idx++) {
      const p = getEffectivePlatform(world.platforms[idx], idx);
      if (p.kind === 'wall' || p.matterState === 'gas') continue;

      if (p.phase && next.currentPhase && p.phase !== next.currentPhase) {
        continue;
      }

      if (p.decayMs && p.decayMs > 0 && nextDecayStates[idx]?.collapsed) {
        continue;
      }

      const heroLeft = newX - halfW;
      const heroRight = newX + halfW;
      const pLeft = p.x;
      const pRight = p.x + p.width;

      if (heroRight > pLeft && heroLeft < pRight) {
        const pBottom = p.y + p.height;
        const mpDy = nextMovingPlatforms[idx]?.dy ?? 0;
        if (
          next.vy <= 0 &&
          prevTop >= pBottom - 12 - Math.abs(mpDy) &&
          nextTop <= pBottom + 2 + Math.abs(mpDy)
        ) {
          newY = pBottom + halfH;
          landedPlatformIndex = idx;
          if (p.matterState === 'plasma') {
            next.vy = getPlasmaBounceVelocity(next.upsideDown);
            next.isDiving = false;
            landed = false;
          } else {
            next.vy = 0;
            landed = true;
          }
          if (
            p.decayMs &&
            p.decayMs > 0 &&
            nextDecayStates[idx] &&
            !nextDecayStates[idx].triggered
          ) {
            nextDecayStates[idx] = { ...nextDecayStates[idx], triggered: true };
          }
          break;
        }
      }
    }
  }

  // 6a. Solid platform underside head-bonk (matches Phaser 4-sided static colliders)
  if (!landed && world.solidUnderside !== false) {
    const prevHeroLeft = hero.x - halfW;
    const prevHeroRight = hero.x + halfW;
    const heroLeft = newX - halfW;
    const heroRight = newX + halfW;
    if (next.upsideDown === 1 && next.vy < 0) {
      const prevTop = hero.y - halfH;
      const nextTop = newY - halfH;
      for (let idx = 0; idx < world.platforms.length; idx++) {
        if (idx === tunneledPlatformIdx) continue;
        const p = getEffectivePlatform(world.platforms[idx], idx);
        if (
          p.kind === 'wall' ||
          p.matterState === 'gas' ||
          p.matterState === 'liquid' ||
          p.ephemeral ||
          p.cracked ||
          p.movesTo
        ) {
          continue;
        }
        if (p.phase && next.currentPhase && p.phase !== next.currentPhase) continue;
        if (p.decayMs && p.decayMs > 0 && nextDecayStates[idx]?.collapsed) continue;
        const pLeft = p.x;
        const pRight = p.x + p.width;
        const pBottom = p.y + p.height;
        if (
          prevHeroRight > pLeft + 4 &&
          prevHeroLeft < pRight - 4 &&
          heroRight > pLeft + 4 &&
          heroLeft < pRight - 4 &&
          prevTop >= pBottom - 10 &&
          nextTop <= pBottom + 2
        ) {
          newY = pBottom + halfH;
          next.vy = 0;
          break;
        }
      }
    } else if (next.upsideDown === -1 && next.vy > 0) {
      const prevBottom = hero.y + halfH;
      const nextBottom = newY + halfH;
      for (let idx = 0; idx < world.platforms.length; idx++) {
        if (idx === tunneledPlatformIdx) continue;
        const p = getEffectivePlatform(world.platforms[idx], idx);
        if (
          p.kind === 'wall' ||
          p.matterState === 'gas' ||
          p.matterState === 'liquid' ||
          p.ephemeral ||
          p.cracked ||
          p.movesTo
        ) {
          continue;
        }
        if (p.phase && next.currentPhase && p.phase !== next.currentPhase) continue;
        if (p.decayMs && p.decayMs > 0 && nextDecayStates[idx]?.collapsed) continue;
        const pLeft = p.x;
        const pRight = p.x + p.width;
        if (
          prevHeroRight > pLeft + 4 &&
          prevHeroLeft < pRight - 4 &&
          heroRight > pLeft + 4 &&
          heroLeft < pRight - 4 &&
          prevBottom <= p.y + 10 &&
          nextBottom >= p.y - 2
        ) {
          newY = p.y - halfH;
          next.vy = 0;
          break;
        }
      }
    }
  }

  // 6b. Landing on active de Broglie crystallized scaffolds
  if (!landed && activeScaffolds.length > 0) {
    const heroLeft = newX - halfW;
    const heroRight = newX + halfW;
    if (next.upsideDown === 1) {
      const prevBottom = hero.y + halfH;
      const nextBottom = newY + halfH;
      for (const sc of activeScaffolds) {
        if (
          heroRight > sc.x &&
          heroLeft < sc.x + sc.width &&
          next.vy >= 0 &&
          prevBottom <= sc.y + 12 &&
          nextBottom >= sc.y - 2
        ) {
          newY = sc.y - halfH;
          next.vy = 0;
          landed = true;
          break;
        }
      }
    } else {
      const prevTop = hero.y - halfH;
      const nextTop = newY - halfH;
      for (const sc of activeScaffolds) {
        const scBottom = sc.y + sc.height;
        if (
          heroRight > sc.x &&
          heroLeft < sc.x + sc.width &&
          next.vy <= 0 &&
          prevTop >= scBottom - 12 &&
          nextTop <= scBottom + 2
        ) {
          newY = scBottom + halfH;
          next.vy = 0;
          landed = true;
          break;
        }
      }
    }
  }

  // 6d. Noble-gas updraft volumes (matterState === 'gas')
  for (let idx = 0; idx < world.platforms.length; idx++) {
    const p = getEffectivePlatform(world.platforms[idx], idx);
    if (p.matterState !== 'gas') continue;
    if (isHeroOverlappingRect(newX, newY, p, false)) {
      next.vy = stepGasUpdraft(next.vy, dt, next.upsideDown);
      landed = false;
      break;
    }
  }

  // 6e. Momentum-conserving wormholes
  if (
    world.wormholes &&
    world.wormholes.length > 0 &&
    next.timeMs >= (next.wormholeCooldownUntil ?? 0)
  ) {
    for (const wh of world.wormholes) {
      if (isHeroInWormholeInlet(newX, newY, wh)) {
        const exit = computeWormholeExit(next.vx, next.vy, wh);
        newX = exit.x;
        newY = exit.y;
        next.vx = exit.vx;
        next.vy = exit.vy;
        next.isDiving = false;
        landed = false;
        next.wormholeCooldownUntil = next.timeMs + PHYSICS.WORMHOLE_COOLDOWN_MS;
        break;
      }
    }
  }

  // 6e-bis. Directional neon bumpers
  if (
    world.directionalBumpers &&
    world.directionalBumpers.length > 0 &&
    next.timeMs >= (next.bumperCooldownUntil ?? 0)
  ) {
    for (const bumper of world.directionalBumpers) {
      const hitRadius = bumper.radius + 18;
      if (Math.hypot(newX - bumper.x, newY - bumper.y) <= hitRadius) {
        const { vx, vy } = computeBumperImpulse(bumper);
        next.vx = vx;
        next.vy = vy;
        next.recoilVx = vx;
        next.recoilTimer = Math.min(260, PHYSICS.WALL_RECOIL_TIMER_MS);
        next.hasJumpedSinceGrounded = false;
        next.isDiving = false;
        landed = false;
        next.bumperCooldownUntil = next.timeMs + BUMPER_COOLDOWN_MS;
        break;
      }
    }
  }

  // 6f. Toroidal screen-wrap
  if (wrapAxes.horizontal || wrapAxes.vertical) {
    const wrapped = applyToroidalScreenWrap(
      { x: newX, y: newY },
      world.width,
      world.height,
      world.screenWrap
    );
    newX = wrapped.x;
    newY = wrapped.y;
  }

  next.x = newX;
  next.y = newY;
  next.touchingGround = landed;
  next.groundedPlatformIndex = landedPlatformIndex;

  return next;
}

/**
 * Checks if hero is safely grounded on a specific platform.
 */
export function isHeroOnPlatform(hero: SimHeroState, platform: Platform): boolean {
  if (!hero.touchingGround && platform.matterState !== 'plasma') return false;
  let effectivePlatform = platform;
  if (platform.movesTo && hero.movingPlatforms) {
    const mp = Object.values(hero.movingPlatforms).find(
      (m) => m.startX === platform.x && m.startY === platform.y
    );
    if (mp) {
      effectivePlatform = { ...platform, x: mp.x, y: mp.y };
    }
  }
  const halfW = PHYSICS.HERO_WIDTH / 2;
  const halfH = PHYSICS.HERO_HEIGHT / 2;
  const onY =
    hero.upsideDown === 1
      ? Math.abs(hero.y + halfH - effectivePlatform.y) < 4
      : Math.abs(hero.y - halfH - (effectivePlatform.y + effectivePlatform.height)) < 4;
  const onX =
    hero.x + halfW > effectivePlatform.x &&
    hero.x - halfW < effectivePlatform.x + effectivePlatform.width;
  return onY && onX;
}

/**
 * Simulates a single leg transition from current platform to target platform.
 */
export function simulatePlatformTransition(
  startState: SimHeroState,
  fromPlatform: Platform,
  toPlatform: Platform,
  world: SimWorld,
  maxSteps = 600
): { success: boolean; history: SimHeroState[]; inputs: SimInput[]; finalState: SimHeroState } {
  let current = { ...startState };
  const history: SimHeroState[] = [current];
  const inputs: SimInput[] = [];

  // Target landing center
  const targetCenterX = toPlatform.x + toPlatform.width / 2;
  const isTargetRight = targetCenterX > current.x;
  const horizontalGap = isTargetRight
    ? toPlatform.x - (fromPlatform.x + fromPlatform.width)
    : fromPlatform.x - (toPlatform.x + toPlatform.width);
  let usedPauliChasm = false;

  const hasBounceWall = world.platforms.some((p) => p.kind === 'wall');
  const needsWallBounce = hasBounceWall && fromPlatform.y - toPlatform.y > 135;
  const toPlatIdx = world.platforms.indexOf(toPlatform);

  // Detect facing vertical neon-wall chimney pair spanning the climb between fromPlatform and toPlatform
  const chimneyWalls = (() => {
    if (!needsWallBounce) return null;
    const bandMinX = Math.min(fromPlatform.x, toPlatform.x) - 120;
    const bandMaxX =
      Math.max(fromPlatform.x + fromPlatform.width, toPlatform.x + toPlatform.width) + 120;
    const verticalWalls = world.platforms
      .filter((p) => p.kind === 'wall' && p.height >= 160)
      .filter((p) => p.y < fromPlatform.y && p.y + p.height > toPlatform.y + 40);
    let best: { left: Platform; right: Platform; score: number } | null = null;
    for (let i = 0; i < verticalWalls.length; i++) {
      for (let j = 0; j < verticalWalls.length; j++) {
        if (i === j) continue;
        const lw = verticalWalls[i];
        const rw = verticalWalls[j];
        const innerGap = rw.x - (lw.x + lw.width);
        if (innerGap < 100 || innerGap > 220) continue;
        // Shaft must horizontally overlap the transition band
        if (lw.x + lw.width > bandMaxX || rw.x < bandMinX) continue;
        // Walls must overlap vertically along a significant climb band
        const bandTop = Math.max(lw.y, rw.y);
        const bandBot = Math.min(lw.y + lw.height, rw.y + rw.height);
        if (bandBot - bandTop < 140) continue;
        // Prefer the chimney whose exit height is closest to toPlatform.y
        const midX = (lw.x + lw.width + rw.x) / 2;
        const exitDist =
          Math.abs(bandTop - toPlatform.y) +
          Math.abs(midX - (startState.x + (toPlatform.x + toPlatform.width / 2)) / 2) * 0.4;
        if (!best || exitDist < best.score) {
          best = { left: lw, right: rw, score: exitDist };
        }
      }
    }
    return best ? { left: best.left, right: best.right } : null;
  })();

  let chimneyDir: 1 | -1 =
    startState.x <
    (chimneyWalls
      ? (chimneyWalls.left.x + chimneyWalls.left.width + chimneyWalls.right.x) / 2
      : targetCenterX)
      ? 1
      : -1;

  // Detect wormhole bridging fromPlatform -> toPlatform
  const bridgeWormhole = (world.wormholes ?? []).find((wh) => {
    const inNearFrom =
      wh.inX >= fromPlatform.x - 140 &&
      wh.inX <= fromPlatform.x + fromPlatform.width + 140 &&
      Math.abs(wh.inY - fromPlatform.y) <= 140;
    const outNearTo =
      wh.outX >= toPlatform.x - 180 &&
      wh.outX <= toPlatform.x + toPlatform.width + 180 &&
      Math.abs(wh.outY - toPlatform.y) <= 180;
    return inNearFrom && outNearTo;
  });

  // Detect tall gas updraft column vertically bridging fromPlatform and elevated toPlatform
  const bridgeGas =
    !needsWallBounce && fromPlatform.y - toPlatform.y > 90
      ? world.platforms.find((p) => {
          if (p.matterState !== 'gas' || p.height < 100) return false;
          const minX = Math.min(fromPlatform.x, toPlatform.x) - 40;
          const maxX =
            Math.max(fromPlatform.x + fromPlatform.width, toPlatform.x + toPlatform.width) + 40;
          const vOverlap = p.y <= fromPlatform.y && p.y + p.height >= toPlatform.y;
          return vOverlap && p.x + p.width >= minX && p.x <= maxX;
        })
      : undefined;

  let wallBounced = false;
  let jumped = fromPlatform.matterState === 'plasma' && !current.touchingGround;
  let settled = false;
  let usedWormhole = false;
  let lastCondenseMs = Number.NEGATIVE_INFINITY;
  let condenseCount = 0;
  let retryCount = 0;

  for (let step = 0; step < maxSteps; step++) {
    const input: SimInput = { left: false, right: false, jump: false };
    const halfW = PHYSICS.HERO_WIDTH / 2;
    const halfH = PHYSICS.HERO_HEIGHT / 2;

    const getLivePlatform = (plat: Platform): Platform => {
      if (plat.movesTo && current.movingPlatforms) {
        const mp = Object.values(current.movingPlatforms).find(
          (m) => m.startX === plat.x && m.startY === plat.y
        );
        if (mp) return { ...plat, x: mp.x, y: mp.y };
      }
      return plat;
    };
    const liveFrom = getLivePlatform(fromPlatform);
    const liveTo = getLivePlatform(toPlatform);
    const liveTargetCenterX = liveTo.x + liveTo.width / 2;

    if (current.recoilTimer > 0) {
      wallBounced = true;
      if (current.recoilVx !== 0) {
        chimneyDir = current.recoilVx > 0 ? 1 : -1;
      }
    }

    const avoidJumpForPhase =
      (world.phaseTrigger ?? 'jump') === 'jump' &&
      Boolean(toPlatform.phase) &&
      toPlatform.phase === current.currentPhase &&
      liveTo.y > liveFrom.y + 15;

    // Avoid jumping straight up into the underside of an overhanging ascending platform
    const underOverhang =
      liveTo.y < liveFrom.y - 20 &&
      current.x + halfW > liveTo.x + 2 &&
      current.x - halfW < liveTo.x + liveTo.width - 2;

    // Detect nearby neon wall to kick for wall-triggered phase toggle
    const phaseWall =
      !chimneyWalls &&
      world.phaseTrigger === 'wall' &&
      toPlatform.phase &&
      toPlatform.phase !== current.currentPhase
        ? world.platforms.find((p) => {
            if (p.kind !== 'wall') return false;
            const vOk = p.y < liveFrom.y + 30 && p.y + p.height > liveFrom.y - 240;
            if (!vOk) return false;
            const gapRight = p.x - (liveFrom.x + liveFrom.width);
            const gapLeft = liveFrom.x - (p.x + p.width);
            return Math.max(0, gapRight, gapLeft) <= 320;
          })
        : undefined;

    // Specialized Neon Chimney navigation: walk inside shaft -> jump into far wall -> chain wall-kicks -> exit onto target deck
    if (chimneyWalls) {
      const innerLeft = chimneyWalls.left.x + chimneyWalls.left.width;
      const innerRight = chimneyWalls.right.x;
      const shaftCenterX = (innerLeft + innerRight) / 2;
      const insideShaftX =
        current.x >= innerLeft + halfW + 4 && current.x <= innerRight - halfW - 4;
      const aboveExit = current.y + halfH <= liveTo.y + 6;

      if (current.touchingGround && isHeroOnPlatform(current, toPlatform)) {
        const distToCenter = liveTargetCenterX - current.x;
        if (Math.abs(distToCenter) > 25) {
          if (distToCenter > 0) input.right = true;
          else input.left = true;
        } else {
          settled = true;
        }
      } else if (aboveExit) {
        const exitDx = liveTargetCenterX - current.x;
        if (Math.abs(exitDx) > 10) {
          if (exitDx > 0) input.right = true;
          else input.left = true;
        }
      } else if (current.recoilTimer > 0) {
        if (chimneyDir > 0) input.right = true;
        else input.left = true;
      } else if (current.touchingGround) {
        if (insideShaftX) {
          chimneyDir = current.x <= shaftCenterX ? 1 : -1;
          input.jump = true;
          jumped = true;
          if (chimneyDir > 0) input.right = true;
          else input.left = true;
        } else if (current.x < shaftCenterX) {
          if (
            liveFrom.x + liveFrom.width < innerLeft + halfW + 12 &&
            current.x >= liveFrom.x + liveFrom.width - halfW - 6
          ) {
            chimneyDir = 1;
            input.jump = true;
            input.right = true;
            jumped = true;
          } else {
            input.right = true;
          }
        } else if (liveFrom.x > innerRight - halfW - 12 && current.x <= liveFrom.x + halfW + 6) {
          chimneyDir = -1;
          input.jump = true;
          input.left = true;
          jumped = true;
        } else {
          input.left = true;
        }
      } else {
        if (chimneyDir > 0) input.right = true;
        else input.left = true;
      }
    } else if (phaseWall) {
      const wallCenterX = phaseWall.x + phaseWall.width / 2;
      const goingRightToWall = wallCenterX > current.x;
      if (goingRightToWall) {
        input.right = true;
        const distToFace = phaseWall.x - (current.x + halfW);
        if (current.touchingGround && distToFace <= 90) {
          input.jump = true;
        }
      } else {
        input.left = true;
        const distToFace = current.x - halfW - (phaseWall.x + phaseWall.width);
        if (current.touchingGround && distToFace <= 90) {
          input.jump = true;
        }
      }
    } else if (!jumped) {
      const closeGap = liveFrom.y - liveTo.y >= 100 ? 60 : 24;
      const clearPad = current.velocityMultiplier > 1.1 ? 30 : 14;
      const overlapsOrCloseAscending =
        liveTo.y < liveFrom.y - 20 &&
        (isTargetRight
          ? liveTo.x - (liveFrom.x + liveFrom.width) < closeGap &&
            liveTo.x + liveTo.width > liveFrom.x
          : liveFrom.x - (liveTo.x + liveTo.width) < closeGap &&
            liveTo.x < liveFrom.x + liveFrom.width);
      // Phase 1: Move towards edge and trigger jump
      if (isTargetRight) {
        input.right = true;
        // Jump when approaching the right edge of fromPlatform, before overhang, or already past it
        const defaultJumpTriggerX = liveFrom.x + liveFrom.width - halfW - 10;
        const overhangTriggerX = liveTo.x - halfW - clearPad;
        const jumpTriggerX =
          overlapsOrCloseAscending && overhangTriggerX >= liveFrom.x + halfW
            ? Math.min(defaultJumpTriggerX, overhangTriggerX)
            : defaultJumpTriggerX;
        const pastEdge = current.x >= liveFrom.x + liveFrom.width - 4;
        if (avoidJumpForPhase) {
          if (pastEdge || !current.touchingGround) {
            jumped = true;
          }
        } else if (
          (!underOverhang &&
            current.touchingGround &&
            (current.x >= jumpTriggerX ||
              (!overlapsOrCloseAscending && current.x >= liveTargetCenterX - 20))) ||
          pastEdge
        ) {
          input.jump = true;
          jumped = true;
          if (horizontalGap > 350 && current.isPauliCharged && current.hasClone) {
            const events = checkPauliRepulsion(
              [
                {
                  id: 1,
                  x: current.x,
                  y: current.y,
                  pauliGraceUntil: 0,
                  upsideDown: current.upsideDown
                },
                {
                  id: 2,
                  x: current.x - 10,
                  y: current.y,
                  pauliGraceUntil: 0,
                  upsideDown: current.upsideDown
                }
              ],
              current.timeMs
            );
            if (events.length > 0) {
              usedPauliChasm = true;
              current.touchingGround = false;
              current.vx = events[0].impulseA.vx;
              current.vy = events[0].impulseA.vy;
              current.pauliGraceUntil = events[0].newGraceUntil;
              input.jump = false;
              input.right = false;
            }
          }
        }
      } else {
        input.left = true;
        // Jump when approaching the left edge of fromPlatform or before overhang
        const defaultJumpTriggerX = liveFrom.x + halfW + 10;
        const overhangTriggerX = liveTo.x + liveTo.width + halfW + clearPad;
        const jumpTriggerX =
          overlapsOrCloseAscending && overhangTriggerX <= liveFrom.x + liveFrom.width - halfW
            ? Math.max(defaultJumpTriggerX, overhangTriggerX)
            : defaultJumpTriggerX;
        const pastEdge = current.x <= liveFrom.x + 4;
        if (avoidJumpForPhase) {
          if (pastEdge || !current.touchingGround) {
            jumped = true;
          }
        } else if (
          (!underOverhang &&
            current.touchingGround &&
            (current.x <= jumpTriggerX ||
              (!overlapsOrCloseAscending && current.x <= liveTargetCenterX + 20))) ||
          pastEdge
        ) {
          input.jump = true;
          jumped = true;
          if (horizontalGap > 350 && current.isPauliCharged && current.hasClone) {
            const events = checkPauliRepulsion(
              [
                {
                  id: 1,
                  x: current.x,
                  y: current.y,
                  pauliGraceUntil: 0,
                  upsideDown: current.upsideDown
                },
                {
                  id: 2,
                  x: current.x + 10,
                  y: current.y,
                  pauliGraceUntil: 0,
                  upsideDown: current.upsideDown
                }
              ],
              current.timeMs
            );
            if (events.length > 0) {
              usedPauliChasm = true;
              current.touchingGround = false;
              current.vx = events[0].impulseA.vx;
              current.vy = events[0].impulseA.vy;
              current.pauliGraceUntil = events[0].newGraceUntil;
              input.jump = false;
              input.left = false;
            }
          }
        }
      }
    } else {
      // Phase 2: In-flight steering towards target
      if (current.wormholeCooldownUntil && current.wormholeCooldownUntil > current.timeMs) {
        usedWormhole = true;
      }

      if (toPlatform.matterState === 'plasma' && current.groundedPlatformIndex === toPlatIdx) {
        return { success: true, history, inputs, finalState: current };
      }

      if (current.touchingGround && isHeroOnPlatform(current, toPlatform)) {
        // Landed on target platform! Settle towards its center
        const distToCenter = liveTargetCenterX - current.x;
        if (Math.abs(distToCenter) > 25) {
          if (distToCenter > 0) input.right = true;
          else input.left = true;
        } else {
          settled = true;
        }
      } else if (
        current.touchingGround &&
        isHeroOnPlatform(current, fromPlatform) &&
        !isHeroOnPlatform(current, toPlatform) &&
        retryCount < 2 &&
        step > 20
      ) {
        jumped = false;
        retryCount++;
      } else if (bridgeWormhole && !usedWormhole) {
        // Steer into bridging wormhole inlet
        const whDistX = bridgeWormhole.inX - current.x;
        if (whDistX > 6) input.right = true;
        else if (whDistX < -6) input.left = true;
        if (current.touchingGround && bridgeWormhole.inY < current.y - 16) {
          input.jump = true;
        }
      } else if (bridgeGas && current.y + halfH > liveTo.y - 6) {
        // Ride gas updraft column until above target platform
        const gasCenterX = bridgeGas.x + bridgeGas.width / 2;
        const gasDistX = gasCenterX - current.x;
        if (gasDistX > 8) input.right = true;
        else if (gasDistX < -8) input.left = true;
      } else if (usedPauliChasm && !current.touchingGround) {
        // Ballistic Pauli arc: do not steer with arrow keys, let momentum carry hero across the chasm
        input.right = false;
        input.left = false;
      } else if (needsWallBounce && !wallBounced) {
        // Keep steering into the vertical wall to trigger the neon wall-jump
        if (isTargetRight) input.right = true;
        else input.left = true;
      } else {
        // In air (or on a crystallized de Broglie scaffold): steer towards target
        const dist = liveTargetCenterX - current.x;
        const ascendingBelowTarget =
          liveTo.y < liveFrom.y - 20 &&
          current.vy * current.upsideDown < 0 &&
          (current.upsideDown === 1
            ? current.y + halfH > liveTo.y + 8
            : current.y - halfH < liveTo.y + liveTo.height - 8);
        const wouldClipOverhang =
          ascendingBelowTarget &&
          ((dist > 0 && current.x + halfW >= liveTo.x - 6 && current.x < liveTo.x) ||
            (dist < 0 &&
              current.x - halfW <= liveTo.x + liveTo.width + 6 &&
              current.x > liveTo.x + liveTo.width));
        // If we are over the target platform and moving fast, brake
        const overTarget =
          current.x + halfW > liveTo.x && current.x - halfW < liveTo.x + liveTo.width;
        if (wouldClipOverhang) {
          if (dist > 0 && current.vx > 40) input.left = true;
          else if (dist < 0 && current.vx < -40) input.right = true;
        } else if (overTarget) {
          const margin = needsWallBounce ? Math.max(38, liveTo.width / 2) : 10;
          if (dist > margin) input.right = true;
          else if (dist < -margin) input.left = true;
        } else {
          if (dist > 5) input.right = true;
          else if (dist < -5) input.left = true;
        }

        // De Broglie wave crystallization over wide chasms
        if (current.hasCondenseAbility && horizontalGap > 240 && !overTarget) {
          const overFrom =
            current.x + halfW > liveFrom.x && current.x - halfW < liveFrom.x + liveFrom.width;
          if (
            !current.touchingGround &&
            !overFrom &&
            condenseCount < 2 &&
            current.timeMs - lastCondenseMs > 350 &&
            current.vy * current.upsideDown > 40
          ) {
            input.condense = true;
            lastCondenseMs = current.timeMs;
            condenseCount++;
          } else if (current.touchingGround && !overFrom) {
            // Landed on a crystallized de Broglie scaffold -> leap towards target
            input.jump = true;
          }
        }

        // Living Floor sole-to-sole ascent towards elevated target platform
        if (
          world.entanglement?.mode === 'inverted_gravity' &&
          world.entanglement?.allowHeroCollision &&
          current.touchingGround &&
          current.y > liveTo.y
        ) {
          input.jump = true;
        }
      }
    }

    // Dive-phase trigger: tap dive mid-air to flip phase when target platform is in the opposite phase
    if (
      world.phaseTrigger === 'dive' &&
      !current.touchingGround &&
      !current.isDiving &&
      toPlatform.phase &&
      current.currentPhase &&
      toPlatform.phase !== current.currentPhase &&
      current.vy * current.upsideDown > 20
    ) {
      input.dive = true;
    }

    // Keep jump held while ascending so Variable Jump Cut does not shorten full bot jumps
    if (!current.touchingGround && current.vy * current.upsideDown < 0 && !usedPauliChasm) {
      input.jump = true;
    }

    // Reflexively jump over any active spike directly ahead on the current platform
    if (current.touchingGround && world.spikes && world.spikes.length > 0) {
      const dir = input.right ? 1 : input.left ? -1 : 0;
      if (dir !== 0) {
        const spikeAhead = world.spikes.some((s) => {
          if (s.phase && current.currentPhase && s.phase !== current.currentPhase) return false;
          const sw = s.width ?? 32;
          const sh = s.height ?? 32;
          const vertOverlap = s.y < current.y + halfH && s.y + sh > current.y - halfH;
          if (!vertOverlap) return false;
          if (dir > 0) {
            const dist = s.x - (current.x + halfW);
            return dist > 0 && dist < 52;
          }
          const dist = current.x - halfW - (s.x + sw);
          return dist > 0 && dist < 52;
        });
        if (spikeAhead) {
          input.jump = true;
        }
      }
    }

    inputs.push(input);
    current = stepSimulation(current, input, world);
    history.push(current);

    if (toPlatform.matterState === 'plasma' && current.groundedPlatformIndex === toPlatIdx) {
      return { success: true, history, inputs, finalState: current };
    }

    if (settled && current.touchingGround && isHeroOnPlatform(current, toPlatform)) {
      return { success: true, history, inputs, finalState: current };
    }

    // Abort if hero falls below screen or dies in spikes/collapse
    if (current.y > world.height + 50) {
      return { success: false, history, inputs, finalState: current };
    }

    if (world.collapse) {
      const { topSpikeBottom, bottomSpikeTop } = getCollapseBounds(
        world.height,
        current.collapseOffsetY ?? 0
      );
      if (current.y - halfH <= topSpikeBottom || current.y + halfH >= bottomSpikeTop) {
        return { success: false, history, inputs, finalState: current };
      }
    }

    if (world.spikes && world.spikes.length > 0) {
      for (const s of world.spikes) {
        if (s.phase && current.currentPhase && s.phase !== current.currentPhase) continue;
        const sw = s.width ?? 32;
        const sh = s.height ?? 32;
        if (
          current.x + halfW > s.x &&
          current.x - halfW < s.x + sw &&
          current.y + halfH > s.y &&
          current.y - halfH < s.y + sh
        ) {
          return { success: false, history, inputs, finalState: current };
        }
      }
    }
  }

  const success = isHeroOnPlatform(current, toPlatform);
  return { success, history, inputs, finalState: current };
}

function hasHeroSupportAtPosition(
  x: number,
  y: number,
  upsideDown: number,
  platforms: Platform[]
): boolean {
  const halfW = PHYSICS.HERO_WIDTH / 2;
  const halfH = PHYSICS.HERO_HEIGHT / 2;
  return platforms.some((p) => {
    if (p.kind === 'wall' || p.matterState === 'gas' || p.ephemeral) return false;
    const onX = x + halfW > p.x && x - halfW < p.x + p.width;
    if (!onX) return false;
    if (upsideDown === 1) {
      const drop = p.y - (y + halfH);
      return drop >= -24 && drop <= 80;
    }
    const rise = y - halfH - (p.y + p.height);
    return rise >= -24 && rise <= 80;
  });
}

function transformInputForBeta(input: SimInput, mode: EntanglementConfig['mode']): SimInput {
  if (mode === 'mirror_x' || mode === 'mirror_and_gravity') {
    return {
      ...input,
      left: input.right,
      right: input.left
    };
  }
  return { ...input };
}

function checkHeroHazards(hero: SimHeroState, world: SimWorld): string | null {
  const halfW = PHYSICS.HERO_WIDTH / 2;
  const halfH = PHYSICS.HERO_HEIGHT / 2;
  const wrapH =
    world.screenWrap === true || world.screenWrap === 'horizontal' || world.screenWrap === 'both';
  const wrapV =
    world.screenWrap === true || world.screenWrap === 'vertical' || world.screenWrap === 'both';

  if (!wrapV && (hero.y > world.height + 60 || hero.y < -60)) {
    return `fell out of vertical bounds (y=${Math.round(hero.y)})`;
  }
  if (!wrapH && (hero.x < -60 || hero.x > world.width + 60)) {
    return `went out of horizontal bounds (x=${Math.round(hero.x)})`;
  }

  if (world.collapse) {
    const { topSpikeBottom, bottomSpikeTop } = getCollapseBounds(
      world.height,
      hero.collapseOffsetY ?? 0
    );
    if (hero.y - halfH <= topSpikeBottom || hero.y + halfH >= bottomSpikeTop) {
      return 'crushed by gravitational collapse';
    }
  }

  if (world.spikes && world.spikes.length > 0) {
    for (const s of world.spikes) {
      if (s.phase && hero.currentPhase && s.phase !== hero.currentPhase) continue;
      const sw = s.width ?? 32;
      const sh = s.height ?? 32;
      if (
        hero.x + halfW > s.x &&
        hero.x - halfW < s.x + sw &&
        hero.y + halfH > s.y &&
        hero.y - halfH < s.y + sh
      ) {
        return `hit spike at (${s.x}, ${s.y})`;
      }
    }
  }

  return null;
}

function isHeroAtPortal(hero: SimHeroState, portal: Door): boolean {
  return Math.abs(hero.x - portal.x) <= 56 && Math.abs(hero.y - portal.y) <= 96;
}

/**
 * Simulates a full level playthrough from player start to the door across a DAG sequence of platforms.
 * When `world.entanglement` is configured, also simulates Beta in parallel using real transformed inputs,
 * verifying Beta's spawn support, hazard/boundary safety, and portal arrival.
 */
export function simulateFullLevel(
  world: SimWorld,
  startPos: { x: number; y: number },
  door: Door,
  platformPath: Platform[],
  velocityMultiplier = 1
): SimulationResult {
  let hero = createInitialHeroState(startPos.x, startPos.y, velocityMultiplier);

  const allStates: SimHeroState[] = [hero];
  let success = true;
  let failureReason: string | undefined;

  // Entanglement parallel Beta setup
  const entanglement = world.entanglement;
  let beta: SimHeroState | null = null;
  let betaEnteredPortal = false;
  let betaDoor: Door = door;

  if (entanglement) {
    const betaUpsideDown =
      entanglement.mode === 'inverted_gravity' || entanglement.mode === 'mirror_and_gravity'
        ? -1
        : 1;
    const betaStartX = entanglement.betaSpawn ? entanglement.betaSpawn.x : world.width - startPos.x;
    const betaStartY = entanglement.betaSpawn ? entanglement.betaSpawn.y : startPos.y;
    const isDualPortal = entanglement.portalMode === 'dual' || Boolean(entanglement.betaDoor);
    betaDoor = isDualPortal && entanglement.betaDoor ? entanglement.betaDoor : door;

    if (!hasHeroSupportAtPosition(betaStartX, betaStartY, betaUpsideDown, world.platforms)) {
      success = false;
      failureReason = `Beta spawn at (${Math.round(betaStartX)}, ${Math.round(betaStartY)}) has no supporting platform`;
    } else {
      beta = createInitialHeroState(betaStartX, betaStartY, velocityMultiplier, betaUpsideDown);
      if (isHeroAtPortal(beta, betaDoor)) {
        betaEnteredPortal = true;
      }
    }
  }

  const stepBetaWithAlphaInput = (alphaInput: SimInput, alphaState: SimHeroState): boolean => {
    if (!entanglement || !beta || betaEnteredPortal) return true;
    const betaInput = transformInputForBeta(alphaInput, entanglement.mode);
    // Sync global world state (gates & phase) with Alpha just like GameScene.ts
    beta.activeGates = alphaState.activeGates;
    beta = stepSimulation(beta, betaInput, world);
    beta.currentPhase = alphaState.currentPhase;

    const hazard = checkHeroHazards(beta, world);
    if (hazard) {
      success = false;
      failureReason = `Beta ${hazard}`;
      return false;
    }
    if (isHeroAtPortal(beta, betaDoor)) {
      betaEnteredPortal = true;
    }
    return true;
  };

  // Traverse through each platform leg in the planned path
  if (success) {
    for (let i = 1; i < platformPath.length; i++) {
      const currentPlatform = platformPath[i - 1];
      const targetPlatform = platformPath[i];

      const legResult = simulatePlatformTransition(hero, currentPlatform, targetPlatform, world);
      if (!legResult.success) {
        success = false;
        failureReason = `Failed to transition from platform #${i - 1} to platform #${i}`;
        allStates.push(...legResult.history.slice(1));
        hero = legResult.finalState;
        break;
      }

      // Replay exact inputs on Beta in parallel
      for (let k = 0; k < legResult.inputs.length; k++) {
        const alphaStep = legResult.history[k + 1] ?? legResult.finalState;
        if (!stepBetaWithAlphaInput(legResult.inputs[k], alphaStep)) {
          break;
        }
      }

      allStates.push(...legResult.history.slice(1));
      hero = legResult.finalState;
      if (!success) break;
    }
  }

  // Final step: Move Alpha to door if not already there
  if (success) {
    const doorTargetX = door.x;
    const halfH = PHYSICS.HERO_HEIGHT / 2;
    for (let step = 0; step < 420; step++) {
      const dist = doorTargetX - hero.x;
      if (Math.abs(dist) < 15) {
        break;
      }
      const input: SimInput = { left: dist < 0, right: dist > 0, jump: false };
      hero = stepSimulation(hero, input, world);
      allStates.push(hero);

      if (!stepBetaWithAlphaInput(input, hero)) {
        break;
      }

      if (world.collapse) {
        const { topSpikeBottom, bottomSpikeTop } = getCollapseBounds(
          world.height,
          hero.collapseOffsetY ?? 0
        );
        if (hero.y - halfH <= topSpikeBottom || hero.y + halfH >= bottomSpikeTop) {
          success = false;
          failureReason = 'Crushed by gravitational collapse before reaching door';
          break;
        }
      }
    }
    if (success && Math.abs(doorTargetX - hero.x) >= 20) {
      success = false;
      failureReason = 'Blocked before reaching door';
    }
  }

  // Final step for Beta: once Alpha is docked at its portal, guide Beta into betaDoor if not yet docked
  if (success && entanglement && beta && !betaEnteredPortal) {
    for (let step = 0; step < 220; step++) {
      if (isHeroAtPortal(beta, betaDoor)) {
        betaEnteredPortal = true;
        break;
      }
      const dist = betaDoor.x - beta.x;
      const betaDirectInput: SimInput = {
        left: dist < -8,
        right: dist > 8,
        jump: false
      };
      beta.activeGates = hero.activeGates;
      beta = stepSimulation(beta, betaDirectInput, world);
      const hazard = checkHeroHazards(beta, world);
      if (hazard) {
        success = false;
        failureReason = `Beta ${hazard} while approaching portal`;
        break;
      }
      if (isHeroAtPortal(beta, betaDoor)) {
        betaEnteredPortal = true;
        break;
      }
    }
    if (success && !betaEnteredPortal) {
      success = false;
      failureReason = `Beta failed to reach portal at (${Math.round(betaDoor.x)}, ${Math.round(betaDoor.y)}) — ended at (${Math.round(beta.x)}, ${Math.round(beta.y)})`;
    }
  }

  // Convert states to GhostFrames and path points
  const frames: GhostFrame[] = allStates.map((s) => ({
    timeMs: Math.round(s.timeMs),
    x: Math.round(s.x),
    y: Math.round(s.y),
    flipX: s.flipX,
    animState: s.animState
  }));

  const path: TrajectoryPoint[] = allStates
    .filter((_, idx) => idx % 6 === 0 || idx === allStates.length - 1)
    .map((s) => ({
      x: Math.round(s.x),
      y: Math.round(s.y),
      t: Math.round(s.timeMs)
    }));

  const totalTimeMs = Math.round(hero.timeMs);
  const authorGhost = compressTrajectory(frames);

  return {
    success,
    totalTimeMs,
    frames,
    path,
    authorGhost,
    authorTime: totalTimeMs,
    failureReason,
    finalHeroState: hero
  };
}

export interface GhostValidationResult {
  valid: boolean;
  frameCount: number;
  durationMs: number;
  reason?: string;
}

/**
 * Validates that a LevelData has a well-formed, decodable v1| authorGhost synchronized with authorTime.
 */
export function validateAuthorGhost(levelData: LevelData): GhostValidationResult {
  if (!levelData.authorGhost || !levelData.authorGhost.startsWith('v1|')) {
    return { valid: false, frameCount: 0, durationMs: 0, reason: 'Missing or non-v1 authorGhost' };
  }
  const frames = decompressTrajectory(levelData.authorGhost);
  if (frames.length < 2) {
    return {
      valid: false,
      frameCount: frames.length,
      durationMs: 0,
      reason: 'authorGhost has fewer than 2 frames'
    };
  }
  const durationMs = frames[frames.length - 1].timeMs;
  if (!levelData.authorTime || levelData.authorTime <= 0) {
    return {
      valid: false,
      frameCount: frames.length,
      durationMs,
      reason: 'Missing or non-positive authorTime'
    };
  }
  return {
    valid: true,
    frameCount: frames.length,
    durationMs
  };
}

/**
 * Validates that no authorGhost frame strictly penetrates a solid wall or opaque platform
 * (ignoring pass-through gas/liquid/phase/ephemeral/moving platforms and thin tunnelable walls when tunnel is present).
 */
export function validateGhostNoWallPenetration(levelData: LevelData): {
  valid: boolean;
  reason?: string;
} {
  if (!levelData.authorGhost || !levelData.authorGhost.startsWith('v1|')) {
    return { valid: false, reason: 'Missing authorGhost' };
  }
  const frames = decompressTrajectory(levelData.authorGhost);
  const hasTunnel = (levelData.particles ?? []).some((p) => p.type === 'tunnel');
  const solidObstacles = levelData.platforms.filter((p) => {
    if (p.matterState === 'gas' || p.matterState === 'liquid') return false;
    if (p.phase || p.ephemeral || p.movesTo || (p.decayMs ?? 0) > 0) return false;
    if (hasTunnel && p.width <= 80 && p.height >= 100 && p.kind !== 'wall') return false;
    return p.kind === 'wall' || p.height >= 60;
  });

  const inset = 4;
  for (const frame of frames) {
    for (const obs of solidObstacles) {
      if (
        frame.x > obs.x + inset &&
        frame.x < obs.x + obs.width - inset &&
        frame.y > obs.y + inset &&
        frame.y < obs.y + obs.height - inset
      ) {
        return {
          valid: false,
          reason: `Ghost frame at (${frame.x}, ${frame.y}) penetrates solid obstacle at (${obs.x}, ${obs.y}, ${obs.width}x${obs.height})`
        };
      }
    }
  }
  return { valid: true };
}

/**
 * Simulates an arbitrary LevelData (campaign JSON or secret molecule) from player.position to door.
 */
export function simulateLevelData(levelData: LevelData): SimulationResult {
  const world: SimWorld = {
    width: levelData.width,
    height: levelData.height,
    gravityY: PHYSICS.GRAVITY_Y,
    platforms: levelData.platforms,
    spikes: levelData.spikes,
    particles: levelData.particles,
    gates: levelData.gates,
    pressurePlates: levelData.pressurePlates,
    collapse: levelData.collapse,
    wormholes: levelData.wormholes,
    screenWrap: levelData.screenWrap,
    entanglement: levelData.entanglement,
    tetherPylons: levelData.tetherPylons,
    phaseTrigger: levelData.phaseTrigger,
    directionalBumpers: levelData.directionalBumpers,
    gravityWells: levelData.gravityWells,
    localGravityZones: levelData.localGravityZones,
    bounceWalls: true
  };

  const walkable = levelData.platforms.filter(
    (p) =>
      p.kind !== 'wall' &&
      p.matterState !== 'gas' &&
      !p.ephemeral &&
      !(p.width <= 80 && p.height >= 100) &&
      !(p.height === 28 && p.width >= 500)
  );
  const startX = levelData.player.position.x;
  const startY = levelData.player.position.y;
  const doorX = levelData.door.x;
  const doorY = levelData.door.y;

  // Pick starting platform directly supporting player.position, falling back to closest
  const heroFeetY = startY + PHYSICS.HERO_HEIGHT / 2;
  const underPlayer = walkable.filter(
    (p) => startX >= p.x - 16 && startX <= p.x + p.width + 16 && Math.abs(p.y - heroFeetY) <= 45
  );
  const startPlat = (underPlayer.length > 0 ? underPlayer : walkable).sort((a, b) => {
    const da = Math.hypot(startX - (a.x + a.width / 2), startY - a.y);
    const db = Math.hypot(startX - (b.x + b.width / 2), startY - b.y);
    return da - db;
  })[0];

  const underDoor = walkable.filter(
    (p) => doorX >= p.x - 16 && doorX <= p.x + p.width + 16 && Math.abs(p.y - doorY) <= 80
  );
  const doorPlat = (underDoor.length > 0 ? underDoor : walkable).sort((a, b) => {
    const da = Math.hypot(doorX - (a.x + a.width / 2), doorY - a.y);
    const db = Math.hypot(doorX - (b.x + b.width / 2), doorY - b.y);
    return da - db;
  })[0];

  if (!startPlat || !doorPlat) {
    return simulateFullLevel(world, levelData.player.position, levelData.door, []);
  }

  // Filter out non-path safety floors and inverted-gravity Beta ceiling platforms
  const isSafetyFloor = (p: Platform) =>
    p !== startPlat &&
    p !== doorPlat &&
    p.y >= levelData.height - 60 &&
    p.height >= 32 &&
    p.width >= 350;

  const ent = levelData.entanglement;
  const betaSpawnY = ent?.betaSpawn?.y ?? startY;
  const isSinglePortal = ent?.portalMode === 'single' && !ent.betaDoor;
  const isDualBottomAlpha =
    Boolean(ent) &&
    !isSinglePortal &&
    startPlat.y > levelData.height * 0.48 &&
    betaSpawnY < levelData.height * 0.48;
  const isDualTopAlpha =
    Boolean(ent) &&
    !isSinglePortal &&
    startPlat.y < levelData.height * 0.48 &&
    betaSpawnY > levelData.height * 0.48;

  const isBetaLane = (p: Platform) => {
    if (p === startPlat || p === doorPlat || !ent) return false;
    if (isSinglePortal) {
      const cx = p.x + p.width / 2;
      return startX < doorX ? cx > doorPlat.x + doorPlat.width - 8 : cx < doorPlat.x + 8;
    }
    if (isDualBottomAlpha) {
      return p.y < levelData.height * 0.48;
    }
    if (isDualTopAlpha) {
      return p.y > levelData.height * 0.48;
    }
    return false;
  };

  const candidates = walkable.filter((p) => !isSafetyFloor(p) && !isBetaLane(p));

  // Filter out optional decorative upper perches sitting directly above a wider main platform
  const mainCandidates = candidates.filter((p) => {
    if (p === startPlat || p === doorPlat) return true;
    const isUpperPerch = candidates.some(
      (other) =>
        other !== p &&
        other.y > p.y + 50 &&
        other.y - p.y <= 130 &&
        p.x >= other.x - 10 &&
        p.x + p.width <= other.x + other.width + 10 &&
        p.width <= 120
    );
    const isTunnelCeiling =
      p.width >= 350 &&
      candidates.some(
        (other) =>
          other !== p &&
          other.y > p.y + 120 &&
          other.x < p.x + p.width &&
          other.x + other.width > p.x
      );
    return !isUpperPerch && !isTunnelCeiling;
  });

  // 1. Fast path: preserve JSON author order / X-sorted order for standard horizontal levels
  const dir = doorX >= startX ? 1 : -1;
  const buildOrderedPath = (pool: Platform[], sortByX: boolean): Platform[] => {
    const mid = pool
      .filter((p) => p !== startPlat && p !== doorPlat)
      .filter((p) => {
        const cx = p.x + p.width / 2;
        return dir > 0
          ? cx >= startX - 60 && cx <= doorX + 60
          : cx <= startX + 60 && cx >= doorX - 60;
      });
    if (sortByX) {
      mid.sort((a, b) => (dir > 0 ? a.x - b.x : b.x - a.x));
    }
    return doorPlat === startPlat ? [startPlat] : [startPlat, ...mid, doorPlat];
  };

  // Try JSON declaration order first (naturally preserves zigzag gravity wells & anti-gravity arcs)
  const jsonOrderAttempt = simulateFullLevel(
    world,
    levelData.player.position,
    levelData.door,
    buildOrderedPath(mainCandidates, false)
  );
  if (jsonOrderAttempt.success) {
    return jsonOrderAttempt;
  }

  // Try unclamped JSON declaration order (preserves multi-tier vertical_ascent, vertical_descent & serpentine S-curves)
  const unclampedJsonPath =
    doorPlat === startPlat
      ? [startPlat]
      : [startPlat, ...mainCandidates.filter((p) => p !== startPlat && p !== doorPlat), doorPlat];
  const unclampedJsonAttempt = simulateFullLevel(
    world,
    levelData.player.position,
    levelData.door,
    unclampedJsonPath
  );
  if (unclampedJsonAttempt.success) {
    return unclampedJsonAttempt;
  }

  // Try X-sorted order next
  const xOrderAttempt = simulateFullLevel(
    world,
    levelData.player.position,
    levelData.door,
    buildOrderedPath(mainCandidates, true)
  );
  if (xOrderAttempt.success) {
    return xOrderAttempt;
  }

  // 2. Physics-guided greedy/BFS search over candidate platforms
  const initialHero = createInitialHeroState(startX, startY);
  const visited = new Set<Platform>([startPlat]);
  const queue: Array<{ plat: Platform; state: SimHeroState; path: Platform[] }> = [
    { plat: startPlat, state: initialHero, path: [startPlat] }
  ];

  let expansions = 0;
  const maxExpansions = 120;

  while (queue.length > 0 && expansions < maxExpansions) {
    // Prioritize node closest to doorPlat
    queue.sort((a, b) => {
      const da = Math.hypot(
        a.plat.x + a.plat.width / 2 - (doorPlat.x + doorPlat.width / 2),
        a.plat.y - doorPlat.y
      );
      const db = Math.hypot(
        b.plat.x + b.plat.width / 2 - (doorPlat.x + doorPlat.width / 2),
        b.plat.y - doorPlat.y
      );
      return da - db;
    });

    const node = queue.shift();
    if (!node) break;
    expansions++;

    if (node.plat === doorPlat) {
      const res = simulateFullLevel(world, levelData.player.position, levelData.door, node.path);
      if (res.success) return res;
      continue;
    }

    // Score unvisited candidate platforms by proximity to current platform
    const curRight = node.plat.x + node.plat.width;
    const curCenterX = node.plat.x + node.plat.width / 2;
    const neighbors = candidates
      .filter((p) => !visited.has(p))
      .filter((p) => {
        const hGap = Math.max(0, p.x - curRight, node.plat.x - (p.x + p.width));
        const dy = Math.abs(p.y - node.plat.y);
        return hGap <= 750 && dy <= 600;
      })
      .sort((a, b) => {
        const da = Math.hypot(a.x + a.width / 2 - curCenterX, a.y - node.plat.y);
        const db = Math.hypot(b.x + b.width / 2 - curCenterX, b.y - node.plat.y);
        return da - db;
      })
      .slice(0, 4);

    for (const nextPlat of neighbors) {
      const leg = simulatePlatformTransition(node.state, node.plat, nextPlat, world, 450);
      if (leg.success) {
        visited.add(nextPlat);
        queue.push({
          plat: nextPlat,
          state: leg.finalState,
          path: [...node.path, nextPlat]
        });
      }
    }
  }

  return jsonOrderAttempt;
}

export interface TrivialShortcutResult {
  hasShortcut: boolean;
  policy?: string;
  timeMs?: number;
}

interface TrivialPolicy {
  name: string;
  getInput: (frame: number, hero: SimHeroState, startY: number, door: Door) => SimInput;
}

const TRIVIAL_SHORTCUT_POLICIES: readonly TrivialPolicy[] = [
  {
    name: 'idle',
    getInput: () => ({ left: false, right: false, jump: false })
  },
  {
    name: 'hold_left',
    getInput: () => ({ left: true, right: false, jump: false })
  },
  {
    name: 'hold_right',
    getInput: () => ({ left: false, right: true, jump: false })
  },
  {
    name: 'jump_left',
    getInput: (frame) => ({ left: true, right: false, jump: frame < 10 })
  },
  {
    name: 'jump_right',
    getInput: (frame) => ({ left: false, right: true, jump: frame < 10 })
  },
  {
    name: 'walk_left_dive',
    getInput: (_frame, hero) => ({
      left: true,
      right: false,
      jump: false,
      dive: !hero.touchingGround
    })
  },
  {
    name: 'walk_right_dive',
    getInput: (_frame, hero) => ({
      left: false,
      right: true,
      jump: false,
      dive: !hero.touchingGround
    })
  },
  {
    name: 'step_left_drop',
    getInput: (_frame, hero, startY, door) => {
      const belowSpawn = hero.y > startY + 48;
      if (!belowSpawn) {
        return { left: true, right: false, jump: false };
      }
      return {
        left: hero.x > door.x + 12,
        right: hero.x < door.x - 12,
        jump: false,
        dive: !hero.touchingGround && hero.y < door.y - 40
      };
    }
  },
  {
    name: 'step_right_drop',
    getInput: (_frame, hero, startY, door) => {
      const belowSpawn = hero.y > startY + 48;
      if (!belowSpawn) {
        return { left: false, right: true, jump: false };
      }
      return {
        left: hero.x > door.x + 12,
        right: hero.x < door.x - 12,
        jump: false,
        dive: !hero.touchingGround && hero.y < door.y - 40
      };
    }
  }
];

/**
 * Rapidly simulates trivial input policies at 60 Hz (idle, hold left/right,
 * jump left/right, walk+dive left/right, and step-off drop-ins) to catch
 * accidental drop-in or screen-wrap shortcuts that bypass the intended level layout.
 */
export function detectTrivialShortcut(level: LevelData): TrivialShortcutResult {
  const world: SimWorld = {
    width: level.width,
    height: level.height,
    gravityY: PHYSICS.GRAVITY_Y,
    platforms: level.platforms,
    spikes: level.spikes,
    particles: level.particles,
    gates: level.gates,
    pressurePlates: level.pressurePlates,
    collapse: level.collapse,
    wormholes: level.wormholes,
    screenWrap: level.screenWrap,
    entanglement: level.entanglement,
    tetherPylons: level.tetherPylons,
    phaseTrigger: level.phaseTrigger,
    directionalBumpers: level.directionalBumpers,
    gravityWells: level.gravityWells,
    localGravityZones: level.localGravityZones,
    bounceWalls: true
  };

  const authorTime = level.authorTime ?? 0;
  const maxSimMs =
    authorTime > 0 ? Math.min(3000, Math.max(2500, Math.round(authorTime * 0.35))) : 2500;
  const shortcutThresholdMs =
    authorTime > 4000
      ? Math.max(2200, Math.min(maxSimMs, Math.round(authorTime * 0.28)))
      : authorTime > 0 && authorTime <= 2800
        ? Math.round(authorTime * 0.5)
        : 2200;

  const dt = PHYSICS.DELTA_FIXED_MS;
  const maxFrames = Math.ceil(maxSimMs / dt);
  const entanglement = level.entanglement;
  const isDualPortal = Boolean(
    entanglement && entanglement.portalMode !== 'single' && entanglement.betaDoor
  );
  const betaDoor: Door = entanglement?.betaDoor ?? level.door;
  const betaUpsideDown =
    entanglement &&
    (entanglement.mode === 'inverted_gravity' || entanglement.mode === 'mirror_and_gravity')
      ? -1
      : 1;
  const startY = level.player.position.y;

  for (const policy of TRIVIAL_SHORTCUT_POLICIES) {
    let hero = createInitialHeroState(level.player.position.x, level.player.position.y);
    let beta: SimHeroState | null = entanglement
      ? createInitialHeroState(
          entanglement.betaSpawn?.x ?? level.player.position.x,
          entanglement.betaSpawn?.y ?? level.player.position.y,
          1,
          betaUpsideDown
        )
      : null;
    let betaReached = false;

    for (let frame = 0; frame < maxFrames; frame++) {
      const input = policy.getInput(frame, hero, startY, level.door);
      hero = stepSimulation(hero, input, world, dt);

      if (checkHeroHazards(hero, world)) {
        break;
      }

      if (beta && entanglement) {
        const betaInput = transformInputForBeta(input, entanglement.mode);
        beta = stepSimulation(beta, betaInput, world, dt);
        if (checkHeroHazards(beta, world)) {
          break;
        }
        if (isHeroAtPortal(beta, betaDoor)) {
          betaReached = true;
        }
      }

      const alphaReached = isHeroAtPortal(hero, level.door);
      const completed = isDualPortal ? alphaReached && betaReached : alphaReached;

      if (completed && hero.timeMs < shortcutThresholdMs) {
        return {
          hasShortcut: true,
          policy: policy.name,
          timeMs: Math.round(hero.timeMs)
        };
      }
    }
  }

  return { hasShortcut: false };
}
