/**
 * Shared, framework-free types.
 */

export type TileKind = 'solid' | 'oneway' | 'spike' | 'spring';

export interface TilePoint {
  x: number;
  y: number;
}

export interface SpawnSpec {
  type: string;
  x: number;
  y: number;
  [key: string]: unknown;
}

export interface LevelDef {
  id: string;
  world: number;
  name: string;
  theme?: ThemeName;
  tileSize?: number;
  playerStart: TilePoint;
  legend: Record<string, TileKind>;
  map: string[];
  objects?: SpawnSpec[];
  hint?: string;
}

export type ThemeName =
  | 'meadow'
  | 'cave'
  | 'dusk'
  | 'lanternfall'
  | 'whispering_woods'
  | 'old_railway'
  | 'mossbell'
  | 'rootdeep'
  | 'heart_of_forest';

export type GameMode = 'campaign' | 'endless' | 'freeroam';

export type MovementState =
  | 'idle'
  | 'run'
  | 'jump'
  | 'double-jump'
  | 'fall'
  | 'dash'
  | 'attack'
  | 'hurt';

export interface Theme {
  sky: number;
  hillFar: number;
  hillNear: number;
  cloud: number;
  accent: number;
}

export interface GameEvents {
  'coins:changed': { coins: number };
  'lives:changed': { lives: number; maxLives?: number };
  'score:changed': { score: number };
  'level:started': {
    levelId: string;
    name: string;
    hint?: string;
    lives: number;
    coins: number;
    score: number;
    mode?: GameMode;
    wave?: number;
  };
  'level:complete': { levelId: string; coins: number; score: number; lives: number };
  'game:over': { levelId: string; coins: number; score: number };
  toast: { text: string };
  'tuning:changed': { key: string; value: number };
  'dash:changed': { energy: number; maxEnergy: number; ready: boolean };
  'checkpoint:activated': { levelId: string; id?: string; x: number; y: number };
  'lantern:pulse': { x: number; y: number; radius: number };
  'outage:changed': { active: boolean };
  'audio:muted': { muted: boolean };
  'dialogue:show': { speaker: string; text: string };
  'dialogue:hide': Record<string, never>;
  'guardian:progress': { calmed: number; required: number; resolved: boolean };
  'endless:tick': { wave: number; elapsedSec: number };
}

export interface RunResult {
  outcome: 'complete' | 'gameover' | 'campaign_complete';
  mode?: GameMode;
  levelId: string;
  coins: number;
  score: number;
  lives: number;
  wave?: number;
  elapsedSec?: number;
}
