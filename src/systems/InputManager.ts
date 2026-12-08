import { TUNING } from '@/config/physics';
import { createDoubleTapTracker, registerDirectionTap } from '@/utils/movement';

/**
 * One global input abstraction: keyboard and touch behind clean intents.
 *
 * Keybinds:
 *   Move: A/D or Left/Right
 *   Jump / Double Jump: Space, W, Z, Up
 *   Dash: Double-tap Left/Right (or ShiftLeft / ShiftRight)
 *   Melee Attack: J or X
 *   Interact / Lantern Pulse: E
 */

const LEFT_KEYS = ['ArrowLeft', 'KeyA'];
const RIGHT_KEYS = ['ArrowRight', 'KeyD'];
const DOWN_KEYS = ['ArrowDown', 'KeyS'];
const JUMP_KEYS = ['Space', 'KeyZ', 'KeyW', 'ArrowUp'];
const DASH_KEYS = ['ShiftLeft', 'ShiftRight'];
const ATTACK_KEYS = ['KeyJ', 'KeyX'];
const INTERACT_KEYS = ['KeyE'];

const CAPTURED = new Set([
  ...LEFT_KEYS,
  ...RIGHT_KEYS,
  ...DOWN_KEYS,
  ...JUMP_KEYS,
  ...DASH_KEYS,
  ...ATTACK_KEYS,
  ...INTERACT_KEYS,
]);

export interface DashIntent {
  triggered: boolean;
  /** -1 or 1 if triggered by directional double-tap, 0 if Shift (use facing). */
  dir: -1 | 0 | 1;
}

class InputManager {
  private held = new Set<string>();
  private jumpQueued = false;
  private dashQueued: DashIntent = { triggered: false, dir: 0 };
  private attackQueued = false;
  private interactQueued = false;
  private tapTracker = createDoubleTapTracker();
  private touch = { left: false, right: false, jump: false };

  constructor() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!CAPTURED.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;

    this.held.add(event.code);

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (LEFT_KEYS.includes(event.code)) {
      const dir = registerDirectionTap(this.tapTracker, -1, now, TUNING.doubleTapMs);
      if (dir !== 0) this.dashQueued = { triggered: true, dir };
    } else if (RIGHT_KEYS.includes(event.code)) {
      const dir = registerDirectionTap(this.tapTracker, 1, now, TUNING.doubleTapMs);
      if (dir !== 0) this.dashQueued = { triggered: true, dir };
    }

    if (JUMP_KEYS.includes(event.code)) this.jumpQueued = true;
    if (DASH_KEYS.includes(event.code)) this.dashQueued = { triggered: true, dir: 0 };
    if (ATTACK_KEYS.includes(event.code)) this.attackQueued = true;
    if (INTERACT_KEYS.includes(event.code)) this.interactQueued = true;
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (!CAPTURED.has(event.code)) return;
    event.preventDefault();
    this.held.delete(event.code);
  };

  private onBlur = (): void => {
    this.held.clear();
    this.touch.left = this.touch.right = this.touch.jump = false;
    this.clearTransient();
  };

  get left(): boolean {
    return this.touch.left || LEFT_KEYS.some((k) => this.held.has(k));
  }

  get right(): boolean {
    return this.touch.right || RIGHT_KEYS.some((k) => this.held.has(k));
  }

  get down(): boolean {
    return DOWN_KEYS.some((k) => this.held.has(k));
  }

  /** True while a jump button is held — used for variable jump height. */
  get jumpHeld(): boolean {
    return this.touch.jump || JUMP_KEYS.some((k) => this.held.has(k));
  }

  consumeJump(): boolean {
    if (!this.jumpQueued) return false;
    this.jumpQueued = false;
    return true;
  }

  consumeDash(): DashIntent {
    if (!this.dashQueued.triggered) return { triggered: false, dir: 0 };
    const result = { ...this.dashQueued };
    this.dashQueued = { triggered: false, dir: 0 };
    return result;
  }

  consumeAttack(): boolean {
    if (!this.attackQueued) return false;
    this.attackQueued = false;
    return true;
  }

  consumeInteract(): boolean {
    if (!this.interactQueued) return false;
    this.interactQueued = false;
    return true;
  }

  /** Called by on-screen touch buttons. */
  setTouch(action: 'left' | 'right' | 'jump', down: boolean): void {
    this.touch[action] = down;
    if (action === 'jump' && down) this.jumpQueued = true;
  }

  /** Drop transient state between levels/pauses so a press does not leak. */
  clearTransient(): void {
    this.jumpQueued = false;
    this.dashQueued = { triggered: false, dir: 0 };
    this.attackQueued = false;
    this.interactQueued = false;
    this.tapTracker = createDoubleTapTracker();
  }

  destroy(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
}

export const input = new InputManager();
