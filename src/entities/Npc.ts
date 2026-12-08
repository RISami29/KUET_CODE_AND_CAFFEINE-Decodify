import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { bus } from '@/core/EventBus';
import { sfx } from '@/core/sfx';
import { TEX } from '@/core/textures';
import type { GameScene } from '@/scenes/GameScene';

export interface NpcOptions {
  name: string;
  lines: string[];
  /** Optional texture key. Defaults to the built-in NPC texture. */
  texture?: string;
}

/**
 * Friendly story NPC (Elowen, Pip, carved clues, neutral creatures).
 *
 * Shows a subtle `[E]` prompt when Finn approaches, auto-greets once so new
 * players never miss key story beats, and advances dialogue cleanly on `E`
 * into the HUD dialogue box.
 */
export class Npc extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly npcName: string;
  private lines: string[];
  private lineIndex = 0;
  private nextTalkAt = 0;
  private greeted = false;
  private label: Phaser.GameObjects.Text;
  private prompt: Phaser.GameObjects.Text;

  constructor(scene: GameScene, x: number, y: number, options: NpcOptions) {
    super(scene, x, y, options.texture ?? TEX.npc);
    this.npcName = options.name;
    this.lines = options.lines.length > 0 ? options.lines : ['...'];

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.setDepth(DEPTH.npcs);
    this.body.setSize(32, 32);
    this.body.setOffset(0, 0);
    scene.groups.npcs.add(this);

    this.label = scene.add
      .text(x, y + 19, this.npcName, {
        fontFamily: GAME.FONT,
        fontSize: '11px',
        color: '#ffe9a8',
        stroke: '#0b1220',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.npcs);

    this.prompt = scene.add
      .text(x, y - 24, '[E]', {
        fontFamily: GAME.MONO,
        fontSize: '11px',
        color: '#ffd166',
        backgroundColor: '#0b1220cc',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.npcs + 1)
      .setAlpha(0);

    // Subtle breathing / hopping idle motion for life
    scene.tweens.add({
      targets: this,
      y: y - (options.texture === TEX.pip ? 3 : 1.5),
      duration: options.texture === TEX.pip ? 520 : 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.once('destroy', () => {
      this.label.destroy();
      this.prompt.destroy();
    });
  }

  /** Replace dialogue dynamically (e.g., optional AI Pip hints) and restart at line 0. */
  setLines(lines: string[]): void {
    if (lines.length === 0) return;
    this.lines = lines;
    this.lineIndex = 0;
  }

  setPromptVisible(visible: boolean): void {
    this.prompt.setAlpha(visible ? 1 : 0);
  }

  /** Called on overlap: auto-greets once on first approach so story beats aren't missed. */
  onApproach(time: number): void {
    if (!this.greeted) {
      this.greeted = true;
      this.talk(time);
    }
  }

  /** Show the next line in the HUD dialogue box. */
  talk(time: number): void {
    if (time < this.nextTalkAt) return;
    this.nextTalkAt = time + 450;

    const line = this.lines[this.lineIndex % this.lines.length];
    this.lineIndex += 1;
    sfx.play('npc');
    bus.emit('dialogue:show', { speaker: this.npcName, text: line });
  }
}
