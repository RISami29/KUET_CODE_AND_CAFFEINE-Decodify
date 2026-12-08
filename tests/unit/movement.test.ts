import { describe, expect, it } from 'vitest';
import {
  AirJumpBudget,
  canAffordDash,
  createDoubleTapTracker,
  regenDashEnergy,
  registerDirectionTap,
  spendDashEnergy,
} from '@/utils/movement';

describe('AirJumpBudget', () => {
  it('allows exactly one extra airborne jump and prevents a third jump until reset', () => {
    const budget = new AirJumpBudget(1);
    expect(budget.count).toBe(1);
    expect(budget.consume()).toBe(true);
    expect(budget.count).toBe(0);
    expect(budget.consume()).toBe(false);

    budget.reset();
    expect(budget.count).toBe(1);
    expect(budget.consume()).toBe(true);
  });
});

describe('Dash energy economy', () => {
  it('blocks dash when energy is below cost and regenerates cleanly up to max', () => {
    let state = { energy: 100, maxEnergy: 100 };
    expect(canAffordDash(state, 50)).toBe(true);

    state = spendDashEnergy(state, 50);
    expect(state.energy).toBe(50);

    state = spendDashEnergy(state, 50);
    expect(state.energy).toBe(0);
    expect(canAffordDash(state, 50)).toBe(false);

    // Attempt overspend leaves energy unchanged
    const unchanged = spendDashEnergy(state, 50);
    expect(unchanged.energy).toBe(0);

    // Regenerate 1s at 32/s -> 32, then 5s -> clamped at 100
    state = regenDashEnergy(state, 32, 1);
    expect(state.energy).toBe(32);
    state = regenDashEnergy(state, 32, 5);
    expect(state.energy).toBe(100);
  });
});

describe('Double-tap directional dash detection', () => {
  it('triggers dash within the window and ignores slow or opposite-direction taps', () => {
    const tracker = createDoubleTapTracker();

    expect(registerDirectionTap(tracker, 1, 100, 240)).toBe(0);
    expect(registerDirectionTap(tracker, 1, 280, 240)).toBe(1);

    // Resets after triggering
    expect(registerDirectionTap(tracker, 1, 350, 240)).toBe(0);

    // Opposite direction does not trigger
    expect(registerDirectionTap(tracker, -1, 420, 240)).toBe(0);

    // Too slow does not trigger
    expect(registerDirectionTap(tracker, -1, 800, 240)).toBe(0);
  });
});
