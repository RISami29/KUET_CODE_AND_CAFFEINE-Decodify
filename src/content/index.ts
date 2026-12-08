import { registerEntity } from '@/core/Registry';
import { Checkpoint } from '@/entities/Checkpoint';
import { Coin } from '@/entities/Coin';
import { EmberPickup } from '@/entities/EmberPickup';
import { Goal } from '@/entities/Goal';
import { MovingPlatform } from '@/entities/MovingPlatform';
import { Npc } from '@/entities/Npc';
import { StoryTrigger } from '@/entities/StoryTrigger';
import { BrambleStalker } from '@/entities/enemies/BrambleStalker';
import { ForestWisp } from '@/entities/enemies/ForestWisp';
import { HollowGuardian } from '@/entities/enemies/HollowGuardian';
import { Walker } from '@/entities/enemies/Walker';

/* ------------------------------------------------------------ built-ins */

registerEntity('coin', (scene, spec) => new Coin(scene, spec.x, spec.y));

registerEntity('enemy.walker', (scene, spec) => new Walker(scene, spec.x, spec.y));

registerEntity('goal', (scene, spec) => new Goal(scene, spec.x, spec.y));

registerEntity('platform.moving', (scene, spec) => {
  return new MovingPlatform(scene, spec.x, spec.y, {
    dx: Number(spec.dx ?? 0),
    dy: Number(spec.dy ?? 0),
    speed: Number(spec.speed ?? 80),
  });
});

registerEntity('npc.keeper', (scene, spec) => {
  return new Npc(scene, spec.x, spec.y, {
    name: String(spec.name ?? 'Keeper'),
    lines: Array.isArray(spec.lines) ? spec.lines.map(String) : [],
    texture: typeof spec.texture === 'string' ? spec.texture : undefined,
  });
});

/* -------------------------------------- Decodify: The Hollow Lantern ___ */

registerEntity('enemy.stalker', (scene, spec) => {
  return new BrambleStalker(scene, spec.x, spec.y, {
    speed: spec.speed !== undefined ? Number(spec.speed) : undefined,
    aggroRange: spec.aggroRange !== undefined ? Number(spec.aggroRange) : undefined,
  });
});

registerEntity('enemy.wisp', (scene, spec) => {
  return new ForestWisp(scene, spec.x, spec.y, {
    speed: spec.speed !== undefined ? Number(spec.speed) : undefined,
    range: spec.range !== undefined ? Number(spec.range) : undefined,
  });
});

registerEntity('boss.hollow_king', (scene, spec) => {
  return new HollowGuardian(scene, spec.x, spec.y);
});

registerEntity('checkpoint.lantern', (scene, spec) => {
  return new Checkpoint(
    scene,
    spec.x,
    spec.y,
    typeof spec.id === 'string' ? spec.id : undefined,
  );
});

registerEntity('pickup.ember', (scene, spec) => {
  return new EmberPickup(scene, spec.x, spec.y, spec.heal !== undefined ? Number(spec.heal) : 1);
});

registerEntity('trigger.outage', (scene, spec) => {
  return new StoryTrigger(scene, spec.x, spec.y, {
    kind: 'outage',
    text: typeof spec.text === 'string' ? spec.text : undefined,
  });
});

registerEntity('trigger.reveal', (scene, spec) => {
  return new StoryTrigger(scene, spec.x, spec.y, {
    kind: 'reveal',
    text: typeof spec.text === 'string' ? spec.text : undefined,
  });
});
