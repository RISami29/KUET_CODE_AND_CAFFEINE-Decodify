import Phaser from 'phaser';
import { GAME, SCENES } from '@/config/game';
import { resolveTheme } from '@/config/theme';
import { createBackground } from '@/core/background';
import { sfx } from '@/core/sfx';
import { registerLevel, WORLDS } from '@/levels/worlds';
import { buildEndlessLevel, buildFreeRoamLevel } from '@/systems/EndlessGenerator';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import type { LevelDef } from '@/types';

interface Card {
  level: LevelDef;
  container: Phaser.GameObjects.Container;
  frame: Phaser.GameObjects.Rectangle;
  locked: boolean;
}

const PAGE_SIZE = 6;

/**
 * 12-Chapter Campaign Select (2 pages of 6 chapters across all 6 Lumeria regions).
 * Preserves the `U` unlock-all judge shortcut + quick buttons for Endless & Free Roam.
 */
export class LevelSelectScene extends Phaser.Scene {
  private cards: Card[] = [];
  private selected = 0;
  private page = 0;
  private allCampaignLevels: LevelDef[] = [];

  constructor() {
    super(SCENES.LEVEL_SELECT);
  }

  create(data?: { page?: number; selected?: number }): void {
    this.cards = [];
    this.allCampaignLevels = WORLDS.flatMap((w) => w.levels);
    const totalPages = Math.max(1, Math.ceil(this.allCampaignLevels.length / PAGE_SIZE));
    this.page = Phaser.Math.Clamp(data?.page ?? 0, 0, totalPages - 1);

    const theme = resolveTheme(this.page === 0 ? 'lanternfall' : 'rootdeep');
    createBackground(this, theme, GAME.WIDTH);

    this.add
      .text(GAME.WIDTH / 2, 34, 'Story Campaign — 12 Chapters', {
        fontFamily: GAME.FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#111827',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME.WIDTH / 2,
        68,
        this.page === 0
          ? 'Act I (Page 1/2): Lanternfall · Whispering Woods · The Old Railway  —  Press U to unlock all 12'
          : 'Act II (Page 2/2): Mossbell Village · The Rootdeep · Heart of the Forest  —  Press U to unlock all 12',
        {
          fontFamily: GAME.FONT,
          fontSize: '13px',
          color: '#ffe9a8',
        },
      )
      .setOrigin(0.5);

    const slice = this.allCampaignLevels.slice(
      this.page * PAGE_SIZE,
      this.page * PAGE_SIZE + PAGE_SIZE,
    );

    const cols = 3;
    const cardW = 276;
    const cardH = 148;
    const gapX = 24;
    const gapY = 18;
    const totalW = cols * cardW + (cols - 1) * gapX;
    const startX = GAME.WIDTH / 2 - totalW / 2 + cardW / 2;
    const startY = 172;

    slice.forEach((level, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);
      this.createCard(level, x, y, cardW, cardH);
    });

    // Bottom navigation & mode quick-launch bar
    this.makePill(150, 466, this.page === 0 ? 'Act II (Ch. 4-6) →' : '← Act I (Ch. 1-3)', 0x1f2d40, () => {
      this.scene.restart({ page: this.page === 0 ? 1 : 0, selected: 0 });
    });

    this.makePill(480, 466, 'Endless Survival Mode', 0x26344a, () => {
      sfx.unlock();
      const wave1 = buildEndlessLevel(1);
      registerLevel(wave1);
      gameState.startEndless();
      this.scene.start(SCENES.GAME, { levelId: wave1.id });
    });

    this.makePill(810, 466, 'Free Roam Mode', 0x1e383d, () => {
      sfx.unlock();
      const zone1 = buildFreeRoamLevel(1);
      registerLevel(zone1);
      gameState.startFreeRoam(1);
      this.scene.start(SCENES.GAME, { levelId: zone1.id });
    });

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 20,
        '← → ↑ ↓ select    ENTER play    TAB switch Act I/II    1-6 quick play    U unlock all 12    ESC main menu',
        { fontFamily: GAME.MONO, fontSize: '11px', color: '#dbe7ff' },
      )
      .setOrigin(0.5);

    this.select(Phaser.Math.Clamp(data?.selected ?? 0, 0, Math.max(0, this.cards.length - 1)));

    this.input.keyboard?.on('keydown-LEFT', () => this.move(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.move(1));
    this.input.keyboard?.on('keydown-UP', () => this.move(-3));
    this.input.keyboard?.on('keydown-DOWN', () => this.move(3));
    this.input.keyboard?.on('keydown-TAB', (e: KeyboardEvent) => {
      e.preventDefault();
      this.scene.restart({ page: this.page === 0 ? 1 : 0, selected: 0 });
    });
    this.input.keyboard?.on('keydown-ENTER', () => this.startSelected());
    this.input.keyboard?.on('keydown-SPACE', () => this.startSelected());
    this.input.keyboard?.on('keydown-U', () => {
      save.unlockAll(this.allCampaignLevels.map((l) => l.id));
      this.scene.restart({ page: this.page, selected: this.selected });
    });
    this.input.keyboard?.on('keydown-ESC', () => this.scene.start(SCENES.TITLE));
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      const match = /^Digit([1-6])$/.exec(event.code);
      if (!match) return;
      const index = Number(match[1]) - 1;
      if (index < this.cards.length) {
        this.select(index);
        this.startSelected();
      }
    });
  }

  private makePill(x: number, y: number, label: string, color: number, onClick: () => void): void {
    const bg = this.add
      .rectangle(x, y, 240, 34, color, 0.94)
      .setOrigin(0.5)
      .setStrokeStyle(2, 0xffd166, 0.65)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(x, y, label, {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffe9a8',
      })
      .setOrigin(0.5);
    bg.on('pointerdown', onClick);
  }

  private createCard(level: LevelDef, x: number, y: number, width: number, height: number): void {
    const unlocked = save.isUnlocked(level.id);

    const frame = this.add.rectangle(0, 0, width, height, 0x141d2b, 0.92).setOrigin(0.5);
    frame.setStrokeStyle(2, 0xffffff, 0.2);

    const number = this.add
      .text(0, -height / 2 + 10, `CHAPTER ${level.id}`, {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#7ef2d0',
      })
      .setOrigin(0.5, 0);

    const name = this.add
      .text(0, -16, level.name, {
        fontFamily: GAME.FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: unlocked ? '#ffffff' : '#7d8ea6',
        align: 'center',
        wordWrap: { width: width - 22 },
      })
      .setOrigin(0.5);

    const best = save.bestFor(level.id);
    const stats = this.add
      .text(0, 26, best ? `best  ${best.coins} shards  ·  ${best.score} pts` : 'not played yet', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#b9c9dd',
        align: 'center',
      })
      .setOrigin(0.5);

    const badge = this.add
      .text(0, height / 2 - 20, unlocked ? 'PLAY' : 'LOCKED', {
        fontFamily: GAME.FONT,
        fontSize: '13px',
        fontStyle: 'bold',
        color: unlocked ? '#ffd166' : '#c98a8a',
      })
      .setOrigin(0.5);

    const container = this.add.container(x, y, [frame, number, name, stats, badge]);
    container.setSize(width, height);
    container.setInteractive({ useHandCursor: true });

    const cardIndex = this.cards.length;
    container.on('pointerover', () => this.select(cardIndex));
    container.on('pointerdown', () => {
      this.select(cardIndex);
      this.startSelected();
    });

    this.cards.push({ level, container, frame, locked: !unlocked });
  }

  private select(index: number): void {
    if (this.cards.length === 0) return;
    this.selected = (index + this.cards.length) % this.cards.length;
    this.cards.forEach((card, i) => {
      const active = i === this.selected;
      card.frame.setStrokeStyle(active ? 3 : 2, active ? 0xffd166 : 0xffffff, active ? 0.95 : 0.2);
      card.frame.setFillStyle(active ? 0x1e2c40 : 0x141d2b, 0.94);
    });
  }

  private move(delta: number): void {
    const next = this.selected + delta;
    if (next >= this.cards.length && this.page === 0) {
      this.scene.restart({ page: 1, selected: 0 });
      return;
    }
    if (next < 0 && this.page === 1) {
      this.scene.restart({ page: 0, selected: PAGE_SIZE - 1 });
      return;
    }
    this.select(next);
  }

  private startSelected(): void {
    const card = this.cards[this.selected];
    if (!card) return;

    if (card.locked) {
      this.cameras.main.shake(120, 0.004);
      return;
    }

    sfx.unlock();
    gameState.startRun(card.level.id, 'campaign');
    this.scene.start(SCENES.GAME, { levelId: card.level.id });
  }
}
