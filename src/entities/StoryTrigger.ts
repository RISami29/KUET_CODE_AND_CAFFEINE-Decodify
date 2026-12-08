import Phaser from 'phaser';
import type { GameScene } from '@/scenes/GameScene';

export type StoryTriggerKind = 'outage' | 'reveal';

export interface StoryTriggerOptions {
  kind: StoryTriggerKind;
  text?: string;
}

/**
 * One-shot invisible story trigger (`trigger.outage`, `trigger.reveal`).
 *
 * Fires cinematic moments (Central Lantern Outage in 1-1, Old Railway Teaser
 * in 1-2) without trapping player controls.
 */
export class StoryTrigger extends Phaser.GameObjects.Zone {
  declare body: Phaser.Physics.Arcade.StaticBody;

  readonly kind: StoryTriggerKind;
  readonly text?: string;
  fired = false;

  constructor(scene: GameScene, x: number, y: number, options: StoryTriggerOptions) {
    super(scene, x, y, 48, 128);
    this.kind = options.kind;
    this.text = options.text;

    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    scene.groups.triggers.add(this);
  }
}
