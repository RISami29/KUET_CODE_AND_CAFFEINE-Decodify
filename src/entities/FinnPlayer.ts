import Phaser from 'phaser';
import { DEPTH } from '@/config/game';
import { TUNING } from '@/config/physics';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { Player, PLAYER_ANIM } from '@/entities/Player';
import { input } from '@/systems/InputManager';
import {
  AirJumpBudget,
  canAffordDash,
  regenDashEnergy,
  spendDashEnergy,
  type DashEnergyState,
} from '@/utils/movement';
import type { PlayerSpec } from '@/content/player';
import type { Enemy } from '@/entities/Enemy';
import type { MovementState } from '@/types';

/**
 * Finn — Apprentice Lantern Keeper (B01 + B02 + B03).
 *
 * Extends the starter Player via `createPlayer()` without breaking physics or
 * animation decoupling:
 *  - Double jump via `tryAirJump()` with strict 1-air-jump budget
 *  - Double-tap Left/Right (or Shift) dash with fixed direction, solid wall
 *    stop, and regenerating dash energy meter
 *  - Melee lantern-spark swipe (J / X) with hit-once-per-swing guard
 *  - Lantern illumination pulse (E)
 *  - Read-only `movementState` for presentation/VFX
 */
export class FinnPlayer extends Player {
  private airJumpBudget = new AirJumpBudget(TUNING.airJumps);
  private dashEnergyState: DashEnergyState = {
    energy: TUNING.dashEnergyMax,
    maxEnergy: TUNING.dashEnergyMax,
  };
  private dashTimerMs = 0;
  private dashDir: -1 | 1 = 1;
  private lastEmittedEnergy = -1;

  private attackActiveMs = 0;
  private attackCooldownMs = 0;
  private attackHitSet = new Set<Enemy>();
  private slashArc?: Phaser.GameObjects.Arc;

  private lanternCooldownMs = 0;
  private lastWasAirJump = false;
  private currentState: MovementState = 'idle';

  constructor(scene: Phaser.Scene, x: number, y: number, spec: PlayerSpec) {
    super(scene, x, y, spec);
    this.emitDashEnergy(true);
  }

  get movementState(): MovementState {
    return this.currentState;
  }

  get isDashing(): boolean {
    return this.dashTimerMs > 0;
  }

  get isAttacking(): boolean {
    return this.attackActiveMs > 0;
  }

  get dashEnergy(): number {
    return this.dashEnergyState.energy;
  }

  get airJumpsRemaining(): number {
    return this.airJumpBudget.count;
  }

  /** Reset transient movement/dash/attack state cleanly on respawn. */
  resetCombatState(): void {
    this.airJumpBudget.setMax(TUNING.airJumps);
    this.airJumpBudget.reset();
    this.dashTimerMs = 0;
    this.attackActiveMs = 0;
    this.attackCooldownMs = 0;
    this.lanternCooldownMs = 0;
    this.attackHitSet.clear();
    this.dashEnergyState = {
      energy: TUNING.dashEnergyMax,
      maxEnergy: TUNING.dashEnergyMax,
    };
    this.body.setAllowGravity(true);
    this.clearTint();
    this.emitDashEnergy(true);
  }

  override update(time: number, delta: number): void {
    if (this.dead) return;

    const dt = Math.min(delta, 40) / 1000;
    this.airJumpBudget.setMax(TUNING.airJumps);

    // Sync max energy with live tuning panel
    if (this.dashEnergyState.maxEnergy !== TUNING.dashEnergyMax) {
      this.dashEnergyState = {
        energy: Math.min(this.dashEnergyState.energy, TUNING.dashEnergyMax),
        maxEnergy: TUNING.dashEnergyMax,
      };
    }

    const onGround = this.body.blocked.down;
    if (onGround) {
      this.airJumpBudget.reset();
      this.lastWasAirJump = false;
    }

    // Cooldowns
    if (this.attackCooldownMs > 0) this.attackCooldownMs = Math.max(0, this.attackCooldownMs - delta);
    if (this.attackActiveMs > 0) {
      this.attackActiveMs = Math.max(0, this.attackActiveMs - delta);
      if (this.slashArc) {
        this.slashArc.setPosition(this.x + this.direction * 22, this.y);
      }
      if (this.attackActiveMs === 0) {
        this.slashArc?.destroy();
        this.slashArc = undefined;
        this.attackHitSet.clear();
      }
    }
    if (this.lanternCooldownMs > 0) {
      this.lanternCooldownMs = Math.max(0, this.lanternCooldownMs - delta);
    }

    // Regenerate dash energy when not actively dashing
    if (this.dashTimerMs <= 0) {
      this.dashEnergyState = regenDashEnergy(this.dashEnergyState, TUNING.dashRegenPerSec, dt);
      this.emitDashEnergy(false);
    }

    // Check dash trigger
    const dashIntent = input.consumeDash();
    if (
      dashIntent.triggered &&
      this.dashTimerMs <= 0 &&
      canAffordDash(this.dashEnergyState, TUNING.dashEnergyCost)
    ) {
      this.startDash(dashIntent.dir !== 0 ? dashIntent.dir : (this.direction as -1 | 1));
    }

    // Check melee attack trigger (J / X)
    if (input.consumeAttack() && this.attackCooldownMs <= 0 && this.dashTimerMs <= 0) {
      this.startMeleeAttack();
    }

    // Active dash overrides standard horizontal/gravity physics
    if (this.dashTimerMs > 0) {
      this.dashTimerMs = Math.max(0, this.dashTimerMs - delta);
      this.body.setMaxVelocity(TUNING.dashSpeed * 1.2, TUNING.maxFall);
      this.body.setVelocity(this.dashDir * TUNING.dashSpeed, 0);

      // Stop dash cleanly on solid wall contact (prevents tunneling / wall grind)
      const hitWall =
        (this.dashDir < 0 && this.body.blocked.left) ||
        (this.dashDir > 0 && this.body.blocked.right);

      if (hitWall || this.dashTimerMs <= 0) {
        this.endDash();
      } else {
        this.currentState = 'dash';
        this.play(PLAYER_ANIM.run, true);
        return;
      }
    }

    // Standard grounded / air movement & jumping (delegated to base Player)
    const prevVy = this.body.velocity.y;
    super.update(time, delta);

    // Trigger jump SFX when a grounded jump starts
    if (onGround && prevVy >= 0 && this.body.velocity.y <= -TUNING.jumpVelocity * 0.9) {
      sfx.play('jump');
    }

    this.updateMovementState(time, onGround);
  }

  protected override tryAirJump(): boolean {
    if (!this.airJumpBudget.consume()) return false;
    this.body.setVelocityY(-TUNING.jumpVelocity * TUNING.airJumpMultiplier);
    this.lastWasAirJump = true;
    sfx.play('double-jump');
    this.spawnRing(this.x, this.y + 12, 0x7ef2d0, 14);
    return true;
  }

  override bounce(strength = TUNING.stompBounce): void {
    super.bounce(strength);
    this.airJumpBudget.reset();
    this.lastWasAirJump = false;
  }

  override springBounce(): void {
    super.springBounce();
    this.airJumpBudget.reset();
    this.lastWasAirJump = false;
  }

  /** Trigger Finn's lantern illumination pulse (called on E when not talking to an NPC). */
  triggerLanternPulse(): boolean {
    if (this.dead || this.lanternCooldownMs > 0) return false;
    this.lanternCooldownMs = TUNING.lanternCooldownMs;
    sfx.play('lantern');
    this.spawnRing(this.x + this.direction * 8, this.y, 0xffd166, 92);
    bus.emit('lantern:pulse', { x: this.x, y: this.y, radius: 130 });
    return true;
  }

  /** World-space rectangle of the active melee swipe, or null if not attacking. */
  getAttackBounds(): Phaser.Geom.Rectangle | null {
    if (this.attackActiveMs <= 0) return null;
    const range = TUNING.attackRange;
    const left = this.direction > 0 ? this.x + 4 : this.x - range - 4;
    return new Phaser.Geom.Rectangle(left, this.y - 18, range, 36);
  }

  /** Guarantees each melee swing hits a given enemy at most once. */
  registerAttackHit(enemy: Enemy): boolean {
    if (this.attackHitSet.has(enemy)) return false;
    this.attackHitSet.add(enemy);
    return true;
  }

  private startDash(dir: -1 | 1): void {
    this.dashEnergyState = spendDashEnergy(this.dashEnergyState, TUNING.dashEnergyCost);
    this.dashDir = dir;
    this.dashTimerMs = TUNING.dashDurationMs;
    this.setFlipX(dir < 0);
    this.body.setAllowGravity(false);
    this.body.setVelocity(dir * TUNING.dashSpeed, 0);
    this.setTint(0xffe9a8);
    sfx.play('dash');
    this.spawnDashTrail();
    this.emitDashEnergy(true);
  }

  private endDash(): void {
    this.dashTimerMs = 0;
    this.body.setAllowGravity(true);
    this.body.setVelocityX(this.dashDir * Math.min(TUNING.maxRun, Math.abs(this.body.velocity.x)));
    this.clearTint();
  }

  private startMeleeAttack(): void {
    this.attackCooldownMs = TUNING.attackCooldownMs;
    this.attackActiveMs = 140;
    this.attackHitSet.clear();
    sfx.play('attack');

    this.slashArc?.destroy();
    const startAngle = this.direction > 0 ? -65 : 115;
    const endAngle = this.direction > 0 ? 65 : 245;
    this.slashArc = this.scene.add
      .arc(this.x + this.direction * 22, this.y, 20, startAngle, endAngle, false, 0xffd166, 0.55)
      .setStrokeStyle(3, 0xfff3b0, 0.95)
      .setDepth(DEPTH.effects);

    this.scene.tweens.add({
      targets: this.slashArc,
      alpha: 0,
      scaleX: 1.25,
      scaleY: 1.15,
      duration: 140,
    });
  }

  private updateMovementState(time: number, onGround: boolean): void {
    if (this.isInvulnerable(time) && Math.abs(this.body.velocity.y) > 80) {
      this.currentState = 'hurt';
    } else if (this.attackActiveMs > 0) {
      this.currentState = 'attack';
    } else if (!onGround) {
      if (this.body.velocity.y < 0) {
        this.currentState = this.lastWasAirJump ? 'double-jump' : 'jump';
      } else {
        this.currentState = 'fall';
      }
    } else if (Math.abs(this.body.velocity.x) > 18) {
      this.currentState = 'run';
    } else {
      this.currentState = 'idle';
    }
  }

  private emitDashEnergy(force: boolean): void {
    const rounded = Math.round(this.dashEnergyState.energy);
    if (!force && rounded === this.lastEmittedEnergy) return;
    this.lastEmittedEnergy = rounded;
    bus.emit('dash:changed', {
      energy: this.dashEnergyState.energy,
      maxEnergy: this.dashEnergyState.maxEnergy,
      ready: canAffordDash(this.dashEnergyState, TUNING.dashEnergyCost),
    });
  }

  private spawnDashTrail(): void {
    const emitter = this.scene.add.particles(this.x, this.y, TEX.particle, {
      speed: { min: 20, max: 70 },
      lifespan: 240,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 0.85, end: 0 },
      tint: 0xffd166,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(7);
    this.scene.time.delayedCall(300, () => emitter.destroy());
  }

  private spawnRing(x: number, y: number, color: number, maxRadius: number): void {
    const ring = this.scene.add
      .circle(x, y, 8, color, 0.14)
      .setStrokeStyle(2, color, 0.85)
      .setDepth(DEPTH.effects);
    this.scene.tweens.add({
      targets: ring,
      radius: maxRadius,
      alpha: 0,
      duration: 320,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
  }
}
