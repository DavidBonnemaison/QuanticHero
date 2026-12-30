import Phaser from 'phaser';
import { isReducedMotionActive } from '../audio/BeatPulseTracker';
import type { TouchInputState } from '../input/MobileTouchController';
import { PHYSICS } from '../physics/constants';
import {
  clampFallVelocity,
  getAsymmetricGravityMultiplier,
  stepHeroControl
} from '../physics/stepHeroPhysics';
import {
  type AggregatedMutationModifiers,
  DEFAULT_MUTATION_MODIFIERS
} from '../roguelite/mutations';
import { useGameStore } from '../store';
import { gameEvents } from '../tools/gameEvents';
import type { EntanglementMode } from '../types';

export type { TouchInputState };

export default class Hero extends Phaser.Physics.Arcade.Sprite {
  public id: number;
  public isFocused: boolean;
  public velocityMultiplier = 1;
  public upsideDown = 1;
  public recoilTimer = 0;
  public recoilVx = 0;
  public isEntangled = false;
  public isBeta = false;
  public entanglementMode?: EntanglementMode;
  public enteredPortal = false;
  public tunnelCharges = 0;
  public pauliGraceUntil = 0;
  public isDiving = false;
  public lastGroundedTimeMs = Number.NEGATIVE_INFINITY;
  public lastJumpPressedTimeMs = Number.NEGATIVE_INFINITY;
  public hasJumpedSinceGrounded = false;
  public prevJumpPressed = false;
  public jumpCutApplied = false;
  public lastDiveEndTimeMs = Number.NEGATIVE_INFINITY;
  public waveDashUntilMs = Number.NEGATIVE_INFINITY;
  public phaseDashInvulnUntilMs = Number.NEGATIVE_INFINITY;
  public mutationModifiers: AggregatedMutationModifiers = DEFAULT_MUTATION_MODIFIERS;
  public wasTouchingGround = false;
  public lastLandedPlatform: Phaser.GameObjects.GameObject | null = null;
  public fusionStack = 1;
  public createdAtMs = 0;
  public onCryo = false;
  public onPressurePlate = false;
  public onLiquidSurface = false;
  public inLiquid = false;
  public wetUntilMs = 0;
  public nearMissUntilMs = 0;
  /** True from liquid emergence until the dolphin leap apex/landing: no air-dive or jump-cut may truncate it. */
  public dolphinLeap = false;
  public coherenceSpeedMultiplier = 1;
  public wormholeCooldownUntil = 0;
  public hasSurfedThisJump = false;
  public trailPoints: Array<{ x: number; y: number }> = [];
  private lastTrailSampleMs = Number.NEGATIVE_INFINITY;
  private elapsedTimeMs = 0;
  public lastAirborneVy = 0;
  public visualScaleX = 1;
  public visualScaleY = 1;
  public squashNormal = 1;
  public squashTangent = 1;
  public contactNormalX = 0;
  public contactNormalY = 0;
  public stretchDirX = 0;
  public stretchDirY = 0;
  public isLaunchStretch = false;
  public impactSquintUntilMs = 0;
  public impactSquintRemainingMs = 0;
  public lastImpactStrength = 0;
  public wallSlideDir: -1 | 0 | 1 = 0;
  public idleMs = 0;
  public ledgeBalanceDir: -1 | 0 | 1 = 0;
  private lastWallSlideDustMs = Number.NEGATIVE_INFINITY;
  private squashVel = 0;
  private squashTargetNormal = 1;
  private wasTouchingCeiling = false;

  constructor(scene: Phaser.Scene, x: number, y: number, isFocused = true) {
    super(scene, x, y, isFocused ? 'hero' : 'disabled');
    this.id = Math.random();
    this.isFocused = isFocused;
    this.createdAtMs = scene?.time?.now ?? 0;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const physBody = this.body as Phaser.Physics.Arcade.Body | null;
    if (physBody && typeof physBody.setSize === 'function') {
      const hitW = PHYSICS.HERO_HITBOX_HALF_W * 2;
      const hitH = PHYSICS.HERO_HITBOX_HALF_H * 2;
      const frameW = this.width || PHYSICS.HERO_WIDTH;
      const frameH = this.height || PHYSICS.HERO_HEIGHT;
      physBody.setSize(hitW, hitH, false);
      physBody.setOffset?.(Math.max(0, (frameW - hitW) / 2), Math.max(0, (frameH - hitH) / 2));
    }

    this.setBounce(0, 0);
    this.setCollideWorldBounds(false);
    this.play(this.getAnimKey('idle'));

    if (Phaser.Geom?.Rectangle) {
      const w = this.width || PHYSICS.HERO_WIDTH;
      const h = this.height || PHYSICS.HERO_HEIGHT;
      const hitW = Math.max(64, w);
      const hitH = Math.max(64, h);
      this.setInteractive(
        new Phaser.Geom.Rectangle((w - hitW) / 2, (h - hitH) / 2, hitW, hitH),
        Phaser.Geom.Rectangle.Contains
      );
    } else {
      this.setInteractive();
    }
    this.on('pointerdown', () => {
      this.scene.events.emit('hero-clicked', this);
    });
  }

  public setEntangled(isBeta: boolean, mode: EntanglementMode): void {
    this.isEntangled = true;
    this.isBeta = isBeta;
    this.entanglementMode = mode;
    if (isBeta) {
      this.setTint(0x7e4e88);
      if (mode === 'inverted_gravity' || mode === 'mirror_and_gravity') {
        this.setGravityInverted(true);
      }
    } else {
      this.clearTint();
    }
  }

  public setFusionStack(stack: number): void {
    this.fusionStack = Math.max(1, stack);
    const baseScale = this.fusionStack >= 2 ? PHYSICS.SUPER_QUANTA_SCALE : 1;
    if (typeof this.setScale === 'function') {
      this.setScale(baseScale, baseScale);
    }
    if (this.fusionStack >= 2) {
      this.setTint(0xd9a13b);
    } else if (!this.isEntangled) {
      this.clearTint();
    }
  }

  public setFocus(focused: boolean): void {
    this.isFocused = focused;
    this.setTexture(focused ? 'hero' : 'disabled');
    this.play(this.getAnimKey('idle'), true);
    if (this.fusionStack >= 2) {
      this.setTint(0xd9a13b);
    } else if (!this.isEntangled) {
      this.clearTint();
    }
  }

  public setGravityInverted(inverted: boolean): void {
    this.upsideDown = inverted ? -1 : 1;
    this.setFlipY(inverted);
  }

  private getAnimKey(base: 'left' | 'right' | 'idle' | 'jump'): string {
    return this.isFocused ? base : `disabled-${base}`;
  }

  private syncVisualScale(): void {
    this.squashNormal = Math.max(1 / 1.45, Math.min(1.45, this.squashNormal));
    this.squashTangent = 1 / this.squashNormal;
    if (this.isLaunchStretch) {
      if (Math.abs(this.stretchDirY) >= Math.abs(this.stretchDirX)) {
        this.visualScaleX = this.squashTangent;
        this.visualScaleY = this.squashNormal;
      } else {
        this.visualScaleX = this.squashNormal;
        this.visualScaleY = this.squashTangent;
      }
    } else if (this.contactNormalX !== 0) {
      this.visualScaleX = this.squashNormal;
      this.visualScaleY = this.squashTangent;
    } else {
      this.visualScaleX = this.squashTangent;
      this.visualScaleY = this.squashNormal;
    }
  }

  public triggerImpactSquash(nx: number, ny: number, impactSpeed: number): void {
    const clampedSpeed = Math.max(80, Math.min(720, Math.abs(impactSpeed)));
    const t = (clampedSpeed - 80) / (720 - 80);
    const minNormal = 1 / 1.45;
    const scaleNormal = 0.75 - t * (0.75 - minNormal);
    this.isLaunchStretch = false;
    this.stretchDirX = 0;
    this.stretchDirY = 0;
    this.contactNormalX = nx;
    this.contactNormalY = ny;
    this.squashNormal = scaleNormal;
    this.squashTangent = 1 / scaleNormal;
    this.squashVel = 0;
    this.squashTargetNormal = 1;
    this.lastImpactStrength = Math.min(1, Math.max(0.35, clampedSpeed / 450));
    if (clampedSpeed >= 120) {
      const nowSceneMs = this.scene?.time?.now ?? this.elapsedTimeMs;
      this.impactSquintUntilMs = nowSceneMs + 110;
      this.impactSquintRemainingMs = 110;
    }
    this.syncVisualScale();
  }

  public triggerLaunchStretch(vx: number, vy: number, stretch = 1.24): void {
    const mag = Math.hypot(vx, vy);
    const dirX = mag > 1 ? vx / mag : 0;
    const dirY = mag > 1 ? vy / mag : -this.upsideDown;
    const clampedStretch = Math.max(1, Math.min(1.3, stretch));
    this.isLaunchStretch = true;
    this.stretchDirX = dirX;
    this.stretchDirY = dirY;
    this.contactNormalX = 0;
    this.contactNormalY = 0;
    this.wallSlideDir = 0;
    this.squashNormal = clampedStretch;
    this.squashTangent = 1 / clampedStretch;
    this.squashVel = 0;
    this.squashTargetNormal = 1;
    this.syncVisualScale();
  }

  public stepElasticState(deltaMs: number): void {
    if (deltaMs <= 0) return;
    if (this.impactSquintRemainingMs > 0) {
      this.impactSquintRemainingMs = Math.max(0, this.impactSquintRemainingMs - deltaMs);
    }
    const dtSec = Math.min(0.05, deltaMs / 1000);
    const omega = 44; // zeta = 0.45 -> settles cleanly within 120-160 ms
    const zeta = 0.45;
    const steps = 4;
    const subDt = dtSec / steps;

    for (let i = 0; i < steps; i++) {
      const disp = this.squashNormal - this.squashTargetNormal;
      const accel = -omega * omega * disp - 2 * zeta * omega * this.squashVel;
      this.squashVel += accel * subDt;
      this.squashNormal += this.squashVel * subDt;
    }

    if (
      Math.abs(this.squashNormal - this.squashTargetNormal) < 0.012 &&
      Math.abs(this.squashVel) < 0.18
    ) {
      this.squashNormal = this.squashTargetNormal;
      this.squashVel = 0;
      if (this.squashTargetNormal === 1 && this.isLaunchStretch) {
        this.isLaunchStretch = false;
      }
    }
    this.syncVisualScale();
  }

  private resolveLandingMaterial(): 'solid' | 'cryo' | 'plasma' | 'decay' | 'plate' {
    if (this.onPressurePlate) return 'plate';
    if (this.onCryo) return 'cryo';
    const plat = this.lastLandedPlatform as
      | (Phaser.GameObjects.GameObject & { getData?: (k: string) => unknown })
      | null;
    if (plat && typeof plat.getData === 'function') {
      if (plat.getData('decayState')) return 'decay';
      const ms = plat.getData('matterState');
      if (ms === 'cryo') return 'cryo';
      if (ms === 'plasma') return 'plasma';
    }
    return 'solid';
  }

  private spawnLandingDust(impactStrength = 0.6): void {
    const mat = this.resolveLandingMaterial();
    const strength = Math.max(0.25, Math.min(1, impactStrength));
    gameEvents.emit('hero:land', {
      material: mat,
      impactStrength: strength,
      x: this.x,
      y: this.y
    });
    if (!this.scene?.add?.rectangle || !this.scene?.tweens?.add) return;
    if (isReducedMotionActive(useGameStore.getState?.()?.reducedEffects)) return;

    const footY = this.y + PHYSICS.HERO_HITBOX_HALF_H * this.upsideDown;
    const count = Math.min(7, Math.max(2, Math.round(2 + strength * 4.5)));

    const paletteByMat: Record<typeof mat, readonly number[]> = {
      solid: [0x2f3a4d, 0xddd7ca, 0x8c877b, 0x52c4d6],
      cryo: [0xedf9ff, 0x8ed3ed, 0x5eb6d9, 0xffffff],
      plasma: [0xffd166, 0xe68a1e, 0xc94b32, 0xf5a43b],
      decay: [0xa86f43, 0x8c877b, 0xddd7ca, 0x6f4b30],
      plate: [0x2e8b6e, 0x4ea88a, 0xddd7ca, 0x2f3a4d]
    };
    const chipColors = paletteByMat[mat];

    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? -1 : 1;
      const tier = Math.floor(i / 2);
      const spreadX = dir * ((8 + tier * 9) * (0.65 + strength * 0.65));
      const liftY =
        mat === 'decay'
          ? this.upsideDown * (4 + (i % 3) * 4)
          : -this.upsideDown * ((3 + (i % 3) * 3.5) * (0.6 + strength * 0.7));
      const w = mat === 'cryo' ? 3 : 4;
      const h = mat === 'cryo' ? 5 : 3;
      const chip = this.scene.add.rectangle(
        this.x + dir * (4 + tier * 3.5),
        footY - this.upsideDown * 1.5,
        w,
        h,
        chipColors[i % chipColors.length],
        0.92
      );
      chip.setDepth(19);
      if (typeof (chip as { setAngle?: (a: number) => unknown }).setAngle === 'function') {
        (chip as { setAngle: (a: number) => unknown }).setAngle(
          dir * (mat === 'cryo' ? 45 : 22 + i * 16)
        );
      }
      this.scene.tweens.add({
        targets: chip,
        x: chip.x + spreadX,
        y: chip.y + liftY,
        angle: dir * (mat === 'cryo' ? 135 : 95 + i * 12),
        alpha: 0,
        scaleX: 0.35,
        scaleY: 0.35,
        duration: Math.round(115 + strength * 65),
        ease: 'Quad.easeOut',
        onComplete: () => chip.destroy()
      });
    }
  }

  private spawnWallSlideDust(wallSide: -1 | 1): void {
    if (!this.scene?.add?.rectangle || !this.scene?.tweens?.add) return;
    if (isReducedMotionActive(useGameStore.getState?.()?.reducedEffects)) return;

    const contactX = this.x + wallSide * (PHYSICS.HERO_HITBOX_HALF_W + 1);
    const chip = this.scene.add.rectangle(
      contactX,
      this.y + PHYSICS.HERO_HITBOX_HALF_H * 0.35 * this.upsideDown,
      3,
      3,
      Math.random() > 0.45 ? 0x52c4d6 : 0xf3efe6,
      0.78
    );
    chip.setDepth(19);
    this.scene.tweens.add({
      targets: chip,
      x: chip.x - wallSide * (7 + Math.random() * 6),
      y: chip.y - this.upsideDown * (6 + Math.random() * 8),
      angle: wallSide * 70,
      alpha: 0,
      scaleX: 0.3,
      scaleY: 0.3,
      duration: 135,
      ease: 'Quad.easeOut',
      onComplete: () => chip.destroy()
    });
  }

  private spawnWallSparks(normalDir: 1 | -1): void {
    if (!this.scene?.add?.rectangle || !this.scene?.tweens?.add) return;
    if (isReducedMotionActive(useGameStore.getState?.()?.reducedEffects)) return;
    const contactX = this.x - normalDir * PHYSICS.HERO_HITBOX_HALF_W;
    const chipColors = [0x52c4d6, 0xddd7ca, 0x2f3a4d, 0x52c4d6];
    const yOffsets = [-10, -4, 4, 10];
    for (let i = 0; i < 4; i++) {
      const speedX = normalDir * (8 + (i % 2) * 7);
      const speedY = (i < 2 ? -1 : 1) * (10 + (i % 2) * 9);
      const chip = this.scene.add.rectangle(
        contactX + normalDir * 1.5,
        this.y + yOffsets[i],
        3,
        4,
        chipColors[i],
        0.92
      );
      chip.setDepth(21);
      if (typeof (chip as { setAngle?: (a: number) => unknown }).setAngle === 'function') {
        (chip as { setAngle: (a: number) => unknown }).setAngle((i % 2 === 0 ? 1 : -1) * 35);
      }
      this.scene.tweens.add({
        targets: chip,
        x: chip.x + speedX,
        y: chip.y + speedY,
        angle: normalDir * (65 + i * 20),
        alpha: 0,
        scaleX: 0.4,
        scaleY: 0.4,
        duration: 120,
        ease: 'Quad.easeOut',
        onComplete: () => chip.destroy()
      });
    }
  }

  private triggerNeonWallHitStop(normalDir: 1 | -1): void {
    this.triggerImpactSquash(normalDir, 0, 520);
    this.spawnWallSparks(normalDir);
    if (!isReducedMotionActive(useGameStore.getState().reducedEffects)) {
      this.scene?.cameras?.main?.shake?.(75, 0.004);
    }
    if (this.body && 'moves' in this.body && this.scene?.time?.delayedCall) {
      const arcadeBody = this.body as Phaser.Physics.Arcade.Body;
      arcadeBody.moves = false;
      this.scene.time.delayedCall(22, () => {
        if (this.active && this.body) {
          (this.body as Phaser.Physics.Arcade.Body).moves = true;
          this.triggerLaunchStretch(this.recoilVx, this.body.velocity.y, 1.24);
        }
      });
    }
  }

  public isPhaseDashInvulnerable(): boolean {
    return this.elapsedTimeMs < this.phaseDashInvulnUntilMs;
  }

  public grantTemporaryInvulnerability(durationMs: number): void {
    this.phaseDashInvulnUntilMs = Math.max(
      this.phaseDashInvulnUntilMs,
      this.elapsedTimeMs + durationMs
    );
  }

  public bounceOffLeftWall(isNeonWall = false): void {
    const isAirborne =
      !this.body?.touching.down &&
      !this.body?.blocked.down &&
      !this.body?.touching.up &&
      !this.body?.blocked.up;

    if (!isNeonWall && !isAirborne) {
      if (this.body && this.body.velocity.x < 0) {
        this.setVelocityX(0);
      }
      return;
    }

    if (this.recoilVx <= 0) {
      const boost = this.mutationModifiers?.wallBounceBoostMultiplier ?? 1;
      const speedMult = this.velocityMultiplier * (this.mutationModifiers?.speedMultiplier ?? 1);
      this.recoilVx = PHYSICS.WALL_RECOIL_VX * speedMult * boost;
      this.recoilTimer = PHYSICS.WALL_RECOIL_TIMER_MS;
      if (isNeonWall) {
        this.setVelocityY(-400 * boost * this.upsideDown);
        this.triggerNeonWallHitStop(1);
        return;
      }
      if (this.body && this.body.velocity.y * this.upsideDown > -50) {
        this.setVelocityY(PHYSICS.WALL_RECOIL_VY * boost * this.upsideDown);
      }
      this.triggerImpactSquash(1, 0, 220);
      this.spawnWallSparks(1);
    }
  }

  public bounceOffRightWall(isNeonWall = false): void {
    const isAirborne =
      !this.body?.touching.down &&
      !this.body?.blocked.down &&
      !this.body?.touching.up &&
      !this.body?.blocked.up;

    if (!isNeonWall && !isAirborne) {
      if (this.body && this.body.velocity.x > 0) {
        this.setVelocityX(0);
      }
      return;
    }

    if (this.recoilVx >= 0) {
      const boost = this.mutationModifiers?.wallBounceBoostMultiplier ?? 1;
      const speedMult = this.velocityMultiplier * (this.mutationModifiers?.speedMultiplier ?? 1);
      this.recoilVx = -PHYSICS.WALL_RECOIL_VX * speedMult * boost;
      this.recoilTimer = PHYSICS.WALL_RECOIL_TIMER_MS;
      if (isNeonWall) {
        this.setVelocityY(-400 * boost * this.upsideDown);
        this.triggerNeonWallHitStop(-1);
        return;
      }
      if (this.body && this.body.velocity.y * this.upsideDown > -50) {
        this.setVelocityY(PHYSICS.WALL_RECOIL_VY * boost * this.upsideDown);
      }
      this.triggerImpactSquash(-1, 0, 220);
      this.spawnWallSparks(-1);
    }
  }

  public bounceOffCeiling(): void {
    const impactSpeed = Math.abs(this.body?.velocity.y ?? this.lastAirborneVy);
    if (this.upsideDown === 1 && (!this.body || this.body.velocity.y < 50)) {
      this.setVelocityY(PHYSICS.CEILING_BOUNCE_VY);
      if (impactSpeed >= 80) {
        this.triggerImpactSquash(0, 1, impactSpeed);
      }
    } else if (this.upsideDown === -1 && (!this.body || this.body.velocity.y > -50)) {
      this.setVelocityY(-PHYSICS.CEILING_BOUNCE_VY);
      if (impactSpeed >= 80) {
        this.triggerImpactSquash(0, -1, impactSpeed);
      }
    }
  }

  public getAnimState(): 'idle' | 'left' | 'right' | 'jump' {
    const key = this.anims.currentAnim?.key;
    if (key?.includes('jump')) return 'jump';
    if (key?.includes('left')) return 'left';
    if (key?.includes('right')) return 'right';
    return 'idle';
  }

  public updateControl(
    cursors: Phaser.Types.Input.Keyboard.CursorKeys | null,
    wasd: { [key: string]: Phaser.Input.Keyboard.Key } | null,
    touch: TouchInputState,
    delta = PHYSICS.DELTA_FIXED_MS
  ): void {
    if (!this.body) return;

    if (this.enteredPortal) {
      this.setVelocity(0, 0);
      this.play(this.getAnimKey('idle'), true);
      return;
    }

    this.elapsedTimeMs += delta;
    const nowMs = this.elapsedTimeMs;
    this.stepElasticState(delta);

    const rawLeft = (cursors?.left?.isDown ?? false) || (wasd?.A?.isDown ?? false) || touch.left;
    const rawRight = (cursors?.right?.isDown ?? false) || (wasd?.D?.isDown ?? false) || touch.right;
    const jump =
      (cursors?.up?.isDown ?? false) ||
      (wasd?.W?.isDown ?? false) ||
      (cursors?.space?.isDown ?? false) ||
      touch.jump;
    const dive =
      (cursors?.down?.isDown ?? false) ||
      (wasd?.S?.isDown ?? false) ||
      Boolean(touch.diveRequested) ||
      Boolean(touch.isHoldingDown);

    let goLeft = rawLeft;
    let goRight = rawRight;

    if (this.isEntangled && this.isBeta) {
      if (this.entanglementMode === 'mirror_x' || this.entanglementMode === 'mirror_and_gravity') {
        goLeft = rawRight;
        goRight = rawLeft;
      }
    }

    const touchingGround =
      this.upsideDown === 1
        ? this.body.touching.down || this.body.blocked.down
        : this.body.touching.up || this.body.blocked.up;
    const touchingCeiling =
      this.upsideDown === 1
        ? Boolean(this.body.touching.up || this.body.blocked.up)
        : Boolean(this.body.touching.down || this.body.blocked.down);
    const touchingLeft = Boolean(this.body.touching.left || this.body.blocked.left);
    const touchingRight = Boolean(this.body.touching.right || this.body.blocked.right);

    if (touchingGround && !this.wasTouchingGround) {
      this.wallSlideDir = 0;
      const impactSpeed = Math.abs(this.lastAirborneVy);
      if (impactSpeed >= 80) {
        this.triggerImpactSquash(0, this.upsideDown === 1 ? -1 : 1, impactSpeed);
        this.spawnLandingDust(Math.min(1, impactSpeed / 480));
      } else {
        this.contactNormalX = 0;
        this.contactNormalY = this.upsideDown === 1 ? -1 : 1;
        this.squashTargetNormal = 1;
      }
    } else if (touchingGround) {
      this.wallSlideDir = 0;
      this.contactNormalX = 0;
      this.contactNormalY = this.upsideDown === 1 ? -1 : 1;
      this.squashTargetNormal = 1;
    } else if (touchingCeiling && !this.wasTouchingCeiling) {
      const ceilingImpactSpeed = Math.abs(this.lastAirborneVy);
      if (ceilingImpactSpeed >= 80) {
        this.triggerImpactSquash(0, this.upsideDown === 1 ? 1 : -1, ceilingImpactSpeed);
      }
    }

    if (touchingGround) {
      this.lastGroundedTimeMs = nowMs;
      this.hasJumpedSinceGrounded = false;
      this.jumpCutApplied = false;
      this.hasSurfedThisJump = false;
      if (this.isDiving) {
        this.isDiving = false;
        this.lastDiveEndTimeMs = nowMs;
      }
      if (Math.abs(this.body.velocity.x) < 12) {
        this.idleMs += Math.max(0, Math.min(100, delta || 16.6667));
        const plat = this.lastLandedPlatform as {
          x?: number;
          width?: number;
          displayWidth?: number;
        } | null;
        const platW = plat?.width ?? plat?.displayWidth ?? 0;
        if (plat && typeof plat.x === 'number' && platW > 0) {
          const leftEdge = plat.x - platW / 2;
          const rightEdge = plat.x + platW / 2;
          if (this.x - leftEdge < 6) {
            this.ledgeBalanceDir = -1;
          } else if (rightEdge - this.x < 6) {
            this.ledgeBalanceDir = 1;
          } else {
            this.ledgeBalanceDir = 0;
          }
        } else {
          this.ledgeBalanceDir = 0;
        }
      } else {
        this.idleMs = 0;
        this.ledgeBalanceDir = 0;
      }
    } else {
      this.idleMs = 0;
      this.ledgeBalanceDir = 0;
      this.lastAirborneVy = this.body.velocity.y;
      this.lastLandedPlatform = null;
      this.onCryo = false;
      this.onPressurePlate = false;
      this.onLiquidSurface = false;
      if (nowMs - this.lastTrailSampleMs >= 24) {
        this.lastTrailSampleMs = nowMs;
        this.trailPoints.push({ x: this.x, y: this.y });
        if (this.trailPoints.length > PHYSICS.BROGLIE_TRAIL_POINTS) {
          this.trailPoints.shift();
        }
      }

      const slidingDown = this.body.velocity.y * this.upsideDown > 15;
      if ((touchingLeft || touchingRight) && slidingDown && this.recoilTimer <= 0) {
        const wallSide: -1 | 1 = touchingLeft ? -1 : 1;
        this.wallSlideDir = wallSide;
        this.contactNormalX = -wallSide;
        this.contactNormalY = 0;
        this.isLaunchStretch = false;
        this.squashTargetNormal = 0.88;
        if (this.squashNormal >= 0.88) {
          this.squashNormal = 0.88;
          this.squashVel = 0;
          this.syncVisualScale();
        }
        if (nowMs - this.lastWallSlideDustMs >= 70) {
          this.lastWallSlideDustMs = nowMs;
          this.spawnWallSlideDust(wallSide);
        }
      } else if (this.wallSlideDir !== 0) {
        this.wallSlideDir = 0;
        this.squashTargetNormal = 1;
        this.contactNormalX = 0;
        this.contactNormalY = 0;
      } else {
        const floorNormalY = this.upsideDown === 1 ? -1 : 1;
        if (!touchingCeiling && this.contactNormalY === floorNormalY) {
          this.contactNormalY = 0;
        }
        if (!touchingCeiling && Math.abs(this.squashNormal - 1) < 0.04) {
          this.contactNormalX = 0;
          this.contactNormalY = 0;
        }
      }
    }

    const wasRecoiling = this.recoilTimer > 0;
    const isActive = this.isEntangled || this.isFocused;

    // Allow diving directly from a liquid platform surface on Down / S / swipe-down
    if (isActive && touchingGround && this.onLiquidSurface && dive && !this.inLiquid) {
      this.inLiquid = true;
      this.onLiquidSurface = false;
      this.isDiving = false;
      this.setVelocityY(320 * this.upsideDown);
      this.y += 4 * this.upsideDown;
      gameEvents.emit('platform:liquid_plunge', { x: this.x, y: this.y });
    }

    if (
      this.dolphinLeap &&
      (touchingGround || this.inLiquid || this.body.velocity.y * this.upsideDown >= 0)
    ) {
      this.dolphinLeap = false;
    }
    // Holding Down to plunge must never turn into an air-dive that cancels buoyancy or the leap.
    const diveInput = dive && !this.inLiquid && !this.dolphinLeap;

    const mods = this.mutationModifiers ?? DEFAULT_MUTATION_MODIFIERS;
    const effectiveVelocityMult =
      this.velocityMultiplier * this.coherenceSpeedMultiplier * mods.speedMultiplier;
    const effectiveJumpMult =
      (this.fusionStack >= 2 ? PHYSICS.SUPER_QUANTA_JUMP_MULT : 1) * mods.jumpMultiplier;

    const res = stepHeroControl(
      {
        vx: this.body.velocity.x,
        vy: this.body.velocity.y,
        touchingGround: touchingGround && !this.inLiquid,
        recoilTimer: this.recoilTimer,
        recoilVx: this.recoilVx,
        velocityMultiplier: effectiveVelocityMult,
        upsideDown: this.upsideDown,
        flipX: this.flipX,
        animState: this.getAnimState(),
        isActive,
        nowMs,
        lastGroundedTimeMs: this.lastGroundedTimeMs,
        lastJumpPressedTimeMs: this.lastJumpPressedTimeMs,
        hasJumpedSinceGrounded: this.hasJumpedSinceGrounded,
        prevJumpPressed: this.prevJumpPressed,
        jumpCutApplied: this.jumpCutApplied || this.dolphinLeap,
        isDiving: this.isDiving,
        lastDiveEndTimeMs: this.lastDiveEndTimeMs,
        waveDashUntilMs: this.waveDashUntilMs,
        jumpMultiplier: effectiveJumpMult,
        onCryo: this.onPressurePlate ? false : this.onCryo,
        coyoteBonusMs: mods.coyoteBonusMs,
        jumpBufferBonusMs: mods.jumpBufferBonusMs,
        airControlMultiplier: mods.airControlMultiplier,
        waveDashSpeedMultiplier: mods.waveDashSpeedMultiplier
      },
      { left: goLeft, right: goRight, jump, dive: diveInput },
      delta
    );

    this.recoilTimer = res.recoilTimer;
    this.recoilVx = res.recoilVx;
    this.setVelocityX(res.vx);
    if (res.jumped) {
      this.isDiving = false;
      this.hasJumpedSinceGrounded = true;
      this.jumpCutApplied = false;
      this.lastJumpPressedTimeMs = Number.NEGATIVE_INFINITY;
      this.lastGroundedTimeMs = Number.NEGATIVE_INFINITY;
      this.setVelocityY(res.vy);
      this.triggerLaunchStretch(res.vx, res.vy, 1.24);
      if (res.waveDashed) {
        this.waveDashUntilMs = nowMs + PHYSICS.WAVE_DASH_DURATION_MS;
        this.lastDiveEndTimeMs = Number.NEGATIVE_INFINITY;
        if (mods.phaseDashInvulnMs > 0) {
          this.phaseDashInvulnUntilMs = nowMs + mods.phaseDashInvulnMs;
        }
        gameEvents.emit('hero:wavedash', { x: this.x, y: this.y });
      }
      gameEvents.emit('hero:jump');
    } else {
      if (res.dived) {
        this.isDiving = true;
        this.setVelocityY(res.vy);
        this.triggerLaunchStretch(res.vx, res.vy, 1.24);
        gameEvents.emit('hero:dive', { x: this.x, y: this.y });
      } else if (res.jumpCut) {
        this.jumpCutApplied = true;
        this.setVelocityY(res.vy);
      } else if (this.isLaunchStretch && !this.isDiving) {
        const curVx = res.vx;
        const curVy = this.body.velocity.y;
        const mag = Math.hypot(curVx, curVy);
        if (curVy * this.upsideDown < -45 && mag > 1) {
          this.stretchDirX = curVx / mag;
          this.stretchDirY = curVy / mag;
        } else if (Math.abs(curVy) < 45 || curVy * this.upsideDown >= 0) {
          // Relax cleanly to 1.0 at apex
          this.squashTargetNormal = 1;
          this.squashNormal += (1 - this.squashNormal) * 0.45;
          if (Math.abs(this.squashNormal - 1) < 0.025) {
            this.squashNormal = 1;
            this.squashVel = 0;
            this.isLaunchStretch = false;
          }
          this.syncVisualScale();
        }
      }
      const jumpJustPressed = jump && !this.prevJumpPressed;
      if (!touchingGround && jumpJustPressed) {
        this.lastJumpPressedTimeMs = nowMs;
      }
    }

    this.prevJumpPressed = jump;
    this.wasTouchingGround = touchingGround;
    this.wasTouchingCeiling = touchingCeiling;

    // Asymmetric gravity (Apex Hang-Time & Fall Gravity) + Terminal Velocity
    // Disable extra fall gravity while submerged in liquid so buoyancy dominates cleanly
    const asymFactor = this.inLiquid
      ? 1
      : getAsymmetricGravityMultiplier(
          this.body.velocity.y,
          this.upsideDown,
          touchingGround && !res.jumped,
          mods.apexHangTimeMultiplier
        );
    const worldGravityY = this.scene?.physics?.world?.gravity?.y ?? PHYSICS.GRAVITY_Y;
    const effectiveBaseGravity = Math.abs(worldGravityY) * mods.gravityMultiplier * this.upsideDown;
    const arcadeBody = this.body as Phaser.Physics.Arcade.Body;
    if (typeof arcadeBody.setGravityY === 'function') {
      arcadeBody.setGravityY(effectiveBaseGravity * asymFactor - worldGravityY);
    }
    const clampedVy = clampFallVelocity(this.body.velocity.y, this.upsideDown, this.isDiving);
    if (clampedVy !== this.body.velocity.y) {
      this.setVelocityY(clampedVy);
    }

    this.setFlipX(res.flipX);
    this.play(this.getAnimKey(res.animState), true);

    if (wasRecoiling) {
      return;
    }

    // Translucent shimmering pulse when quantum tunneling charges are active
    if (this.tunnelCharges > 0) {
      const pulseAlpha = 0.5 + 0.25 * Math.sin(Date.now() * 0.008);
      if (typeof this.setAlpha === 'function') {
        this.setAlpha(pulseAlpha);
      }
    } else if (this.alpha !== 1 && typeof this.setAlpha === 'function') {
      this.setAlpha(1);
    }
  }
}
