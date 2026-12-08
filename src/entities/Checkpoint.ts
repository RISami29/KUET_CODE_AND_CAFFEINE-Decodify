import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { gameState } from '@/systems/GameState';
import type { GameScene } from '@/scenes/GameScene';

/**
 * Lantern Shrine checkpoint (`checkpoint.lantern`).
 *
 * Lights up on approach or interact, creates a warm local halo, and saves
 * Finn's safe respawn point within the current level.
 */
export class Checkpoint extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly checkpointId?: string;
  private activated = false;
  private glow?: Phaser.GameObjects.Arc;

  constructor(scene: GameScene, x: number, y: number, id?: string) {
    super(scene, x, y, TEX.checkpoint, 0);
    this.checkpointId = id;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.items);
    this.body.setSize(28, 32);
    this.body.setOffset(2, 0);

    scene.groups.checkpoints.add(this);

    // Restore lit visual if already active in GameState after a death respawn
    const active = gameState.checkpointFor(scene.levelDef.id);
    if (active && Math.hypot(active.x - x, active.y - y) < 12) {
      this.setLitVisual();
    }

    this.once('destroy', () => {
      this.glow?.destroy();
    });
  }

  activate(levelId: string): boolean {
    if (this.activated) return false;
    this.activated = true;
    this.setLitVisual();
    sfx.play('checkpoint');
    gameState.setCheckpoint(levelId, this.x, this.y - 6, this.checkpointId);
    return true;
  }

  private setLitVisual(): void {
    this.activated = true;
    this.setFrame(1);
    if (!this.glow) {
      this.glow = this.scene.add
        .circle(this.x, this.y - 2, 42, 0xffd166, 0.14)
        .setDepth(DEPTH.items - 1);
      this.scene.tweens.add({
        targets: this.glow,
        alpha: 0.24,
        scale: 1.08,
        duration: 1100,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }
}
