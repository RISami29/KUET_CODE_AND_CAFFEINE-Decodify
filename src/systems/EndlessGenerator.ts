import { seededRandom } from '@/utils/math';
import type { LevelDef, SpawnSpec, ThemeName } from '@/types';

const ENDLESS_THEMES: ThemeName[] = [
  'lanternfall',
  'whispering_woods',
  'old_railway',
  'mossbell',
  'rootdeep',
  'heart_of_forest',
];

const REGION_TITLES = [
  'Lanternfall Outskirts',
  'Whispering Canopy',
  'Rusted Tracks',
  'Mossbell Rooftops',
  'Rootdeep Depths',
  'Forest Sanctuary',
];

/**
 * Deterministic, safe procedural wave generator for Endless Survival mode.
 */
export function buildEndlessLevel(wave: number): LevelDef {
  const safeWave = Math.max(1, Math.floor(wave));
  const rand = seededRandom(safeWave * 7919 + 1337);
  const themeIndex = (safeWave - 1) % ENDLESS_THEMES.length;
  const theme = ENDLESS_THEMES[themeIndex];

  const height = 17;
  const segments = Math.min(8, 4 + Math.floor(safeWave / 2));
  const startWidth = 10;
  const endWidth = 10;
  const segWidth = 10;
  const width = startWidth + segments * segWidth + endWidth;

  const grid: string[][] = Array.from({ length: height }, () => Array(width).fill('.'));
  const objects: SpawnSpec[] = [];

  const setFloor = (x0: number, x1: number) => {
    for (let x = x0; x < x1; x++) {
      grid[15][x] = '#';
      grid[16][x] = '#';
    }
  };

  setFloor(0, startWidth);
  objects.push({ type: 'coin', x: 5, y: 14 });
  objects.push({ type: 'coin', x: 7, y: 14 });

  for (let s = 0; s < segments; s++) {
    const base = startWidth + s * segWidth;
    const gap = rand() < 0.7 ? 2 + (rand() < 0.4 ? 1 : 0) : 0;
    const landStart = base + gap;
    const landEnd = base + segWidth;

    setFloor(landStart, landEnd);

    const platRow = 11 + (s % 2);
    const platStart = landStart + 1;
    const platEnd = Math.min(landEnd - 1, platStart + 4);
    if (platEnd - platStart >= 3) {
      for (let x = platStart; x < platEnd; x++) grid[platRow][x] = '=';
      objects.push({ type: 'coin', x: platStart + 1, y: platRow - 1 });
      if (platEnd - platStart >= 4) {
        objects.push({ type: 'coin', x: platStart + 2, y: platRow - 1 });
      }
    }

    if (gap === 3 && rand() < 0.5) {
      objects.push({
        type: 'platform.moving',
        x: base,
        y: 13,
        dx: 2,
        dy: 0,
        speed: 75 + Math.min(45, safeWave * 5),
      });
    }

    const midX = landStart + Math.floor((landEnd - landStart) / 2);
    if (midX > landStart + 1 && midX < landEnd - 2) {
      if (rand() < 0.42) {
        grid[14][midX] = '^';
      } else if (rand() < 0.35) {
        grid[14][midX] = 'S';
      }
    }

    const enemyRoll = rand();
    const stalkerChance = Math.min(0.6, 0.25 + safeWave * 0.08);
    const wispChance = Math.min(0.35, 0.1 + safeWave * 0.05);

    if (enemyRoll < wispChance && safeWave >= 2) {
      objects.push({
        type: 'enemy.wisp',
        x: landStart + 3,
        y: 11,
        speed: 58 + Math.min(40, safeWave * 4),
      });
    } else if (enemyRoll < wispChance + stalkerChance) {
      objects.push({
        type: 'enemy.stalker',
        x: Math.min(landEnd - 2, landStart + 4),
        y: 14,
        speed: 64 + Math.min(44, safeWave * 4),
        aggroRange: 155 + Math.min(55, safeWave * 6),
      });
    } else {
      objects.push({
        type: 'enemy.walker',
        x: Math.min(landEnd - 2, landStart + 4),
        y: 14,
      });
    }

    if (s === Math.floor(segments / 2) && safeWave % 2 === 0) {
      objects.push({ type: 'pickup.ember', x: platStart + 1, y: platRow - 2 });
    }
  }

  const endStart = startWidth + segments * segWidth;
  setFloor(endStart, width);
  objects.push({ type: 'coin', x: endStart + 2, y: 14 });
  objects.push({ type: 'goal', x: width - 3, y: 14 });

  return {
    id: `endless-${safeWave}`,
    world: 99,
    name: `Endless Wave ${safeWave} · ${REGION_TITLES[themeIndex]}`,
    theme,
    playerStart: { x: 2, y: 14 },
    legend: {
      '#': 'solid',
      '=': 'oneway',
      '^': 'spike',
      S: 'spring',
    },
    hint: `Endless Wave ${safeWave} — Reach the Lantern Post to advance! Difficulty scales every wave.`,
    map: grid.map((row) => row.join('')),
    objects,
  };
}

/**
 * Wide, open non-story Free Roam exploration playground across Lumeria.
 * Reach the Lantern Post or press R anytime to roll a new zone.
 */
export function buildFreeRoamLevel(zone: number): LevelDef {
  const safeZone = Math.max(1, Math.floor(zone));
  const rand = seededRandom(safeZone * 104729 + 42);
  const themeIndex = (safeZone - 1) % ENDLESS_THEMES.length;
  const theme = ENDLESS_THEMES[themeIndex];

  const height = 17;
  const width = 104;
  const grid: string[][] = Array.from({ length: height }, () => Array(width).fill('.'));
  const objects: SpawnSpec[] = [];

  const gapSet = new Set<number>();
  for (const [g0, g1] of [
    [22, 25],
    [48, 52],
    [76, 80],
  ]) {
    for (let x = g0; x < g1; x++) gapSet.add(x);
  }

  for (let x = 0; x < width; x++) {
    if (!gapSet.has(x)) {
      grid[15][x] = '#';
      grid[16][x] = '#';
    }
  }

  // Multi-tiered exploration platforms (low, mid, high canopy)
  const platSpecs: Array<[number, number, number]> = [
    [12, 8, 15],
    [9, 13, 20],
    [11, 28, 36],
    [8, 33, 41],
    [12, 55, 63],
    [9, 60, 68],
    [6, 63, 69],
    [11, 83, 91],
  ];
  for (const [row, x0, x1] of platSpecs) {
    for (let x = x0; x < x1; x++) grid[row][x] = '=';
    objects.push({ type: 'coin', x: x0 + 2, y: row - 1 });
    objects.push({ type: 'coin', x: x1 - 3, y: row - 1 });
  }

  // Springs & moving platforms for playful traversal
  grid[14][18] = 'S';
  grid[14][44] = 'S';
  grid[14][72] = 'S';

  objects.push(
    { type: 'platform.moving', x: 22, y: 13, dx: 3, dy: -1, speed: 78 },
    { type: 'platform.moving', x: 48, y: 14, dx: 4, dy: 0, speed: 80 },
    { type: 'platform.moving', x: 76, y: 13, dx: 4, dy: -1, speed: 82 },
    { type: 'checkpoint.lantern', x: 46, y: 14, id: `freeroam-cp-${safeZone}` },
    { type: 'pickup.ember', x: 16, y: 8 },
    { type: 'pickup.ember', x: 66, y: 5 },
    { type: 'enemy.walker', x: 32, y: 14 },
    {
      type: 'enemy.stalker',
      x: 59,
      y: 14,
      speed: 65 + Math.floor(rand() * 14),
      aggroRange: 160,
    },
    { type: 'enemy.wisp', x: 37, y: 10, speed: 60, range: 100 },
    { type: 'enemy.wisp', x: 86, y: 9, speed: 64, range: 110 },
    { type: 'goal', x: width - 4, y: 14 },
  );

  return {
    id: `freeroam-${safeZone}`,
    world: 98,
    name: `Free Roam Zone ${safeZone} · ${REGION_TITLES[themeIndex]}`,
    theme,
    playerStart: { x: 2, y: 14 },
    legend: {
      '#': 'solid',
      '=': 'oneway',
      '^': 'spike',
      S: 'spring',
    },
    hint: `Free Roam (Non-Story) — Explore freely! Reach the Lantern Post or press R for a new zone.`,
    map: grid.map((row) => row.join('')),
    objects,
  };
}
