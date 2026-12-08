/**
 * Pure, Phaser-free movement & combat state helpers so B01/B02/B03 logic is
 * directly unit-testable in Node (Vitest).
 */

export interface DashEnergyState {
  energy: number;
  maxEnergy: number;
}

export function canAffordDash(state: DashEnergyState, cost: number): boolean {
  return state.energy >= cost;
}

export function spendDashEnergy(state: DashEnergyState, cost: number): DashEnergyState {
  if (!canAffordDash(state, cost)) return state;
  return {
    energy: Math.max(0, state.energy - cost),
    maxEnergy: state.maxEnergy,
  };
}

export function regenDashEnergy(
  state: DashEnergyState,
  regenPerSec: number,
  dtSec: number,
): DashEnergyState {
  if (dtSec <= 0 || state.energy >= state.maxEnergy) return state;
  return {
    energy: Math.min(state.maxEnergy, state.energy + regenPerSec * dtSec),
    maxEnergy: state.maxEnergy,
  };
}

export interface DoubleTapTracker {
  lastDir: -1 | 0 | 1;
  lastTapAt: number;
}

export function createDoubleTapTracker(): DoubleTapTracker {
  return { lastDir: 0, lastTapAt: -Infinity };
}

/**
 * Records a directional keydown press. Returns the dash direction (-1 or 1) if
 * this press completes a double-tap within `windowMs`, otherwise 0.
 */
export function registerDirectionTap(
  tracker: DoubleTapTracker,
  dir: -1 | 1,
  nowMs: number,
  windowMs: number,
): -1 | 0 | 1 {
  if (tracker.lastDir === dir && nowMs - tracker.lastTapAt <= windowMs) {
    tracker.lastDir = 0;
    tracker.lastTapAt = -Infinity;
    return dir;
  }
  tracker.lastDir = dir;
  tracker.lastTapAt = nowMs;
  return 0;
}

/**
 * Pure air-jump budget helper: guarantees at most `maxAirJumps` extra jumps
 * between ground/stomp/spring resets.
 */
export class AirJumpBudget {
  private remaining: number;

  constructor(private maxAirJumps: number) {
    this.remaining = Math.max(0, Math.floor(maxAirJumps));
  }

  get count(): number {
    return this.remaining;
  }

  setMax(maxAirJumps: number): void {
    this.maxAirJumps = Math.max(0, Math.floor(maxAirJumps));
    this.remaining = Math.min(this.remaining, this.maxAirJumps);
  }

  reset(): void {
    this.remaining = this.maxAirJumps;
  }

  consume(): boolean {
    if (this.remaining <= 0) return false;
    this.remaining -= 1;
    return true;
  }
}
