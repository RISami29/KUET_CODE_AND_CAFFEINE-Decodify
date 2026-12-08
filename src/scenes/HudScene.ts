import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import { getLevel } from '@/levels/worlds';
import { gameState } from '@/systems/GameState';
import { TouchControls } from '@/ui/TouchControls';

/**
 * Parallel HUD scene: shards, score, Dash Energy meter, Endless wave/timer,
 * Hollow King Resonance bar, vitality hearts, mute toggle, toast, and dialogue.
 */
export class HudScene extends Phaser.Scene {
  private coinsText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private muteText!: Phaser.GameObjects.Text;
  private modeBadge!: Phaser.GameObjects.Text;
  private dashFill!: Phaser.GameObjects.Rectangle;
  private toast!: Phaser.GameObjects.Text;

  private guardianBar?: Phaser.GameObjects.Container;
  private guardianFill?: Phaser.GameObjects.Rectangle;
  private guardianLabel?: Phaser.GameObjects.Text;

  private dialogueBox!: Phaser.GameObjects.Container;
  private dialogueSpeaker!: Phaser.GameObjects.Text;
  private dialogueBody!: Phaser.GameObjects.Text;
  private dialogueTimer?: Phaser.Time.TimerEvent;

  private touch?: TouchControls;
  private unsubscribers: Array<() => void> = [];
  private levelId = '';

  constructor() {
    super(SCENES.HUD);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? gameState.currentLevelId;
    const level = getLevel(this.levelId);

    this.add
      .rectangle(0, 0, GAME.WIDTH, 54, 0x0b1220, 0.58)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud - 1);

    this.add.image(28, 27, TEX.coin).setScrollFactor(0).setDepth(DEPTH.hud);

    this.coinsText = this.add
      .text(46, 27, '', { fontFamily: GAME.FONT, fontSize: '18px', color: '#ffe9a8' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.scoreText = this.add
      .text(102, 27, '', { fontFamily: GAME.MONO, fontSize: '13px', color: '#dbe7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    // Dash Energy meter
    this.add
      .text(222, 17, 'DASH', { fontFamily: GAME.MONO, fontSize: '10px', color: '#9fb4cc' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud);

    this.add
      .rectangle(222, 33, 92, 9, 0x1e293b, 0.9)
      .setOrigin(0, 0.5)
      .setStrokeStyle(1, 0xffd166, 0.45)
      .setDepth(DEPTH.hud);

    this.dashFill = this.add
      .rectangle(223, 33, 90, 7, 0xffd166, 0.95)
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud + 1);

    // Centered level title
    this.add
      .text(GAME.WIDTH / 2, 12, level?.name ?? '', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 2, '#00000088', 3);

    this.modeBadge = this.add
      .text(
        GAME.WIDTH / 2,
        34,
        gameState.mode === 'endless'
          ? `ENDLESS WAVE ${gameState.endlessWave} · 00:00`
          : gameState.mode === 'freeroam'
            ? `FREE ROAM ZONE ${gameState.freeRoamZone} · PRESS R FOR NEW ZONE`
            : 'STORY CAMPAIGN (12 CHAPTERS)',
        {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          color: gameState.mode === 'endless' ? '#7ef2d0' : '#9fb4cc',
        },
      )
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud);

    // Vitality hearts
    this.livesText = this.add
      .text(GAME.WIDTH - 96, 27, '', { fontFamily: GAME.FONT, fontSize: '20px', color: '#ff8ba5' })
      .setOrigin(1, 0.5)
      .setDepth(DEPTH.hud);

    // Mute toggle
    this.muteText = this.add
      .text(GAME.WIDTH - 58, 27, sfx.isMuted ? '🔇' : '🔊', {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => sfx.toggleMute());

    // Pause button
    this.add
      .text(GAME.WIDTH - 24, 27, '❚❚', {
        fontFamily: GAME.MONO,
        fontSize: '16px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => this.pauseGame());

    // Toast
    this.toast = this.add
      .text(GAME.WIDTH / 2, 74, '', {
        fontFamily: GAME.FONT,
        fontSize: '14px',
        color: '#ffe9a8',
        backgroundColor: '#0b1220cc',
        padding: { x: 14, y: 6 },
        align: 'center',
        wordWrap: { width: 640 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setAlpha(0);

    // Dialogue Box
    const boxBg = this.add
      .rectangle(0, 0, 680, 78, 0x0b1220, 0.9)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0xffd166, 0.65);
    this.dialogueSpeaker = this.add
      .text(-320, -26, '', {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffd166',
      })
      .setOrigin(0, 0);
    this.dialogueBody = this.add
      .text(-320, -4, '', {
        fontFamily: GAME.FONT,
        fontSize: '15px',
        color: '#f1f5f9',
        wordWrap: { width: 640 },
      })
      .setOrigin(0, 0);

    this.dialogueBox = this.add
      .container(GAME.WIDTH / 2, GAME.HEIGHT - 54, [boxBg, this.dialogueSpeaker, this.dialogueBody])
      .setDepth(DEPTH.hud + 2)
      .setAlpha(0);

    this.refreshStats();

    this.unsubscribers.push(
      bus.on('coins:changed', () => this.refreshStats()),
      bus.on('score:changed', () => this.refreshStats()),
      bus.on('lives:changed', () => this.refreshStats()),
      bus.on('dash:changed', ({ energy, maxEnergy, ready }) => {
        const ratio = maxEnergy > 0 ? Phaser.Math.Clamp(energy / maxEnergy, 0, 1) : 0;
        this.dashFill.width = Math.round(90 * ratio);
        this.dashFill.setFillStyle(ready ? 0xffd166 : 0x64748b, ready ? 0.95 : 0.75);
      }),
      bus.on('endless:tick', ({ wave, elapsedSec }) => {
        const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
        const secs = String(elapsedSec % 60).padStart(2, '0');
        this.modeBadge.setText(`ENDLESS WAVE ${wave} · ${mins}:${secs}`);
      }),
      bus.on('guardian:progress', ({ calmed, required, resolved }) => {
        this.updateGuardianBar(calmed, required, resolved);
      }),
      bus.on('audio:muted', ({ muted }) => {
        this.muteText.setText(muted ? '🔇' : '🔊');
      }),
      bus.on('toast', ({ text }) => {
        if (text) this.showToast(text);
      }),
      bus.on('dialogue:show', ({ speaker, text }) => this.showDialogue(speaker, text)),
      bus.on('dialogue:hide', () => this.hideDialogue()),
    );

    if (level?.hint) {
      this.time.delayedCall(350, () => this.showToast(level.hint ?? ''));
    }

    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      this.touch = new TouchControls(this);
    }

    this.events.once('shutdown', () => {
      this.unsubscribers.forEach((off) => off());
      this.unsubscribers = [];
      this.dialogueTimer?.remove(false);
      this.touch?.destroy();
      this.touch = undefined;
    });
  }

  private updateGuardianBar(calmed: number, required: number, resolved: boolean): void {
    if (!this.guardianBar) {
      const bg = this.add
        .rectangle(0, 0, 320, 34, 0x0b1220, 0.86)
        .setOrigin(0.5)
        .setStrokeStyle(1, 0x7ef2d0, 0.7);
      this.guardianLabel = this.add
        .text(0, -8, 'THE HOLLOW KING — LANTERN RESONANCE', {
          fontFamily: GAME.MONO,
          fontSize: '10px',
          color: '#7ef2d0',
        })
        .setOrigin(0.5);
      const track = this.add.rectangle(-140, 8, 280, 8, 0x1e293b, 0.95).setOrigin(0, 0.5);
      this.guardianFill = this.add.rectangle(-140, 8, 0, 8, 0xffd166, 0.95).setOrigin(0, 0.5);
      this.guardianBar = this.add
        .container(GAME.WIDTH / 2, 108, [bg, this.guardianLabel, track, this.guardianFill])
        .setDepth(DEPTH.hud + 1);
    }

    const ratio = required > 0 ? Phaser.Math.Clamp(calmed / required, 0, 1) : 1;
    if (this.guardianFill) this.guardianFill.width = Math.round(280 * ratio);
    if (this.guardianLabel) {
      this.guardianLabel.setText(
        resolved
          ? 'THE HOLLOW KING — BALANCE RESTORED'
          : `THE HOLLOW KING — RESONANCE ${calmed}/${required} (PRESS E NEARBY)`,
      );
      if (resolved) this.guardianLabel.setColor('#ffd166');
    }
  }

  private refreshStats(): void {
    this.coinsText.setText(`${gameState.coins}`);
    this.scoreText.setText(`SCORE ${gameState.score}`);
    const filled = '♥'.repeat(gameState.lives);
    const empty = '♡'.repeat(Math.max(0, gameState.maxLives - gameState.lives));
    this.livesText.setText(filled + empty);
  }

  private showToast(text: string): void {
    this.tweens.killTweensOf(this.toast);
    this.toast.setText(text).setAlpha(0);

    this.tweens.add({
      targets: this.toast,
      alpha: 1,
      duration: 180,
      onComplete: () => {
        this.time.delayedCall(3800, () => {
          this.tweens.add({ targets: this.toast, alpha: 0, duration: 350 });
        });
      },
    });
  }

  private showDialogue(speaker: string, text: string): void {
    this.dialogueTimer?.remove(false);
    this.tweens.killTweensOf(this.dialogueBox);
    this.dialogueSpeaker.setText(speaker);
    this.dialogueBody.setText(text);
    this.dialogueBox.setAlpha(1);

    this.dialogueTimer = this.time.delayedCall(5600, () => {
      this.tweens.add({
        targets: this.dialogueBox,
        alpha: 0,
        duration: 300,
      });
    });
  }

  private hideDialogue(): void {
    this.dialogueTimer?.remove(false);
    this.dialogueBox.setAlpha(0);
  }

  private pauseGame(): void {
    if (this.scene.isPaused(SCENES.GAME)) return;
    this.scene.pause(SCENES.GAME);
    this.scene.launch(SCENES.PAUSE, { levelId: this.levelId });
  }
}
