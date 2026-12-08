import { describe, expect, it } from 'vitest';
import { buildEndlessLevel, buildFreeRoamLevel } from '@/systems/EndlessGenerator';
import { validateLevel } from '@/utils/validateLevel';

describe('EndlessGenerator', () => {
  it('generates structurally valid, rectangular levels with a goal across waves 1..6', () => {
    for (let wave = 1; wave <= 6; wave++) {
      const def = buildEndlessLevel(wave);
      const { errors } = validateLevel(def, `endless-${wave}`);
      expect(errors, errors.join('\n')).toEqual([]);
      expect(def.id).toBe(`endless-${wave}`);
      expect(def.objects?.some((o) => o.type === 'goal')).toBe(true);
    }
  });

  it('scales map width as waves progress', () => {
    const w1 = buildEndlessLevel(1);
    const w5 = buildEndlessLevel(5);
    expect(w5.map[0].length).toBeGreaterThan(w1.map[0].length);
  });

  it('generates structurally valid Free Roam exploration zones 1..6', () => {
    for (let zone = 1; zone <= 6; zone++) {
      const def = buildFreeRoamLevel(zone);
      const { errors } = validateLevel(def, `freeroam-${zone}`);
      expect(errors, errors.join('\n')).toEqual([]);
      expect(def.id).toBe(`freeroam-${zone}`);
      expect(def.objects?.some((o) => o.type === 'goal')).toBe(true);
    }
  });
});
