export const MAX_TETHER_X = 18;
export const DEADZONE_X = 6;
export const FLICK_JUMP_THRESHOLD_Y = 12;
export const FLICK_UP_WINDOW_MS = 160;
export const JUMP_REARM_DROP_Y = 6;
export const FLICK_DOWN_THRESHOLD_Y = 24;
export const FLICK_DOWN_WINDOW_MS = 130;
export const HOLD_DOWN_THRESHOLD_Y = 20;
export const DOUBLE_TAP_WINDOW_MS = 220;
export const DOUBLE_TAP_MAX_DIST_PX = 72;

export interface TouchInputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpJustPressed?: boolean;
  jumpHeld?: boolean;
  diveRequested?: boolean;
  isHoldingDown?: boolean;
}

export interface PointerDownResult {
  doubleTap: boolean;
  isPrimary?: boolean;
}

export class MobileTouchController {
  public isPointerDown = false;
  public activePointerId: number | null = null;
  public anchorX = 0;
  public anchorY = 0;
  public pointerX = 0;
  public pointerY = 0;
  public minPointerY = 0;
  public lastFlickUpAtMs = Number.NEGATIVE_INFINITY;
  public lastFlickDownAtMs = Number.NEGATIVE_INFINITY;
  public lastReleaseAtMs = Number.NEGATIVE_INFINITY;
  public lastFlickX = 0;
  public lastFlickY = 0;
  public lastFlickUpX = 0;
  public lastFlickUpY = 0;
  public lastFlickDownX = 0;
  public lastFlickDownY = 0;
  public lastReleaseX = 0;
  public lastReleaseY = 0;

  private lastPointerDownTime = Number.NEGATIVE_INFINITY;
  private lastPointerDownX = 0;
  private lastPointerDownY = 0;
  private anchorTimeMs = 0;
  private upMoveStartMs: number | null = null;
  private downMoveStartMs: number | null = null;
  private recentJumpPeakY: number | null = null;
  private recentJumpDropStartMs: number | null = null;
  private leftGroundDuringJump = false;
  private jumpActive = false;

  public state: TouchInputState = {
    left: false,
    right: false,
    jump: false,
    jumpJustPressed: false,
    jumpHeld: false,
    diveRequested: false,
    isHoldingDown: false
  };

  public onPointerDown(x: number, y: number, timeMs: number, pointerId = 0): PointerDownResult {
    if (this.isPointerDown && this.activePointerId !== null && this.activePointerId !== pointerId) {
      return { doubleTap: false, isPrimary: false };
    }

    const tapDist = Math.hypot(x - this.lastPointerDownX, y - this.lastPointerDownY);
    const doubleTap =
      timeMs - this.lastPointerDownTime < DOUBLE_TAP_WINDOW_MS && tapDist <= DOUBLE_TAP_MAX_DIST_PX;
    this.lastPointerDownTime = doubleTap ? Number.NEGATIVE_INFINITY : timeMs;
    this.lastPointerDownX = x;
    this.lastPointerDownY = y;

    this.isPointerDown = true;
    this.activePointerId = pointerId;
    this.anchorX = x;
    this.anchorY = y;
    this.pointerX = x;
    this.pointerY = y;
    this.minPointerY = y;
    this.anchorTimeMs = timeMs;
    this.upMoveStartMs = null;
    this.downMoveStartMs = null;
    this.recentJumpPeakY = null;
    this.recentJumpDropStartMs = null;
    this.leftGroundDuringJump = false;
    this.jumpActive = false;

    this.state.left = false;
    this.state.right = false;
    this.state.jump = false;
    this.state.jumpJustPressed = false;
    this.state.jumpHeld = false;
    this.state.diveRequested = false;
    this.state.isHoldingDown = false;

    return { doubleTap, isPrimary: true };
  }

  public onPointerMove(
    x: number,
    y: number,
    timeMs: number,
    touchingGround = false,
    pointerId?: number,
    upsideDown = 1,
    invertOnUpsideDown = true
  ): TouchInputState {
    if (!this.isPointerDown) return this.state;
    if (
      pointerId !== undefined &&
      this.activePointerId !== null &&
      pointerId !== this.activePointerId
    ) {
      return this.state;
    }

    this.pointerX = x;
    this.pointerY = y;

    // 1. Floating Thumb-Ribbon horizontal anchor
    if (x - this.anchorX > MAX_TETHER_X) {
      this.anchorX = x - MAX_TETHER_X;
    } else if (x - this.anchorX < -MAX_TETHER_X) {
      this.anchorX = x + MAX_TETHER_X;
    }

    const dx = x - this.anchorX;
    this.state.right = dx > DEADZONE_X;
    this.state.left = dx < -DEADZONE_X;

    // 2. Impulse Flick-Jump & Flick-Down (inverted when upsideDown === -1 and enabled)
    const dir = invertOnUpsideDown && upsideDown < 0 ? -1 : 1;
    const rawDy = (y - this.anchorY) * dir;
    if (!this.jumpActive) {
      if (
        this.recentJumpPeakY !== null &&
        this.recentJumpDropStartMs !== null &&
        timeMs - this.recentJumpDropStartMs >= FLICK_DOWN_WINDOW_MS
      ) {
        this.recentJumpPeakY = null;
        this.recentJumpDropStartMs = null;
      }

      const peakDiveTriggered =
        this.recentJumpPeakY !== null &&
        this.recentJumpDropStartMs !== null &&
        (y - this.recentJumpPeakY) * dir >= FLICK_DOWN_THRESHOLD_Y &&
        timeMs - this.recentJumpDropStartMs < FLICK_DOWN_WINDOW_MS;

      this.state.isHoldingDown = rawDy > HOLD_DOWN_THRESHOLD_Y;
      if (rawDy <= 3) {
        // Keep flick-down window fresh while running horizontally
        this.anchorTimeMs = timeMs;
      }
      if (rawDy >= -3) {
        this.upMoveStartMs = null;
      } else if (this.upMoveStartMs === null) {
        this.upMoveStartMs = timeMs;
      }

      if (peakDiveTriggered) {
        this.state.diveRequested = true;
        this.lastFlickDownAtMs = timeMs;
        this.lastFlickDownX = x;
        this.lastFlickDownY = y;
        this.lastFlickX = x;
        this.lastFlickY = y;
        this.anchorY = y;
        this.anchorTimeMs = timeMs;
        this.minPointerY = y;
        this.upMoveStartMs = null;
        this.downMoveStartMs = null;
        this.recentJumpPeakY = null;
        this.recentJumpDropStartMs = null;
      } else if (rawDy < -FLICK_JUMP_THRESHOLD_Y) {
        const startMs = this.upMoveStartMs ?? timeMs;
        if (timeMs - startMs <= FLICK_UP_WINDOW_MS) {
          this.jumpActive = true;
          this.leftGroundDuringJump = !touchingGround;
          this.minPointerY = y;
          this.downMoveStartMs = null;
          this.recentJumpPeakY = null;
          this.recentJumpDropStartMs = null;
          this.lastFlickUpAtMs = timeMs;
          this.lastFlickUpX = x;
          this.lastFlickUpY = y;
          this.lastFlickX = x;
          this.lastFlickY = y;
          this.state.jump = true;
          this.state.jumpJustPressed = true;
          this.state.jumpHeld = true;
          this.state.isHoldingDown = false;
          this.upMoveStartMs = null;
        } else {
          // Slow upward drift re-centers anchor instead of triggering an unintended jump
          this.anchorY = y;
          this.anchorTimeMs = timeMs;
          this.minPointerY = y;
          this.upMoveStartMs = null;
        }
      } else if (
        rawDy > FLICK_DOWN_THRESHOLD_Y &&
        timeMs - this.anchorTimeMs < FLICK_DOWN_WINDOW_MS
      ) {
        this.state.diveRequested = true;
        this.lastFlickDownAtMs = timeMs;
        this.lastFlickDownX = x;
        this.lastFlickDownY = y;
        this.lastFlickX = x;
        this.lastFlickY = y;
        this.anchorY = y;
        this.anchorTimeMs = timeMs;
        this.minPointerY = y;
        this.upMoveStartMs = null;
        this.downMoveStartMs = null;
        this.recentJumpPeakY = null;
        this.recentJumpDropStartMs = null;
      } else if (rawDy > 0 && timeMs - this.anchorTimeMs >= FLICK_DOWN_WINDOW_MS) {
        // Slowly re-center vertical anchor on slow drift toward dive direction while preserving hold-down
        if (rawDy <= HOLD_DOWN_THRESHOLD_Y) {
          this.anchorY = y;
          this.anchorTimeMs = timeMs;
        }
      }
    } else {
      this.state.isHoldingDown = false;
      this.upMoveStartMs = null;
      if (!touchingGround) {
        this.leftGroundDuringJump = true;
      }
      const dropDelta = (y - this.minPointerY) * dir;
      if (dropDelta < 0) {
        this.minPointerY = y;
        this.downMoveStartMs = null;
      } else if (dropDelta <= 3) {
        this.downMoveStartMs = null;
      } else if (this.downMoveStartMs === null) {
        this.downMoveStartMs = timeMs;
      }

      // Direct jump -> flick-down dive in a single fluid gesture
      if (
        dropDelta >= FLICK_DOWN_THRESHOLD_Y &&
        timeMs - (this.downMoveStartMs ?? timeMs) < FLICK_DOWN_WINDOW_MS
      ) {
        this.state.jump = false;
        this.state.jumpHeld = false;
        this.state.diveRequested = true;
        this.jumpActive = false;
        this.leftGroundDuringJump = false;
        this.lastFlickDownAtMs = timeMs;
        this.lastFlickDownX = x;
        this.lastFlickDownY = y;
        this.lastFlickX = x;
        this.lastFlickY = y;
        this.anchorY = y;
        this.anchorTimeMs = timeMs;
        this.minPointerY = y;
        this.downMoveStartMs = null;
        this.recentJumpPeakY = null;
        this.recentJumpDropStartMs = null;
      } else if (dropDelta >= JUMP_REARM_DROP_Y || (this.leftGroundDuringJump && touchingGround)) {
        // Preserve recent peak briefly when re-arming mid-air so a multi-frame flick-down still dives
        if (dropDelta >= JUMP_REARM_DROP_Y && !touchingGround) {
          this.recentJumpPeakY = this.minPointerY;
          this.recentJumpDropStartMs = this.downMoveStartMs ?? timeMs;
        } else {
          this.recentJumpPeakY = null;
          this.recentJumpDropStartMs = null;
        }
        // Release jump on slight pullback OR landing so thumb staying high never causes auto-pogo
        this.state.jump = false;
        this.state.jumpHeld = false;
        this.jumpActive = false;
        this.leftGroundDuringJump = false;
        this.anchorY = y;
        this.anchorTimeMs = timeMs;
        this.minPointerY = y;
        this.downMoveStartMs = null;
      }
    }

    return this.state;
  }

  public setDirectControls(controls: Partial<TouchInputState>): void {
    if (controls.left !== undefined) this.state.left = controls.left;
    if (controls.right !== undefined) this.state.right = controls.right;
    if (controls.jump !== undefined) this.state.jump = controls.jump;
    if (controls.jumpJustPressed !== undefined) {
      this.state.jumpJustPressed = controls.jumpJustPressed;
    }
    if (controls.jumpHeld !== undefined) this.state.jumpHeld = controls.jumpHeld;
    if (controls.diveRequested !== undefined) this.state.diveRequested = controls.diveRequested;
    if (controls.isHoldingDown !== undefined) this.state.isHoldingDown = controls.isHoldingDown;
  }

  public onPointerUp(pointerId?: number, timeMs?: number): TouchInputState {
    if (
      pointerId !== undefined &&
      this.activePointerId !== null &&
      pointerId !== this.activePointerId
    ) {
      return this.state;
    }

    this.lastReleaseAtMs =
      timeMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now());
    this.lastReleaseX = this.pointerX;
    this.lastReleaseY = this.pointerY;
    this.isPointerDown = false;
    this.activePointerId = null;
    this.upMoveStartMs = null;
    this.downMoveStartMs = null;
    this.recentJumpPeakY = null;
    this.recentJumpDropStartMs = null;
    this.leftGroundDuringJump = false;
    this.jumpActive = false;
    this.state.left = false;
    this.state.right = false;
    this.state.jump = false;
    this.state.jumpJustPressed = false;
    this.state.jumpHeld = false;
    this.state.diveRequested = false;
    this.state.isHoldingDown = false;
    return this.state;
  }

  public consumeFrameFlags(): void {
    this.state.jumpJustPressed = false;
    this.state.diveRequested = false;
  }

  public reset(): void {
    this.onPointerUp();
    this.lastPointerDownTime = Number.NEGATIVE_INFINITY;
    this.lastPointerDownX = 0;
    this.lastPointerDownY = 0;
    this.anchorX = 0;
    this.anchorY = 0;
    this.pointerX = 0;
    this.pointerY = 0;
    this.minPointerY = 0;
    this.anchorTimeMs = 0;
    this.upMoveStartMs = null;
    this.downMoveStartMs = null;
    this.recentJumpPeakY = null;
    this.recentJumpDropStartMs = null;
    this.leftGroundDuringJump = false;
  }
}
