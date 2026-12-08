import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { loadTuningOverrides } from '@/config/physics';
import { resolveTheme } from '@/config/theme';
import { registerAnimations } from '@/core/animations';
import { createBackground } from '@/core/background';
import { sfx } from '@/core/sfx';
import { createGameTextures } from '@/core/textures';
import { PLAYER_SPEC } from '@/content/player';
import { registerLevel } from '@/levels/worlds';
import { buildEndlessLevel, buildFreeRoamLevel } from '@/systems/EndlessGenerator';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  create(): void {
    loadTuningOverrides();
    createGameTextures(this);
    this.scene.start(SCENES.PRELOAD);
  }
}

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENES.PRELOAD);
  }

  preload(): void {
    // Procedural Canvas textures & Web Audio synth provide full offline-safe defaults.
  }

  create(): void {
    registerAnimations(this, PLAYER_SPEC);
    this.scene.start(SCENES.TITLE);
  }
}

interface MenuOption {
  bg: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text;
  action: () => void;
}

/**
 * Main Menu (`TitleScene`): preserves literal `'DECODIFY'` identity and offers:
 *  1. Campaign — Full Story (12 Chapters across 6 Regions)
 *  2. Endless Run — Survival (escalating waves + high scores)
 *  3. Free Roam — Non-Story Sandbox Exploration
 */
export class TitleScene extends Phaser.Scene {
  private resetArmed = false;
  private footer!: Phaser.GameObjects.Text;
  private options: MenuOption[] = [];
  private selectedIndex = 0;

  constructor() {
    super(SCENES.TITLE);
  }

  create(): void {
    this.options = [];
    this.selectedIndex = 0;

    const theme = resolveTheme('lanternfall');
    createBackground(this, theme, GAME.WIDTH);

    const centerX = GAME.WIDTH / 2;

    const aura = this.add.circle(centerX, 214, 52, 0xffd166, 0.14);
    this.tweens.add({
      targets: aura,
      alpha: 0.24,
      scale: 1.12,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .text(centerX, 74, 'DECODIFY', {
        fontFamily: GAME.FONT,
        fontSize: '64px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#111827',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setShadow(0, 6, '#00000066', 14);

    this.add
      .text(centerX, 128, 'THE HOLLOW LANTERN', {
        fontFamily: GAME.FONT,
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffd166',
        stroke: '#111827',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.add
      .text(centerX, 154, 'A light can keep the darkness away. It can also keep the world apart.', {
        fontFamily: GAME.FONT,
        fontSize: '12px',
        color: '#cbd5e1',
      })
      .setOrigin(0.5);

    const hero = this.add.sprite(centerX, 212, PLAYER_SPEC.texture, 0).setScale(2.5);
    hero.play('player-run');
    this.tweens.add({
      targets: hero,
      y: 202,
      duration: 460,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const endlessBest = save.endlessBest();
    const endlessSub =
      endlessBest.bestWave > 0
        ? `Best: Wave ${endlessBest.bestWave} · ${endlessBest.bestScore} pts · ${endlessBest.bestTimeSec}s`
        : 'Survive rising waves across Lumeria';

    this.addMenuOption(
      centerX,
      284,
      'CAMPAIGN — FULL STORY',
      '12 Chapters · 6 Regions · Lanternfall to the Hollow King',
      () => this.startCampaign(),
    );

    this.addMenuOption(centerX, 346, 'ENDLESS RUN — SURVIVAL', endlessSub, () =>
      this.startEndless(),
    );

    this.addMenuOption(
      centerX,
      408,
      'FREE ROAM — EXPLORATION',
      'Non-story open zones · Practice movement, dash & combat freely',
      () => this.startFreeRoam(),
    );

    this.highlightSelected();

    this.add
      .text(
        centerX,
        466,
        '↑ ↓ select  ·  ENTER confirm  ·  A/D move  ·  SPACE jump/2x  ·  2x A/D or SHIFT dash  ·  J/X attack  ·  E lantern',
        {
          fontFamily: GAME.MONO,
          fontSize: '11px',
          color: '#dbe7ff',
        },
      )
      .setOrigin(0.5);

    this.footer = this.add
      .text(
        centerX,
        GAME.HEIGHT - 22,
        'ESC pause  ·  M mute  ·  ~ tuning  ·  R twice resets saved progress',
        {
          fontFamily: GAME.MONO,
          fontSize: '12px',
          color: '#9fb4cc',
        },
      )
      .setOrigin(0.5);

    this.input.keyboard?.on('keydown-UP', () => this.moveSelection(-1));
    this.input.keyboard?.on('keydown-W', () => this.moveSelection(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.moveSelection(1));
    this.input.keyboard?.on('keydown-S', () => this.moveSelection(1));
    this.input.keyboard?.on('keydown-ENTER', () => this.confirmSelection());
    this.input.keyboard?.on('keydown-SPACE', () => this.confirmSelection());
    this.input.keyboard?.on('keydown-R', () => this.resetProgress());
  }

  private addMenuOption(
    x: number,
    y: number,
    label: string,
    sublabel: string,
    action: () => void,
  ): void {
    const idx = this.options.length;
    const bg = this.add
      .rectangle(x, y, 460, 50, 0x141d2b, 0.92)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0xffffff, 0.22)
      .setInteractive({ useHandCursor: true });

    const text = this.add
      .text(x, y - 8, label, {
        fontFamily: GAME.FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.add
      .text(x, y + 12, sublabel, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#9fb4cc',
      })
      .setOrigin(0.5);

    bg.on('pointerover', () => {
      this.selectedIndex = idx;
      this.highlightSelected();
    });
    bg.on('pointerdown', () => {
      this.selectedIndex = idx;
      this.confirmSelection();
    });

    this.options.push({ bg, text, action });
  }

  private moveSelection(delta: number): void {
    if (this.options.length === 0) return;
    this.selectedIndex = (this.selectedIndex + delta + this.options.length) % this.options.length;
    sfx.unlock();
    sfx.play('npc');
    this.highlightSelected();
  }

  private highlightSelected(): void {
    this.options.forEach((opt, i) => {
      const active = i === this.selectedIndex;
      opt.bg.setStrokeStyle(active ? 3 : 2, active ? 0xffd166 : 0xffffff, active ? 0.98 : 0.2);
      opt.bg.setFillStyle(active ? 0x22324a : 0x141d2b, 0.95);
      opt.text.setColor(active ? '#ffd166' : '#ffffff');
    });
  }

  private confirmSelection(): void {
    const opt = this.options[this.selectedIndex];
    if (opt) opt.action();
  }

  private startCampaign(): void {
    sfx.unlock();
    sfx.play('lantern');
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private startEndless(): void {
    sfx.unlock();
    sfx.play('lantern');
    const wave1 = buildEndlessLevel(1);
    registerLevel(wave1);
    gameState.startEndless();
    this.scene.start(SCENES.GAME, { levelId: wave1.id });
  }

  private startFreeRoam(): void {
    sfx.unlock();
    sfx.play('lantern');
    const zone1 = buildFreeRoamLevel(1);
    registerLevel(zone1);
    gameState.startFreeRoam(1);
    this.scene.start(SCENES.GAME, { levelId: zone1.id });
  }

  private resetProgress(): void {
    if (!this.resetArmed) {
      this.resetArmed = true;
      this.footer.setText('Press R again to erase saved progress').setColor('#ffb4b4');
      this.time.delayedCall(2500, () => {
        this.resetArmed = false;
        this.footer
          .setText('ESC pause  ·  M mute  ·  ~ tuning  ·  R twice resets saved progress')
          .setColor('#9fb4cc');
      });
      return;
    }

    save.reset();
    this.resetArmed = false;
    this.footer.setText('Progress erased.').setColor('#b7f0c8');
  }
}
