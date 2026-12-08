import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

export interface ForestWispOptions {
  speed?: number;
  range?: number;
}

/**
 * Floating aerial forest enemy (`enemy.wisp`).
 *
 * Drifts smoothly through the air in a sine wave, reversing on walls or after
 * traveling `range` pixels. Defeated by stomp, dash, or melee lantern swipe.
 */
export class ForestWisp extends Enemy {
  private dir = -1;
  private anchorX: number;
  private range: number;
  private phase = 0;

  constructor(scene: GameScene, x: number, y: number, options: ForestWispOptions = {}) {
    super(scene, x, y, TEX.wisp, 0);
    this.anchorX = x;
    this.speed = options.speed ?? 58;
    this.range = options.range ?? 110;
    this.points = 140;

    scene.groups.enemies.add(this);
    this.body.setAllowGravity(false);
    this.body.setSize(20, 20);
    this.body.setOffset(6, 6);
    this.play('wisp-float');
  }

  protected tick(_time: number, delta: number): void {
    this.phase += delta / 360;
    if (this.body.blocked.left || this.x <= this.anchorX - this.range) this.dir = 1;
    if (this.body.blocked.right || this.x >= this.anchorX + this.range) this.dir = -1;

    this.setVelocityX(this.dir * this.speed);
    this.setVelocityY(Math.cos(this.phase) * 34);
    this.setFlipX(this.dir > 0);
  }
}
