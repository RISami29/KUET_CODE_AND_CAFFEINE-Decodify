import { TUNING_KEY } from './game';

/**
 * Every number that decides how the game *feels* lives here.
 *
 * These are deliberately mutable: the in-game tuning panel (`~`) edits this
 * object live, and the values are persisted to localStorage. Physics reads
 * them every frame, so changes are instant — no reload.
 */
export const TUNING = {
  /** Downward acceleration, px/s². Arcade physics world gravity. */
  gravity: 1900,
  /** Terminal fall speed, px/s. */
  maxFall: 900,

  /** Horizontal acceleration while a direction is held, px/s². */
  runAccel: 2600,
  /** Deceleration when no direction is held on the ground, px/s². */
  runDecel: 3200,
  /** Acceleration while airborne, px/s². Lower = floatier control. */
  airAccel: 1850,
  /** Top running speed, px/s. */
  maxRun: 270,

  /** Instant upward speed applied on jump, px/s. Height ≈ v² / (2·gravity). */
  jumpVelocity: 650,
  /** Multiply upward velocity by this when jump is released early. */
  jumpCut: 0.45,
  /** Grace period after leaving a ledge where a jump still works, ms. */
  coyoteMs: 115,
  /** How early a jump press is remembered before landing, ms. */
  jumpBufferMs: 135,

  /** Extra mid-air jumps allowed (1 = double jump). */
  airJumps: 1,
  /** Relative upward velocity of an air jump. */
  airJumpMultiplier: 0.88,

  /** Horizontal speed during a dash, px/s. */
  dashSpeed: 560,
  /** Duration of a dash burst, ms. */
  dashDurationMs: 170,
  /** Maximum dash energy capacity. */
  dashEnergyMax: 100,
  /** Energy spent per dash. */
  dashEnergyCost: 50,
  /** Dash energy regenerated per second. */
  dashRegenPerSec: 32,
  /** Max time between taps to trigger a double-tap dash, ms. */
  doubleTapMs: 240,

  /** Cooldown between melee lantern swipes, ms. */
  attackCooldownMs: 280,
  /** Reach of melee swipe in front of Finn, px. */
  attackRange: 44,
  /** Cooldown between lantern illumination pulses, ms. */
  lanternCooldownMs: 900,

  /** Upward speed after stomping an enemy, px/s. */
  stompBounce: 430,
  /** Upward speed from a spring, px/s. */
  springVelocity: 980,

  /** Invulnerability window after taking a hit, ms. */
  invulnMs: 1200,
  /** Horizontal knockback away from the thing that hit you, px/s. */
  knockbackX: 210,
  /** Vertical knockback when hit, px/s. */
  knockbackY: 300,
};

export type TuningKey = keyof typeof TUNING;

export interface TuningMeta {
  label: string;
  step: number;
  min: number;
  max: number;
  note?: string;
}

/** Order here is the order shown in the tuning panel. */
export const TUNING_META: Record<TuningKey, TuningMeta> = {
  gravity: { label: 'gravity', step: 50, min: 400, max: 4000 },
  maxFall: { label: 'max fall speed', step: 50, min: 200, max: 2000 },
  runAccel: { label: 'run accel', step: 100, min: 200, max: 6000 },
  runDecel: { label: 'run decel', step: 100, min: 200, max: 6000 },
  airAccel: { label: 'air accel', step: 100, min: 200, max: 6000 },
  maxRun: { label: 'max run speed', step: 10, min: 60, max: 600 },
  jumpVelocity: {
    label: 'jump velocity',
    step: 10,
    min: 200,
    max: 1100,
    note: 'higher = taller jump',
  },
  jumpCut: { label: 'jump cut', step: 0.05, min: 0.1, max: 1 },
  coyoteMs: { label: 'coyote time (ms)', step: 10, min: 0, max: 300 },
  jumpBufferMs: { label: 'jump buffer (ms)', step: 10, min: 0, max: 300 },
  airJumps: { label: 'air jumps', step: 1, min: 0, max: 2 },
  airJumpMultiplier: { label: 'air jump mult', step: 0.05, min: 0.5, max: 1.1 },
  dashSpeed: { label: 'dash speed', step: 20, min: 300, max: 900 },
  dashDurationMs: { label: 'dash duration (ms)', step: 10, min: 80, max: 350 },
  dashEnergyMax: { label: 'dash energy max', step: 10, min: 50, max: 200 },
  dashEnergyCost: { label: 'dash energy cost', step: 5, min: 20, max: 100 },
  dashRegenPerSec: { label: 'dash regen / s', step: 2, min: 5, max: 80 },
  doubleTapMs: { label: 'double-tap (ms)', step: 20, min: 120, max: 400 },
  attackCooldownMs: { label: 'attack cd (ms)', step: 20, min: 120, max: 600 },
  attackRange: { label: 'attack range (px)', step: 4, min: 24, max: 72 },
  lanternCooldownMs: { label: 'lantern cd (ms)', step: 50, min: 300, max: 2000 },
  stompBounce: { label: 'stomp bounce', step: 10, min: 0, max: 900 },
  springVelocity: { label: 'spring power', step: 20, min: 0, max: 1800 },
  invulnMs: { label: 'invuln time (ms)', step: 100, min: 0, max: 4000 },
  knockbackX: { label: 'knockback x', step: 10, min: 0, max: 800 },
  knockbackY: { label: 'knockback y', step: 10, min: 0, max: 800 },
};

export const TUNING_KEYS = Object.keys(TUNING_META) as TuningKey[];

const DEFAULTS: Record<TuningKey, number> = { ...TUNING };

/** Load saved tuning overrides from localStorage. Safe to call in Node. */
export function loadTuningOverrides(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(TUNING_KEY);
    if (!raw) return;
    const stored = JSON.parse(raw) as Partial<Record<TuningKey, number>>;
    for (const key of TUNING_KEYS) {
      const value = stored[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        TUNING[key] = value;
      }
    }
  } catch {
    // Corrupt tuning data should never stop the game from booting.
  }
}

export function saveTuningOverrides(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const out: Record<string, number> = {};
    for (const key of TUNING_KEYS) {
      if (TUNING[key] !== DEFAULTS[key]) out[key] = TUNING[key];
    }
    localStorage.setItem(TUNING_KEY, JSON.stringify(out));
  } catch {
    // Ignore quota/private-mode errors.
  }
}

export function resetTuning(): void {
  for (const key of TUNING_KEYS) TUNING[key] = DEFAULTS[key];
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(TUNING_KEY);
  } catch {
    // ignore
  }
}
