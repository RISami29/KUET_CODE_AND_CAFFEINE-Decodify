import { TEX } from '@/core/textures';
import { Enemy } from '@/entities/Enemy';
import type { GameScene } from '@/scenes/GameScene';

type StalkerBehavior = 'patrol' | 'telegraph' | 'lunge' | 'recover';

export interface BrambleStalkerOptions {
  speed?: number;
  aggroRange?: number;
}

/**
 * Original Hollow Lantern enemy: Bramble Stalker.
 *
 * A startled forest creature that patrols ledges, spots Finn within range,
 * gives a clear anticipation telegraph (brief crouch + cyan flash), performs a
 * short directional lunge, and pauses to recover. Defeated by stomp, dash, or
 * melee lantern swipe.
 */
export class BrambleStalker extends Enemy {
  private dir = -1;
  private aiState: StalkerBehavior = 'patrol';
  private stateTimer = 0;
  private aggroRange: number;
  private lungeSpeed: number;

  constructor(scene: GameScene, x: number, y: number, options: BrambleStalkerOptions = {}) {
    super(scene, x, y, TEX.stalker, 0);
    this.body.setSize(22, 24);
    this.body.setOffset(5, 7);
    this.speed = options.speed ?? 68;
    this.aggroRange = options.aggroRange ?? 160;
    this.lungeSpeed = this.speed * 2.5;
    this.points = 150;
    this.play('stalker-prowl');
    scene.groups.enemies.add(this);
  }

  protected tick(_time: number, delta: number): void {
    const gameScene = this.scene as GameScene;
    const level = gameScene.level;
    const player = gameScene.player;

    if (this.aiState === 'telegraph') {
      this.setVelocityX(0);
      this.stateTimer -= delta;
      if (this.stateTimer <= 0) {
        this.clearTint();
        this.setScale(1, 1);
        this.aiState = 'lunge';
        this.stateTimer = 280;
        this.setVelocityX(this.dir * this.lungeSpeed);
      }
      return;
    }

    if (this.aiState === 'lunge') {
      this.stateTimer -= delta;
      if (this.body.blocked.left || this.body.blocked.right || this.stateTimer <= 0) {
        this.aiState = 'recover';
        this.stateTimer = 580;
        this.setVelocityX(0);
        return;
      }
      if (level) {
        const aheadX = this.x + this.dir * (this.body.halfWidth + 6);
        const footY = this.body.bottom + 4;
        if (!level.isSolidAt(aheadX, footY)) {
          this.aiState = 'recover';
          this.stateTimer = 580;
          this.setVelocityX(0);
        }
      }
      return;
    }

    if (this.aiState === 'recover') {
      this.setVelocityX(0);
      this.stateTimer -= delta;
      if (this.stateTimer <= 0) {
        this.aiState = 'patrol';
      }
      return;
    }

    // Patrol state
    if (this.body.blocked.left) this.dir = 1;
    if (this.body.blocked.right) this.dir = -1;

    if (level) {
      const aheadX = this.x + this.dir * (this.body.halfWidth + 4);
      const footY = this.body.bottom + 4;
      if (!level.isSolidAt(aheadX, footY)) this.dir *= -1;
    }

    // Check aggro toward Finn on same horizontal band
    if (player && !player.dead) {
      const dx = player.x - this.x;
      const dy = Math.abs(player.y - this.y);
      if (Math.abs(dx) <= this.aggroRange && dy <= 48) {
        this.dir = dx >= 0 ? 1 : -1;
        this.setFlipX(this.dir > 0);
        this.aiState = 'telegraph';
        this.stateTimer = 320;
        this.setVelocityX(0);
        this.setTint(0x7ef2d0);
        this.setScale(1.12, 0.86);
        return;
      }
    }

    this.setVelocityX(this.dir * this.speed);
    this.setFlipX(this.dir > 0);
  }
}
