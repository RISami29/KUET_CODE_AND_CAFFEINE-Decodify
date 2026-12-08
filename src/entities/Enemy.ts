import Phaser from 'phaser';
import { DEPTH } from '@/config/game';

/**
 * Base class for hostile enemies the player can stomp, melee, or dash through.
 *
 * Stronger future foes/bosses can set `resistsDash = true` or increase `hp`.
 */
export abstract class Enemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  alive = true;
  points = 100;
  /** How fast the enemy patrols, px/s. */
  speed = 60;
  /** Hit points; ordinary enemies die in 1 hit. */
  hp = 1;
  /** Stronger future foes/bosses can set this to true to resist dash kills. */
  resistsDash = false;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string, frame = 0) {
    super(scene, x, y, texture, frame);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemies);
    this.body.setCollideWorldBounds(false);
  }

  override preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (this.alive) this.tick(time, delta);
  }

  protected abstract tick(time: number, delta: number): void;

  /**
   * Apply damage with knockback feedback. Returns true if the enemy died.
   */
  takeDamage(amount: number, fromX: number): boolean {
    if (!this.alive) return false;
    this.hp -= amount;
    if (this.hp <= 0) {
      this.kill();
      return true;
    }
    const away = this.x < fromX ? -1 : 1;
    this.body.setVelocity(away * 140, -140);
    this.setTint(0xffffff);
    this.scene.time.delayedCall(120, () => {
      if (this.active && this.alive) this.clearTint();
    });
    return false;
  }

  /** Defeated: flatten, fade, then remove. */
  kill(): void {
    if (!this.alive) return;
    this.alive = false;
    this.body.checkCollision.none = true;
    this.body.setVelocity(0, 0);
    this.body.setAllowGravity(false);
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.15,
      alpha: 0,
      y: this.y + 10,
      duration: 160,
      onComplete: () => this.destroy(),
    });
  }
}
