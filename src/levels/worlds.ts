import level11 from './world1/1-1.json';
import level12 from './world1/1-2.json';
import level21 from './world1/2-1.json';
import level22 from './world1/2-2.json';
import level31 from './world1/3-1.json';
import level32 from './world1/3-2.json';
import level41 from './world1/4-1.json';
import level42 from './world1/4-2.json';
import level51 from './world1/5-1.json';
import level52 from './world1/5-2.json';
import level61 from './world1/6-1.json';
import level62 from './world1/6-2.json';
import type { LevelDef } from '@/types';

export interface World {
  id: number;
  name: string;
  levels: LevelDef[];
}

export const WORLDS: World[] = [
  {
    id: 1,
    name: 'Region 1 · Lanternfall',
    levels: [level11 as unknown as LevelDef, level12 as unknown as LevelDef],
  },
  {
    id: 2,
    name: 'Region 2 · Whispering Woods',
    levels: [level21 as unknown as LevelDef, level22 as unknown as LevelDef],
  },
  {
    id: 3,
    name: 'Region 3 · The Old Railway',
    levels: [level31 as unknown as LevelDef, level32 as unknown as LevelDef],
  },
  {
    id: 4,
    name: 'Region 4 · Mossbell Village',
    levels: [level41 as unknown as LevelDef, level42 as unknown as LevelDef],
  },
  {
    id: 5,
    name: 'Region 5 · The Rootdeep',
    levels: [level51 as unknown as LevelDef, level52 as unknown as LevelDef],
  },
  {
    id: 6,
    name: 'Region 6 · Heart of the Forest',
    levels: [level61 as unknown as LevelDef, level62 as unknown as LevelDef],
  },
];

const runtimeLevels = new Map<string, LevelDef>();

/** Register a level built at runtime (Endless Survival or Free Roam). */
export function registerLevel(level: LevelDef): void {
  runtimeLevels.set(level.id, level);
}

export function allLevels(): LevelDef[] {
  return [...WORLDS.flatMap((world) => world.levels), ...runtimeLevels.values()];
}

export function getLevel(id: string): LevelDef | undefined {
  return allLevels().find((level) => level.id === id);
}

export function nextLevel(id: string): LevelDef | undefined {
  const levels = WORLDS.flatMap((world) => world.levels);
  const index = levels.findIndex((level) => level.id === id);
  return index >= 0 ? levels[index + 1] : undefined;
}

export function levelNumber(id: string): number {
  return allLevels().findIndex((level) => level.id === id) + 1;
}
