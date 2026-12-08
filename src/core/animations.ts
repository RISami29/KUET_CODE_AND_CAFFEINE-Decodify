import Phaser from 'phaser';
import { TEX } from '@/core/textures';
import type { PlayerSpec } from '@/content/player';

export function registerAnimations(scene: Phaser.Scene, spec: PlayerSpec): void {
  const frames = (indices: number[]) => indices.map((frame) => ({ key: spec.texture, frame }));

  create(scene, 'player-idle', frames(spec.anims.idle), 3, -1);
  create(scene, 'player-run', frames(spec.anims.run), spec.runFrameRate, -1);
  create(scene, 'player-jump', frames(spec.anims.jump), 1, 0);
  create(scene, 'player-fall', frames(spec.anims.fall), 1, 0);
  create(scene, 'player-hurt', frames(spec.anims.hurt), 1, 0);

  create(
    scene,
    'walker-walk',
    [
      { key: TEX.walker, frame: 0 },
      { key: TEX.walker, frame: 1 },
    ],
    6,
    -1,
  );

  create(
    scene,
    'stalker-prowl',
    [
      { key: TEX.stalker, frame: 0 },
      { key: TEX.stalker, frame: 1 },
    ],
    5,
    -1,
  );

  create(
    scene,
    'wisp-float',
    [
      { key: TEX.wisp, frame: 0 },
      { key: TEX.wisp, frame: 1 },
    ],
    5,
    -1,
  );

  create(
    scene,
    'hollow-king-idle',
    [
      { key: TEX.hollowKing, frame: 0 },
      { key: TEX.hollowKing, frame: 1 },
    ],
    2,
    -1,
  );
}

function create(
  scene: Phaser.Scene,
  key: string,
  frames: Phaser.Types.Animations.AnimationFrame[],
  frameRate: number,
  repeat: number,
): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({ key, frames, frameRate, repeat });
}
