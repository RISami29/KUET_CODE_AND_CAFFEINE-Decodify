import Phaser from 'phaser';
import { DEPTH, GAME, SCENES } from '@/config/game';
import { registerLevel } from '@/levels/worlds';
import { buildEndlessLevel, buildFreeRoamLevel } from '@/systems/EndlessGenerator';
import { gameState } from '@/systems/GameState';
import { input } from '@/systems/InputManager';
import { Button } from '@/ui/Button';

/** Pause overlay. Runs above the frozen game scene. */
export class PauseScene extends Phaser.Scene {
  private levelId = '1-1';

  constructor() {
    super(SCENES.PAUSE);
  }

  create(data: { levelId?: string }): void {
    this.levelId = data.levelId ?? '1-1';
    input.clearTransient();
    const isEndless = gameState.mode === 'endless';
    const isFreeRoam = gameState.mode === 'freeroam';

    this.add
      .rectangle(0, 0, GAME.WIDTH, GAME.HEIGHT, 0x05080d, 0.72)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay - 1);

    this.add
      .text(GAME.WIDTH / 2, 132, 'PAUSED', {
        fontFamily: GAME.FONT,
        fontSize: '52px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#0b1220',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    new Button(this, GAME.WIDTH / 2, 232, 'Resume', {
      primary: true,
      onClick: () => this.resume(),
    });
    new Button(
      this,
      GAME.WIDTH / 2,
      292,
      isEndless ? 'Restart Endless Run' : isFreeRoam ? 'New Free Roam Zone' : 'Restart chapter',
      { onClick: () => this.restart() },
    );
    new Button(
      this,
      GAME.WIDTH / 2,
      352,
      isEndless || isFreeRoam ? 'Quit to Main Menu' : 'Quit to chapter select',
      { onClick: () => this.quit() },
    );

    this.add
      .text(GAME.WIDTH / 2, 424, 'ESC / P  resume      R  restart      Q  quit', {
        fontFamily: GAME.MONO,
        fontSize: '13px',
        color: '#c9d6e8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.overlay);

    this.input.keyboard?.on('keydown-ESC', () => this.resume());
    this.input.keyboard?.on('keydown-P', () => this.resume());
    this.input.keyboard?.on('keydown-R', () => this.restart());
    this.input.keyboard?.on('keydown-Q', () => this.quit());
  }

  private resume(): void {
    this.scene.resume(SCENES.GAME);
    this.scene.stop();
  }

  private restart(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);

    if (gameState.mode === 'endless') {
      const wave1 = buildEndlessLevel(1);
      registerLevel(wave1);
      gameState.startEndless();
      manager.start(SCENES.GAME, { levelId: wave1.id });
    } else if (gameState.mode === 'freeroam') {
      const nextZone = gameState.advanceFreeRoamZone();
      const zoneDef = buildFreeRoamLevel(nextZone);
      registerLevel(zoneDef);
      manager.start(SCENES.GAME, { levelId: zoneDef.id });
    } else {
      gameState.resetLevelState(this.levelId);
      manager.start(SCENES.GAME, { levelId: this.levelId });
    }
  }

  private quit(): void {
    const manager = this.scene.manager;
    manager.stop(SCENES.PAUSE);
    manager.stop(SCENES.HUD);
    manager.stop(SCENES.GAME);
    const target = gameState.mode === 'campaign' ? SCENES.LEVEL_SELECT : SCENES.TITLE;
    gameState.reset();
    manager.start(target);
  }
}
