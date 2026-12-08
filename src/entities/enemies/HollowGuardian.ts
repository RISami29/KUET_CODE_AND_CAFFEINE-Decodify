import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

/**
 * The Hollow King — Ancient Forest Guardian (`boss.hollow_king`).
 *
 * Canon-faithful final encounter (`STORY_BIBLE.txt` §8-9):
 *  - Not an evil monster to kill (`resistsDash = true`, `hp = 999`).
 *  - Telegraphs root-shock tremors as it wakes in pain and confusion.
 *  - Finn resolves the encounter by surviving its waves and pulsing the old
 *    lantern (`E`) nearby **3 times** to communicate and restore balance.
 */
export class HollowGuardian extends Enemy {
  readonly requiredResonances = 3;
  calmedCount = 0;
  resolved = false;

  private waveTimer = 2600;
  private telegraphing = false;
  private anchorX: number;
  private pulseRing?: Phaser.GameObjects.Arc;
  private shockwaves: Array<{
    x: number;
    y: number;
    radius: number;
    maxRadius: number;
    active: boolean;
    gfx: Phaser.GameObjects.Arc;
  }> = [];

  constructor(scene: GameScene, x: number, y: number) {
    super(scene, x, y, TEX.hollowKing, 0);
    this.anchorX = x;
    this.hp = 999;
    this.points = 500;
    this.resistsDash = true;

    scene.groups.enemies.add(this);
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.body.setSize(42, 54);
    this.body.setOffset(11, 8);
    this.setDepth(DEPTH.enemies + 2);
    this.play('hollow-king-idle');

    bus.emit('guardian:progress', {
      calmed: this.calmedCount,
      required: this.requiredResonances,
      resolved: false,
    });

    this.once('destroy', () => {
      this.pulseRing?.destroy();
      for (const sw of this.shockwaves) sw.gfx.destroy();
      this.shockwaves = [];
    });
  }

  override takeDamage(_amount: number, _fromX: number): boolean {
    if (this.resolved) return false;
    bus.emit('toast', {
      text: 'The Hollow King is in pain — press [E] nearby to resonate with your lantern!',
    });
    return false;
  }

  /** Called when Finn triggers Lantern Pulse (`E`) within range of the guardian. */
  receiveLanternResonance(playerX: number, playerY: number): boolean {
    if (this.resolved) return false;
    const dist = Phaser.Math.Distance.Between(playerX, playerY, this.x, this.y);
    if (dist > 220) return false;

    this.calmedCount += 1;
    sfx.play('resonate');
    this.setTint(0xffd166);
    this.scene.time.delayedCall(260, () => {
      if (this.active) this.clearTint();
    });

    const ring = this.scene.add
      .circle(this.x, this.y, 24, 0xffd166, 0.22)
      .setStrokeStyle(3, 0xfff3b0, 0.9)
      .setDepth(DEPTH.effects);
    this.scene.tweens.add({
      targets: ring,
      radius: 140,
      alpha: 0,
      duration: 500,
      onComplete: () => ring.destroy(),
    });

    if (this.calmedCount >= this.requiredResonances) {
      this.resolved = true;
      this.alive = false;
      this.body.checkCollision.none = true;
      for (const sw of this.shockwaves) {
        sw.active = false;
        sw.gfx.destroy();
      }
      this.shockwaves = [];
      this.setTint(0xfff3b0);

      bus.emit('guardian:progress', {
        calmed: this.calmedCount,
        required: this.requiredResonances,
        resolved: true,
      });
      bus.emit('dialogue:show', {
        speaker: 'Elowen',
        text: 'You reached it, Finn! The lantern is no longer a barrier—the forest and Lumeria share the same light.',
      });
      return true;
    }

    bus.emit('guardian:progress', {
      calmed: this.calmedCount,
      required: this.requiredResonances,
      resolved: false,
    });
    bus.emit('dialogue:show', {
      speaker: 'The Hollow King',
      text:
        this.calmedCount === 1
          ? 'The ancient roots shudder—then pause, recognizing the gentle warmth of Elowen’s old lantern.'
          : 'A deep, calm hum answers Finn’s light. One more resonance will free the guardian from its fear!',
    });
    return true;
  }

  protected tick(time: number, delta: number): void {
    if (this.resolved) return;

    const gameScene = this.scene as GameScene;
    const player = gameScene.player;
    if (!player || player.dead) return;

    // Gentle sway
    this.x = this.anchorX + Math.sin(time / 900) * 28;

    // Update active root shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.radius += (delta / 1000) * 145;
      sw.gfx.setRadius(sw.radius);
      sw.gfx.setAlpha(Math.max(0, 1 - sw.radius / sw.maxRadius));

      const dist = Phaser.Math.Distance.Between(player.x, player.y, sw.x, sw.y);
      const onBand = Math.abs(dist - sw.radius) < 14 && player.y > sw.y - 36;
      if (sw.active && onBand && !player.isInvulnerable(time)) {
        if (player.hurt(sw.x, time)) {
          sfx.play('hurt');
          gameScene.handleExternalDamage();
        }
      }

      if (sw.radius >= sw.maxRadius) {
        sw.gfx.destroy();
        this.shockwaves.splice(i, 1);
      }
    }

    if (Phaser.Math.Distance.Between(player.x, player.y, this.x, this.y) > 360) return;

    this.waveTimer -= delta;
    if (!this.telegraphing && this.waveTimer <= 650) {
      this.telegraphing = true;
      this.setTint(0x7ef2d0);
      sfx.play('guardian');
      this.pulseRing?.destroy();
      this.pulseRing = this.scene.add
        .circle(this.x, this.y + 18, 18, 0x7ef2d0, 0.18)
        .setStrokeStyle(2, 0x7ef2d0, 0.9)
        .setDepth(DEPTH.effects);
    }

    if (this.waveTimer <= 0) {
      this.telegraphing = false;
      this.clearTint();
      this.pulseRing?.destroy();
      this.pulseRing = undefined;
      this.waveTimer = this.calmedCount >= 2 ? 2200 : 2700;

      const gfx = this.scene.add
        .circle(this.x, this.y + 22, 20, 0x7ef2d0, 0.12)
        .setStrokeStyle(4, 0x7ef2d0, 0.9)
        .setDepth(DEPTH.effects);
      this.shockwaves.push({
        x: this.x,
        y: this.y + 22,
        radius: 20,
        maxRadius: 230,
        active: true,
        gfx,
      });
      this.scene.cameras.main.shake(90, 0.004);
    }
  }
}
