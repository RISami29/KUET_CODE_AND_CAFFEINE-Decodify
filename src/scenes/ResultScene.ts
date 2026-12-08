import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { bus } from '@/core/EventBus';
import { getLevel, nextLevel, registerLevel } from '@/levels/worlds';
import { buildEndlessLevel } from '@/systems/EndlessGenerator';
import { gameState } from '@/systems/GameState';
import { save } from '@/systems/SaveManager';
import { Button } from '@/ui/Button';
import type { RunResult } from '@/types';

/**
 * End-of-chapter, Endless Survival summary, and Coexistence Campaign Epilogue screen.
 */
export class ResultScene extends Phaser.Scene {
  private result!: RunResult;

  constructor() {
    super(SCENES.RESULT);
  }

  create(data: RunResult): void {
    this.result = data;
    const isEndless = data.mode === 'endless';
    const isCampaignComplete = data.outcome === 'campaign_complete';
    const complete = data.outcome === 'complete' || isCampaignComplete;
    const level = getLevel(data.levelId);
    const next = !isEndless ? nextLevel(data.levelId) : undefined;

    const bgColor = isCampaignComplete ? 0x162624 : complete ? 0x10251c : 0x26141a;
    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, bgColor, 0.95)
      .setOrigin(0)
      .setDepth(DEPTH.background);

    const heading = isCampaignComplete
      ? 'LUMERIA REUNITED'
      : isEndless
        ? 'ENDLESS RUN OVER'
        : complete
          ? 'CHAPTER COMPLETE'
          : 'GAME OVER';

    this.add
      .text(GAME.WIDTH / 2, isCampaignComplete ? 72 : 112, heading, {
        fontFamily: GAME.FONT,
        fontSize: isCampaignComplete ? '44px' : '50px',
        fontStyle: 'bold',
        color: isCampaignComplete ? '#ffd166' : complete ? '#b7f0c8' : '#ffb4b4',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    if (isCampaignComplete) {
      this.add
        .text(
          GAME.WIDTH / 2,
          122,
          'The lanterns of Lanternfall are relit—not as barriers, but as bridges between Folk and forest.',
          {
            fontFamily: GAME.FONT,
            fontSize: '15px',
            color: '#e2e8f0',
            align: 'center',
            wordWrap: { width: 760 },
          },
        )
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);

      this.add
        .text(
          GAME.WIDTH / 2,
          184,
          [
            'Elowen: "So, do you still want to become a Lantern Keeper?"',
            'Finn: "I think I\'d rather be a forest explorer."',
            '',
            `Final Shards: ${data.coins}   ·   Final Score: ${data.score}`,
          ].join('\n'),
          {
            fontFamily: GAME.FONT,
            fontSize: '16px',
            color: '#fff3b0',
            align: 'center',
            lineSpacing: 8,
          },
        )
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.overlay);

      new Button(this, GAME.WIDTH / 2, 366, 'Try Endless Survival Mode', {
        primary: true,
        onClick: () => this.startEndless(),
      });
      new Button(this, GAME.WIDTH / 2, 428, 'Main Menu', {
        onClick: () => this.toMainMenu(),
      });
    } else if (isEndless) {
      const best = save.endlessBest();
      const lines = [
        `Wave Reached      ${data.wave ?? 1}`,
        `Time Survived     ${data.elapsedSec ?? 0}s`,
        `Shards Collected  ${data.coins}`,
        `Final Score       ${data.score}`,
        '',
        `All-Time Best     Wave ${best.bestWave}  ·  ${best.bestScore} pts  ·  ${best.bestTimeSec}s`,
      ];

      this.add
        .text(GAME.WIDTH / 2, 188, lines.join('\n'), {
          fontFamily: GAME.MONO,
          fontSize: '16px',
          color: '#dbe7ff',
          align: 'center',
          lineSpacing: 8,
        })
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.overlay);

      new Button(this, GAME.WIDTH / 2, 388, 'Run Again', {
        primary: true,
        onClick: () => this.startEndless(),
      });
      new Button(this, GAME.WIDTH / 2, 448, 'Main Menu', {
        onClick: () => this.toMainMenu(),
      });
    } else {
      this.add
        .text(GAME.WIDTH / 2, 166, level?.name ?? data.levelId, {
          fontFamily: GAME.FONT,
          fontSize: '20px',
          color: '#eaf3ff',
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overlay);

      const lines = complete
        ? [
            `Shards collected  ${data.coins}`,
            `Score             ${data.score}`,
            `Vitality left     ${data.lives}`,
          ]
        : [`Shards collected  ${data.coins}`, `Score             ${data.score}`];

      this.add
        .text(GAME.WIDTH / 2, 224, lines.join('\n'), {
          fontFamily: GAME.MONO,
          fontSize: '17px',
          color: '#dbe7ff',
          align: 'center',
          lineSpacing: 8,
        })
        .setOrigin(0.5, 0)
        .setDepth(DEPTH.overlay);

      const best = save.bestFor(data.levelId);
      if (complete && best) {
        this.add
          .text(
            GAME.WIDTH / 2,
            306,
            `best on this chapter   ${best.coins} shards  ·  ${best.score} pts`,
            {
              fontFamily: GAME.MONO,
              fontSize: '13px',
              color: '#9fb4cc',
            },
          )
          .setOrigin(0.5)
          .setDepth(DEPTH.overlay);
      }

      if (complete && next) {
        new Button(this, GAME.WIDTH / 2, 386, `Next: ${next.name}`, {
          primary: true,
          onClick: () => this.startNext(next.id),
        });
        new Button(this, GAME.WIDTH / 2, 448, 'Retry this chapter', { onClick: () => this.retry() });
      } else {
        new Button(this, GAME.WIDTH / 2, 386, complete ? 'Back to chapters' : 'Try again', {
          primary: !complete,
          onClick: () => (complete ? this.toSelect() : this.retry()),
        });
        new Button(this, GAME.WIDTH / 2, 448, 'Main Menu', { onClick: () => this.toMainMenu() });
      }
    }

    this.add
      .text(
        GAME.WIDTH / 2,
        GAME.HEIGHT - 24,
        complete && next
          ? 'ENTER  next chapter      R  retry      ESC  chapters'
          : 'ENTER  continue      R  retry      ESC  main menu',
        { fontFamily: GAME.MONO, fontSize: '12px', color: '#c9d6e8' },
      )
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (isEndless) this.startEndless();
      else if (isCampaignComplete) this.toMainMenu();
      else if (complete && next) this.startNext(next.id);
      else this.toSelect();
    });
    this.input.keyboard?.on('keydown-ESC', () =>
      isEndless || isCampaignComplete ? this.toMainMenu() : this.toSelect(),
    );
    this.input.keyboard?.on('keydown-R', () => (isEndless ? this.startEndless() : this.retry()));
  }

  private startNext(levelId: string): void {
    gameState.startLevel(levelId);
    this.scene.start(SCENES.GAME, { levelId });
  }

  private startEndless(): void {
    const wave1 = buildEndlessLevel(1);
    registerLevel(wave1);
    gameState.startEndless();
    this.scene.start(SCENES.GAME, { levelId: wave1.id });
  }

  private retry(): void {
    gameState.startRun(this.result.levelId, 'campaign');
    this.scene.start(SCENES.GAME, { levelId: this.result.levelId });
  }

  private toSelect(): void {
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.LEVEL_SELECT);
  }

  private toMainMenu(): void {
    bus.emit('toast', { text: '' });
    gameState.reset();
    this.scene.start(SCENES.TITLE);
  }
}
