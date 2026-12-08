import { TEX } from '@/core/textures';
import { FinnPlayer } from '@/entities/FinnPlayer';
import type { Player } from '@/entities/Player';
import type { GameScene } from '@/scenes/GameScene';

export interface PlayerSpec {
  texture: string;
  body: { width: number; height: number; offsetX: number; offsetY: number };
  anims: {
    idle: number[];
    run: number[];
    jump: number[];
    fall: number[];
    hurt: number[];
  };
  runFrameRate: number;
}

export const PLAYER_SPEC: PlayerSpec = {
  texture: TEX.finn,
  body: { width: 16, height: 24, offsetX: 8, offsetY: 5 },
  anims: {
    idle: [0],
    run: [1, 2, 3, 4],
    jump: [5],
    fall: [6],
    hurt: [7],
  },
  runFrameRate: 12,
};

/** Build Finn (double jump, dash, melee, lantern pulse) via the supported factory seam. */
export function createPlayer(scene: GameScene, x: number, y: number): Player {
  return new FinnPlayer(scene, x, y, PLAYER_SPEC);
}
