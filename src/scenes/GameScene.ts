import Phaser from 'phaser';
import { requestPipHint } from '@/ai/pipHints';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { TUNING } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { bus } from '@/core/EventBus';
import { sfx, type AmbienceMode } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { createPlayer } from '@/content/player';
import type { Checkpoint } from '@/entities/Checkpoint';
import type { Coin } from '@/entities/Coin';
import type { EmberPickup } from '@/entities/EmberPickup';
import type { Enemy } from '@/entities/Enemy';
import { HollowGuardian } from '@/entities/enemies/HollowGuardian';
import { FinnPlayer } from '@/entities/FinnPlayer';
import type { MovingPlatform } from '@/entities/MovingPlatform';
import type { Npc } from '@/entities/Npc';
import type { Player } from '@/entities/Player';
import type { Spring } from '@/entities/Spring';
import type { StoryTrigger } from '@/entities/StoryTrigger';
import { getLevel, nextLevel, registerLevel } from '@/levels/worlds';
import { buildEndlessLevel, buildFreeRoamLevel } from '@/systems/EndlessGenerator';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { LevelManager } from '@/systems/LevelManager';
import { save } from '@/systems/SaveManager';
import { TuningPanel } from '@/ui/TuningPanel';
import type { LevelDef, RunResult } from '@/types';

export interface WorldGroups {
  coins: Phaser.Physics.Arcade.Group;
  enemies: Phaser.Physics.Arcade.Group;
  npcs: Phaser.Physics.Arcade.StaticGroup;
  springs: Phaser.Physics.Arcade.StaticGroup;
  hazards: Phaser.Physics.Arcade.StaticGroup;
  platforms: Phaser.Physics.Arcade.Group;
  checkpoints: Phaser.Physics.Arcade.StaticGroup;
  pickups: Phaser.Physics.Arcade.Group;
  triggers: Phaser.Physics.Arcade.StaticGroup;
}

interface GameSceneData {
  levelId?: string;
}

/**
 * Main gameplay scene supporting both the 6-chapter Campaign (including the
 * Hollow King resonance finale) and Endless Run survival mode.
 */
export class GameScene extends Phaser.Scene {
  groups!: WorldGroups;
  level!: LevelManager;
  player!: Player;
  levelDef!: LevelDef;

  private finished = false;
  private dying = false;
  private tuning?: TuningPanel;
  private platformPrev = new Map<MovingPlatform, { x: number; y: number }>();

  private outageOverlay?: Phaser.GameObjects.Rectangle;
  private lanternGlow?: Phaser.GameObjects.Arc;
  private activeNpc?: Npc;
  private guardian?: HollowGuardian;
  private lastEndlessSec = -1;

  constructor() {
    super(SCENES.GAME);
  }

  create(data: GameSceneData): void {
    const levelId = data.levelId ?? gameState.currentLevelId;
    const def = getLevel(levelId);
    if (!def) {
      this.scene.start(SCENES.LEVEL_SELECT);
      return;
    }

    this.levelDef = def;
    this.finished = false;
    this.dying = false;
    this.activeNpc = undefined;
    this.guardian = undefined;
    this.lastEndlessSec = -1;
    this.platformPrev.clear();
    gameState.startLevel(def.id);
    input.clearTransient();

    this.physics.world.gravity.y = TUNING.gravity;

    const theme = resolveTheme(def.theme);
    createBackground(this, theme, (def.map[0]?.length ?? 0) * GAME.TILE_SIZE);

    this.groups = {
      coins: this.physics.add.group({ allowGravity: false }),
      enemies: this.physics.add.group(),
      npcs: this.physics.add.staticGroup(),
      springs: this.physics.add.staticGroup(),
      hazards: this.physics.add.staticGroup(),
      platforms: this.physics.add.group({ allowGravity: false }),
      checkpoints: this.physics.add.staticGroup(),
      pickups: this.physics.add.group({ allowGravity: false }),
      triggers: this.physics.add.staticGroup(),
    };

    this.level = new LevelManager(this, def);
    this.level.build();
    this.pruneCollectedItems();

    // Locate Hollow King guardian if present in this level
    for (const child of this.groups.enemies.getChildren()) {
      if (child instanceof HollowGuardian) {
        this.guardian = child;
        break;
      }
    }

    const checkpoint = gameState.checkpointFor(def.id);
    const spawn = checkpoint
      ? { x: checkpoint.x, y: checkpoint.y }
      : this.level.tileToWorld(def.playerStart.x, def.playerStart.y);

    this.player = createPlayer(this, spawn.x, spawn.y);
    if (this.player instanceof FinnPlayer) {
      this.player.resetCombatState();
    }

    this.setupLighting();
    this.setupCamera();
    this.setupCollisions();

    const ambientMode: AmbienceMode = gameState.outageActive
      ? 'outage'
      : (def.theme as AmbienceMode) || 'lanternfall';
    sfx.setAmbience(ambientMode);

    this.scene.launch(SCENES.HUD, { levelId: def.id });
    this.scene.bringToTop(SCENES.HUD);

    bus.emit('level:started', {
      levelId: def.id,
      name: def.name,
      hint: def.hint,
      lives: gameState.lives,
      coins: gameState.coins,
      score: gameState.score,
      mode: gameState.mode,
      wave: gameState.endlessWave,
    });

    if (gameState.mode === 'campaign' && gameState.deathCountInLevel >= 2) {
      this.time.delayedCall(600, () => {
        requestPipHint(def.id, def.name, gameState.deathCountInLevel, () => this.sys.isActive());
      });
    }

    this.bindKeys();

    this.events.once('shutdown', () => {
      this.scene.stop(SCENES.HUD);
      this.tuning?.destroy();
      this.tuning = undefined;
      bus.emit('dialogue:hide', {});
    });
  }

  override update(time: number, delta: number): void {
    if (!this.level || !this.player) return;

    this.physics.world.gravity.y = TUNING.gravity;

    if (this.finished || this.dying) return;

    this.player.update(time, delta);
    this.carryRiders();
    this.updateLanternAura();
    this.checkMeleeHits();
    this.updateNpcPromptsAndInteract(time);

    if (gameState.mode === 'endless') {
      const sec = gameState.endlessElapsedSec;
      if (sec !== this.lastEndlessSec) {
        this.lastEndlessSec = sec;
        bus.emit('endless:tick', { wave: gameState.endlessWave, elapsedSec: sec });
      }
    }

    if (this.player.y > this.level.heightPx + 120) this.killPlayer();
  }

  /** Called by environmental/guardian wave attacks when Finn takes a hit. */
  handleExternalDamage(): void {
    this.burst(this.player.x, this.player.y, 0xff6b6b, 6);
    if (!gameState.loseLife()) this.gameOver();
  }

  /* ------------------------------------------------------------- setup */

  private pruneCollectedItems(): void {
    for (const child of [...this.groups.coins.getChildren()]) {
      const coin = child as Coin;
      if (gameState.hasCollected(coin.collectKey)) coin.destroy();
    }
    for (const child of [...this.groups.pickups.getChildren()]) {
      const ember = child as EmberPickup;
      if (gameState.hasCollected(ember.collectKey)) ember.destroy();
    }
  }

  private setupLighting(): void {
    this.outageOverlay = this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x071022, gameState.outageActive ? 0.34 : 0)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.effects + 5);

    this.lanternGlow = this.add
      .circle(this.player.x, this.player.y, 72, 0xffd166, gameState.outageActive ? 0.22 : 0.12)
      .setDepth(DEPTH.player - 1);
  }

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.level.widthPx, Math.max(this.level.heightPx, GAME.HEIGHT));
    cam.startFollow(this.player, true, 0.14, 0.14);
    cam.setDeadzone(150, 90);
    cam.fadeIn(220, 0, 0, 0);
  }

  private setupCollisions(): void {
    this.physics.add.collider(this.player, this.level.solids);
    this.physics.add.collider(this.player, this.level.oneways);
    this.physics.add.collider(this.player, this.groups.platforms);

    this.physics.add.collider(this.groups.enemies, this.level.solids);
    this.physics.add.collider(this.groups.enemies, this.level.oneways);
    this.physics.add.collider(this.groups.enemies, this.groups.platforms);
    this.physics.add.collider(this.groups.enemies, this.groups.enemies);

    this.physics.add.overlap(this.player, this.groups.coins, (_p, object) => {
      this.handleCoin(object as Coin);
    });

    this.physics.add.overlap(this.player, this.groups.pickups, (_p, object) => {
      this.handleEmber(object as EmberPickup);
    });

    this.physics.add.overlap(this.player, this.groups.enemies, (_p, object) => {
      this.handleEnemy(object as Enemy);
    });

    this.physics.add.overlap(this.player, this.groups.hazards, () => {
      this.killPlayer();
    });

    this.physics.add.overlap(this.player, this.groups.springs, (_p, object) => {
      this.handleSpring(object as Spring);
    });

    this.physics.add.overlap(this.player, this.groups.checkpoints, (_p, object) => {
      this.handleCheckpoint(object as Checkpoint);
    });

    this.physics.add.overlap(this.player, this.groups.triggers, (_p, object) => {
      this.handleStoryTrigger(object as StoryTrigger);
    });

    this.physics.add.overlap(this.player, this.groups.npcs, (_p, object) => {
      (object as Npc).onApproach(this.time.now);
    });

    if (this.level.goal) {
      this.physics.add.overlap(this.player, this.level.goal, () => {
        this.completeLevel();
      });
    }
  }

  private bindKeys(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.pauseGame());
    this.input.keyboard?.on('keydown-P', () => this.pauseGame());
    this.input.keyboard?.on('keydown-M', () => {
      const muted = sfx.toggleMute();
      bus.emit('toast', { text: muted ? 'Audio muted (M to unmute)' : 'Audio unmuted' });
    });
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.finished) {
        if (gameState.mode === 'endless') {
          const wave1 = buildEndlessLevel(1);
          registerLevel(wave1);
          gameState.startEndless();
          this.scene.restart({ levelId: wave1.id });
        } else if (gameState.mode === 'freeroam') {
          const nextZone = gameState.advanceFreeRoamZone();
          const zoneDef = buildFreeRoamLevel(nextZone);
          registerLevel(zoneDef);
          this.scene.restart({ levelId: zoneDef.id });
        } else {
          gameState.resetLevelState(this.levelDef.id);
          this.scene.restart({ levelId: this.levelDef.id });
        }
      }
    });
    this.input.keyboard?.on('keydown-BACKTICK', () => {
      if (!this.tuning) this.tuning = new TuningPanel(this);
      this.tuning.toggle();
    });
  }

  /* ------------------------------------------------------- interaction */

  private updateLanternAura(): void {
    if (!this.lanternGlow) return;
    const offset = this.player.direction * 6;
    this.lanternGlow.setPosition(this.player.x + offset, this.player.y);
  }

  private checkMeleeHits(): void {
    if (!(this.player instanceof FinnPlayer)) return;
    const bounds = this.player.getAttackBounds();
    if (!bounds) return;

    for (const child of this.groups.enemies.getChildren()) {
      const enemy = child as Enemy;
      if (!enemy.alive || !enemy.body) continue;
      const enemyRect = new Phaser.Geom.Rectangle(
        enemy.body.x,
        enemy.body.y,
        enemy.body.width,
        enemy.body.height,
      );
      if (!Phaser.Geom.Intersects.RectangleToRectangle(bounds, enemyRect)) continue;
      if (!this.player.registerAttackHit(enemy)) continue;

      const killed = enemy.takeDamage(1, this.player.x);
      sfx.play('stomp');
      this.burst(enemy.x, enemy.y, 0xffd166, 8);
      if (killed) {
        gameState.addScore(enemy.points);
        this.cameras.main.shake(60, 0.003);
      }
    }
  }

  private updateNpcPromptsAndInteract(time: number): void {
    let nearest: Npc | undefined;
    let bestDist = 52;

    for (const child of this.groups.npcs.getChildren()) {
      const npc = child as Npc;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, npc.x, npc.y);
      const inRange = dist <= bestDist;
      npc.setPromptVisible(inRange);
      if (inRange) {
        bestDist = dist;
        nearest = npc;
      }
    }

    this.activeNpc = nearest;

    if (input.consumeInteract()) {
      if (this.activeNpc) {
        this.activeNpc.talk(time);
      } else if (this.player instanceof FinnPlayer) {
        if (this.player.triggerLanternPulse()) {
          if (this.lanternGlow) {
            this.tweens.add({
              targets: this.lanternGlow,
              scale: 1.75,
              alpha: 0.36,
              duration: 240,
              yoyo: true,
              ease: 'Sine.easeOut',
            });
          }
          // Check Hollow King guardian resonance!
          if (this.guardian && !this.guardian.resolved) {
            const resonated = this.guardian.receiveLanternResonance(this.player.x, this.player.y);
            if (resonated && this.guardian.resolved) {
              gameState.addScore(500);
              this.cameras.main.flash(280, 255, 245, 200);
            }
          }
        }
      }
    }
  }

  private handleCoin(coin: Coin): void {
    if (!coin.collect()) return;
    if (!gameState.markCollected(coin.collectKey)) return;
    gameState.addCoin();
    sfx.play('coin');
    this.burst(coin.x, coin.y, 0xffd166, 6);
  }

  private handleEmber(ember: EmberPickup): void {
    if (!ember.collect()) return;
    if (!gameState.markCollected(ember.collectKey)) return;
    const healed = gameState.heal(ember.healAmount);
    sfx.play('checkpoint');
    this.burst(ember.x, ember.y, 0xff8a65, 10);
    bus.emit('toast', {
      text: healed ? 'Hearth Ember restored +1 vitality!' : 'Vitality full (+25 bonus score)',
    });
    if (!healed) gameState.addScore(25);
  }

  private handleCheckpoint(checkpoint: Checkpoint): void {
    if (!checkpoint.activate(this.levelDef.id)) return;
    this.burst(checkpoint.x, checkpoint.y - 8, 0xffd166, 12);
    bus.emit('toast', { text: 'Lantern Shrine lit — respawn saved' });
  }

  private handleStoryTrigger(trigger: StoryTrigger): void {
    if (trigger.fired) return;
    trigger.fired = true;

    if (trigger.kind === 'outage') {
      if (gameState.outageActive) return;
      gameState.setOutage(true);
      sfx.play('outage');
      sfx.setAmbience('outage');
      this.cameras.main.shake(220, 0.006);

      if (this.outageOverlay) {
        this.tweens.add({
          targets: this.outageOverlay,
          alpha: 0.36,
          duration: 650,
          ease: 'Sine.easeInOut',
        });
      }
      if (this.lanternGlow) {
        this.tweens.add({
          targets: this.lanternGlow,
          alpha: 0.24,
          scale: 1.2,
          duration: 650,
        });
      }
      bus.emit('dialogue:show', {
        speaker: 'Lanternfall',
        text:
          trigger.text ??
          'The central lantern flickers and goes dark! A low rumble rolls from the woods...',
      });
      return;
    }

    if (trigger.kind === 'reveal') {
      sfx.play('checkpoint');
      bus.emit('dialogue:show', {
        speaker: 'Discovery',
        text:
          trigger.text ??
          'Ahead through the mist, rusted iron tracks vanish beneath an ancient tree—The Old Railway.',
      });
    }
  }

  private handleEnemy(enemy: Enemy): void {
    if (!enemy.alive) return;

    const player = this.player;

    if (player instanceof FinnPlayer && player.isDashing && !enemy.resistsDash) {
      enemy.kill();
      gameState.addScore(enemy.points);
      sfx.play('stomp');
      this.burst(enemy.x, enemy.y, 0xffd166, 10);
      this.cameras.main.shake(70, 0.004);
      return;
    }

    // Hollow King is never killed by stomp — gently bounce off and remind player of [E]
    if (enemy instanceof HollowGuardian) {
      if (!player.hurt(enemy.x, this.time.now)) return;
      sfx.play('hurt');
      this.burst(player.x, player.y, 0x7ef2d0, 6);
      bus.emit('toast', { text: 'Press [E] near the Hollow King to calm it with your lantern!' });
      if (!gameState.loseLife()) this.gameOver();
      return;
    }

    const stomping = player.body.velocity.y > 40 && player.body.bottom <= enemy.body.top + 18;

    if (stomping) {
      enemy.kill();
      player.bounce();
      gameState.addScore(enemy.points);
      sfx.play('stomp');
      this.burst(enemy.x, enemy.y, 0x7ef2d0, 8);
      this.cameras.main.shake(70, 0.0035);
      return;
    }

    if (!player.hurt(enemy.x, this.time.now)) return;
    sfx.play('hurt');
    this.burst(player.x, player.y, 0xff6b6b, 6);
    if (!gameState.loseLife()) this.gameOver();
  }

  private handleSpring(spring: Spring): void {
    const player = this.player;
    if (player.body.velocity.y < -50 || !spring.canTrigger()) return;
    spring.trigger();
    player.springBounce();
    sfx.play('double-jump');
    this.burst(spring.x, spring.y - 8, 0xb992ff, 8);
  }

  /* ------------------------------------------------------------- state */

  private killPlayer(): void {
    if (this.dying || this.finished) return;
    this.dying = true;

    this.player.kill();
    sfx.play('hurt');
    const alive = gameState.loseLife();
    this.cameras.main.shake(140, 0.009);

    this.time.delayedCall(780, () => {
      if (gameState.mode === 'freeroam') {
        gameState.lives = gameState.maxLives;
        this.scene.restart({ levelId: this.levelDef.id });
      } else if (alive) {
        this.scene.restart({ levelId: this.levelDef.id });
      } else {
        this.gameOver();
      }
    });
  }

  private gameOver(): void {
    if (this.finished) return;
    this.time.delayedCall(120, () => this.finishRun('gameover'));
  }

  private completeLevel(): void {
    if (this.finished || this.dying) return;

    // In Chapter 1-6, require calming the Hollow King before leaving the sanctuary
    if (this.guardian && !this.guardian.resolved) {
      bus.emit('toast', {
        text: `Calm the Hollow King first (${this.guardian.calmedCount}/${this.guardian.requiredResonances} lantern pulses with [E])!`,
      });
      return;
    }

    this.finished = true;
    this.player.body.setVelocity(0, 0);
    this.player.body.enable = false;

    sfx.play('complete');
    this.burst(this.player.x, this.player.y - 24, 0xffd166, 20);
    this.cameras.main.flash(180, 255, 240, 200);

    // Free Roam mode: advance to a fresh exploration zone with restored vitality!
    if (gameState.mode === 'freeroam') {
      gameState.addScore(100);
      const nextZone = gameState.advanceFreeRoamZone();
      const zoneDef = buildFreeRoamLevel(nextZone);
      registerLevel(zoneDef);
      this.time.delayedCall(450, () => {
        this.scene.restart({ levelId: zoneDef.id });
      });
      return;
    }

    // Endless Survival mode: immediately advance to next procedural wave!
    if (gameState.mode === 'endless') {
      gameState.addScore(150 * gameState.endlessWave);
      save.recordEndless(gameState.score, gameState.endlessWave, gameState.endlessElapsedSec);
      const nextWave = gameState.advanceEndlessWave();
      const nextDef = buildEndlessLevel(nextWave);
      registerLevel(nextDef);
      this.time.delayedCall(500, () => {
        this.scene.restart({ levelId: nextDef.id });
      });
      return;
    }

    // Campaign mode
    save.recordBest(this.levelDef.id, {
      coins: gameState.levelCoins,
      score: gameState.score,
    });

    const next = nextLevel(this.levelDef.id);
    if (next) save.unlock(next.id);

    bus.emit('level:complete', {
      levelId: this.levelDef.id,
      coins: gameState.levelCoins,
      score: gameState.score,
      lives: gameState.lives,
    });

    const outcome: RunResult['outcome'] = next ? 'complete' : 'campaign_complete';
    this.time.delayedCall(550, () => this.finishRun(outcome));
  }

  private finishRun(outcome: RunResult['outcome']): void {
    if (this.finished && outcome === 'gameover') return;
    this.finished = true;

    if (gameState.mode === 'endless') {
      save.recordEndless(gameState.score, gameState.endlessWave, gameState.endlessElapsedSec);
    }

    const result: RunResult = {
      outcome,
      mode: gameState.mode,
      levelId: this.levelDef.id,
      coins: gameState.coins,
      score: gameState.score,
      lives: outcome === 'gameover' ? 0 : gameState.lives,
      wave: gameState.mode === 'endless' ? gameState.endlessWave : undefined,
      elapsedSec: gameState.mode === 'endless' ? gameState.endlessElapsedSec : undefined,
    };

    this.scene.stop(SCENES.HUD);
    this.scene.start(SCENES.RESULT, result);
  }

  private pauseGame(): void {
    if (this.finished || this.dying) return;
    this.scene.pause();
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelDef.id });
  }

  /* -------------------------------------------------------- platform ride */

  private carryRiders(): void {
    const body = this.player.body;
    const seen = new Set<MovingPlatform>();

    for (const child of this.groups.platforms.getChildren()) {
      const platform = child as MovingPlatform;
      const platformBody = platform.body;
      if (!platformBody || !platformBody.enable) continue;

      seen.add(platform);
      const prev = this.platformPrev.get(platform);
      const dx = prev ? platform.x - prev.x : 0;
      const dy = prev ? platform.y - prev.y : 0;
      this.platformPrev.set(platform, { x: platform.x, y: platform.y });
      if (dx === 0 && dy === 0) continue;

      if (!body.blocked.down) continue;
      if (Math.abs(body.bottom - platformBody.top) > 8) continue;
      if (body.right <= platformBody.left || body.left >= platformBody.right) continue;

      this.player.x += dx;
      this.player.y += dy;
    }

    for (const platform of this.platformPrev.keys()) {
      if (!seen.has(platform)) this.platformPrev.delete(platform);
    }
  }

  /* ------------------------------------------------------------ effects */

  private burst(x: number, y: number, tint: number, quantity: number): void {
    const emitter = this.add.particles(x, y, TEX.particle, {
      speed: { min: 60, max: 190 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      gravityY: 520,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      tint,
      emitting: false,
    });
    emitter.setDepth(DEPTH.effects);
    emitter.explode(quantity);
    this.time.delayedCall(700, () => emitter.destroy());
  }
}
