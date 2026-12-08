import Phaser from 'phaser';
import { seededRandom } from '@/utils/math';

/**
 * Procedural pixel-art textures for the full Decodify: The Hollow Lantern campaign.
 */
export const TEX = {
  hero: 'hero',
  finn: 'finn-sheet',
  walker: 'walker',
  stalker: 'enemy-stalker',
  wisp: 'enemy-wisp',
  hollowKing: 'boss-hollow-king',
  npc: 'npc',
  elowen: 'npc-elowen',
  pip: 'npc-pip',
  brindle: 'npc-brindle',
  mira: 'npc-mira',
  rowan: 'npc-rowan',
  sister: 'npc-sister',
  clue: 'npc-clue',
  mural: 'npc-mural',
  journal: 'npc-journal',
  coin: 'coin',
  ember: 'pickup-ember',
  checkpoint: 'checkpoint-lantern',
  goal: 'goal',
  spring: 'spring',
  spike: 'spike',
  platform: 'platform',
  particle: 'particle',
  tileGrass: 'tile-grass',
  tileDirt: 'tile-dirt',
  tileOneway: 'tile-oneway',
} as const;

export const HERO_FRAME_SIZE = 32;
export const HERO_FRAME_COUNT = 8;

type Ctx = CanvasRenderingContext2D;

function makeCanvas(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  draw: (ctx: Ctx) => void,
): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  texture.refresh();
}

function makeSpriteSheet(
  scene: Phaser.Scene,
  key: string,
  frameWidth: number,
  frameHeight: number,
  frameCount: number,
  drawFrame: (ctx: Ctx, frameIndex: number, ox: number) => void,
): void {
  if (scene.textures.exists(key)) return;
  const totalWidth = frameWidth * frameCount;
  const texture = scene.textures.createCanvas(key, totalWidth, frameHeight);
  if (!texture) return;
  const ctx = texture.getContext();
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < frameCount; i++) {
    drawFrame(ctx, i, i * frameWidth);
  }
  texture.refresh();
  for (let i = 0; i < frameCount; i++) {
    texture.add(i, 0, i * frameWidth, 0, frameWidth, frameHeight);
  }
}

function circle(ctx: Ctx, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.closePath();
}

/* ------------------------------------------------------------------ tiles */

function drawDirt(ctx: Ctx): void {
  ctx.fillStyle = '#2d2633';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = '#241e2a';
  ctx.fillRect(0, 20, 32, 12);
  ctx.fillStyle = 'rgba(255, 224, 150, 0.06)';
  ctx.fillRect(2, 6, 12, 2);
  ctx.fillRect(18, 16, 10, 2);

  const rand = seededRandom(11);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3c3345' : '#1b1620';
    ctx.fillRect(Math.floor(rand() * 28) + 2, Math.floor(rand() * 28) + 2, 3, 2);
  }
}

function drawGrass(ctx: Ctx): void {
  drawDirt(ctx);
  ctx.fillStyle = '#2f6a57';
  ctx.fillRect(0, 0, 32, 7);
  ctx.fillStyle = '#479476';
  ctx.fillRect(0, 0, 32, 3);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(6, 2, 2, 2);
  ctx.fillRect(22, 3, 2, 1);
  ctx.fillStyle = '#275949';
  for (let x = 2; x < 30; x += 6) {
    ctx.fillRect(x, 7, 3, 2 + ((x / 6) % 2));
  }
}

function drawOneway(ctx: Ctx): void {
  ctx.fillStyle = '#5c3f2e';
  ctx.fillRect(0, 0, 32, 10);
  ctx.fillStyle = '#7e5940';
  ctx.fillRect(0, 0, 32, 3);
  ctx.fillStyle = '#3d281c';
  ctx.fillRect(0, 8, 32, 2);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(3, 4, 2, 2);
  ctx.fillRect(27, 4, 2, 2);
}

function drawPlatform(ctx: Ctx): void {
  ctx.fillStyle = '#382a2e';
  ctx.fillRect(0, 2, 96, 18);
  ctx.fillStyle = '#6b4f3b';
  ctx.fillRect(2, 2, 92, 6);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(8, 10, 8, 4);
  ctx.fillRect(44, 10, 8, 4);
  ctx.fillRect(80, 10, 8, 4);
}

/* ---------------------------------------------------------------- hazards */

function drawSpike(ctx: Ctx): void {
  const peaks = [5, 16, 27];
  for (const px of peaks) {
    ctx.fillStyle = '#1b1424';
    ctx.beginPath();
    ctx.moveTo(px - 6, 32);
    ctx.lineTo(px, 12);
    ctx.lineTo(px + 6, 32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9b4d7c';
    ctx.beginPath();
    ctx.moveTo(px - 3, 32);
    ctx.lineTo(px, 16);
    ctx.lineTo(px + 3, 32);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f2b8d8';
    ctx.fillRect(px - 1, 15, 2, 4);
  }
}

function drawSpring(ctx: Ctx): void {
  ctx.fillStyle = '#2d4739';
  ctx.fillRect(11, 18, 10, 14);
  ctx.fillStyle = '#6c4ca6';
  ctx.beginPath();
  ctx.ellipse(16, 16, 14, 9, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b992ff';
  ctx.fillRect(4, 14, 24, 4);
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(9, 10, 3, 3);
  ctx.fillRect(19, 9, 4, 3);
}

/* ---------------------------------------------------------- collectibles */

function drawCoin(ctx: Ctx): void {
  ctx.fillStyle = 'rgba(255, 209, 102, 0.25)';
  circle(ctx, 12, 12, 10);
  ctx.fill();
  ctx.fillStyle = '#e09f3e';
  ctx.beginPath();
  ctx.moveTo(12, 3);
  ctx.lineTo(19, 12);
  ctx.lineTo(12, 21);
  ctx.lineTo(5, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.moveTo(12, 6);
  ctx.lineTo(15, 12);
  ctx.lineTo(12, 18);
  ctx.lineTo(9, 12);
  ctx.closePath();
  ctx.fill();
}

function drawEmber(ctx: Ctx): void {
  ctx.fillStyle = 'rgba(255, 140, 90, 0.28)';
  circle(ctx, 12, 12, 10);
  ctx.fill();
  ctx.fillStyle = '#ff6b6b';
  circle(ctx, 12, 13, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  circle(ctx, 12, 12, 3.5);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(11, 9, 2, 2);
}

function drawGoal(ctx: Ctx): void {
  ctx.fillStyle = '#2a2433';
  ctx.fillRect(13, 24, 6, 72);
  ctx.fillStyle = '#473e54';
  ctx.fillRect(9, 88, 14, 8);
  ctx.fillRect(8, 22, 18, 4);
  ctx.fillStyle = 'rgba(255, 209, 102, 0.28)';
  circle(ctx, 16, 16, 15);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(10, 8, 12, 14);
  ctx.fillStyle = '#fff7d6';
  ctx.fillRect(13, 11, 6, 8);
  ctx.fillStyle = '#1b1624';
  ctx.fillRect(9, 6, 14, 3);
}

function drawCheckpointFrame(ctx: Ctx, frame: number, ox: number): void {
  if (frame === 1) {
    ctx.fillStyle = 'rgba(255, 209, 102, 0.32)';
    circle(ctx, ox + 16, 14, 14);
    ctx.fill();
  }
  ctx.fillStyle = '#3b3747';
  ctx.fillRect(ox + 9, 24, 14, 8);
  ctx.fillRect(ox + 12, 16, 8, 10);
  ctx.fillStyle = '#555066';
  ctx.fillRect(ox + 8, 7, 16, 4);
  ctx.fillStyle = frame === 1 ? '#ffd166' : '#232636';
  ctx.fillRect(ox + 11, 11, 10, 7);
  if (frame === 1) {
    ctx.fillStyle = '#fff9db';
    ctx.fillRect(ox + 14, 13, 4, 4);
  }
}

/* ------------------------------------------------------------- characters */

function drawFinnFrame(ctx: Ctx, frame: number, ox: number): void {
  const bob = frame === 1 || frame === 3 ? -1 : frame === 5 ? -2 : 0;
  const stride = frame === 1 ? -2 : frame === 3 ? 2 : frame === 2 ? -1 : frame === 4 ? 1 : 0;
  const hurt = frame === 7;

  ctx.fillStyle = '#3b261d';
  ctx.fillRect(ox + 11 + stride, 25 + bob, 4, 4);
  ctx.fillRect(ox + 17 - stride, 25 + bob, 4, 4);

  ctx.fillStyle = hurt ? '#ff8a8a' : '#1d5b63';
  ctx.fillRect(ox + 9, 14 + bob, 14, 12);
  ctx.fillStyle = hurt ? '#ffb8b8' : '#2a7d84';
  ctx.fillRect(ox + 10, 14 + bob, 11, 9);

  ctx.fillStyle = '#d97b43';
  ctx.fillRect(ox + 10, 13 + bob, 12, 3);
  ctx.fillRect(ox + 8, 15 + bob, 4, 4);

  ctx.fillStyle = '#f2d0b6';
  ctx.fillRect(ox + 11, 6 + bob, 10, 7);
  ctx.fillStyle = '#1b1d2b';
  ctx.fillRect(ox + 10, 4 + bob, 12, 4);
  ctx.fillRect(ox + 9, 6 + bob, 3, 4);
  ctx.fillStyle = '#111622';
  ctx.fillRect(ox + 18, 9 + bob, 2, 2);

  ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
  circle(ctx, ox + 25, 19 + bob, 5);
  ctx.fill();
  ctx.fillStyle = '#2d2433';
  ctx.fillRect(ox + 23, 15 + bob, 4, 2);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(ox + 23, 17 + bob, 4, 5);
  ctx.fillStyle = '#fff9db';
  ctx.fillRect(ox + 24, 18 + bob, 2, 3);
}

function drawWalkerFrame(ctx: Ctx, frame: number, ox: number): void {
  const step = frame === 0 ? 0 : 2;
  ctx.fillStyle = '#3b2447';
  ctx.fillRect(ox + 5, 10, 22, 16);
  ctx.fillStyle = '#5e3b73';
  ctx.fillRect(ox + 7, 12, 18, 10);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(ox + 9, 15, 3, 3);
  ctx.fillRect(ox + 16, 15, 3, 3);
  ctx.fillStyle = '#24142d';
  ctx.fillRect(ox + 7 + step, 26, 6, 4);
  ctx.fillRect(ox + 18 - step, 26, 6, 4);
}

function drawStalkerFrame(ctx: Ctx, frame: number, ox: number): void {
  const hop = frame === 1 ? -2 : 0;
  ctx.fillStyle = '#2b1e2e';
  ctx.fillRect(ox + 7, 4 + hop, 3, 7);
  ctx.fillRect(ox + 22, 4 + hop, 3, 7);
  ctx.fillRect(ox + 5, 6 + hop, 3, 3);
  ctx.fillRect(ox + 24, 6 + hop, 3, 3);

  ctx.fillStyle = '#1f2e2b';
  ctx.fillRect(ox + 6, 10 + hop, 20, 16);
  ctx.fillStyle = '#2f4a43';
  ctx.fillRect(ox + 8, 12 + hop, 16, 11);

  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(ox + 10, 15 + hop, 3, 3);
  ctx.fillRect(ox + 19, 15 + hop, 3, 3);

  ctx.fillStyle = '#141f1c';
  ctx.fillRect(ox + 8, 26, 5, 5);
  ctx.fillRect(ox + 19, 26, 5, 5);
}

function drawWispFrame(ctx: Ctx, frame: number, ox: number): void {
  const bob = frame === 1 ? -2 : 1;
  ctx.fillStyle = 'rgba(154, 108, 255, 0.25)';
  circle(ctx, ox + 16, 16 + bob, 12);
  ctx.fill();
  ctx.fillStyle = '#6c4ca6';
  circle(ctx, ox + 16, 15 + bob, 8);
  ctx.fill();
  ctx.fillStyle = '#c4a7ff';
  circle(ctx, ox + 16, 14 + bob, 5);
  ctx.fill();
  ctx.fillStyle = '#141024';
  ctx.fillRect(ox + 13, 13 + bob, 2, 3);
  ctx.fillRect(ox + 18, 13 + bob, 2, 3);
  // Wispy tail
  ctx.fillStyle = '#8b6ad6';
  ctx.fillRect(ox + 13, 22 + bob, 6, 5);
  ctx.fillRect(ox + 15, 26 + bob, 2, 4);
}

function drawHollowKingFrame(ctx: Ctx, frame: number, ox: number): void {
  // Ancient stag-antlered forest guardian (64x64)
  const breath = frame === 1 ? -2 : 0;

  // Soft sanctuary aura
  ctx.fillStyle = 'rgba(126, 242, 208, 0.14)';
  circle(ctx, ox + 32, 34 + breath, 28);
  ctx.fill();

  // Giant root antlers
  ctx.fillStyle = '#3d2c24';
  ctx.fillRect(ox + 12, 4 + breath, 5, 18);
  ctx.fillRect(ox + 47, 4 + breath, 5, 18);
  ctx.fillRect(ox + 6, 8 + breath, 8, 4);
  ctx.fillRect(ox + 50, 8 + breath, 8, 4);
  ctx.fillRect(ox + 16, 16 + breath, 8, 4);
  ctx.fillRect(ox + 40, 16 + breath, 8, 4);
  // Glowing golden moss tips on antlers
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(ox + 6, 6 + breath, 3, 3);
  ctx.fillRect(ox + 55, 6 + breath, 3, 3);

  // Ancient cloak of bark & moss
  ctx.fillStyle = '#1f332c';
  ctx.fillRect(ox + 14, 24 + breath, 36, 36);
  ctx.fillStyle = '#2d4d41';
  ctx.fillRect(ox + 18, 26 + breath, 28, 30);

  // Mask-like ancient face + sad glowing eyes
  ctx.fillStyle = '#d9d0c1';
  ctx.fillRect(ox + 22, 16 + breath, 20, 14);
  ctx.fillStyle = '#141f1c';
  ctx.fillRect(ox + 25, 21 + breath, 4, 4);
  ctx.fillRect(ox + 35, 21 + breath, 4, 4);
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(ox + 26, 22 + breath, 2, 2);
  ctx.fillRect(ox + 36, 22 + breath, 2, 2);

  // Glowing heart core
  ctx.fillStyle = '#ffd166';
  circle(ctx, ox + 32, 40 + breath, 5);
  ctx.fill();
  ctx.fillStyle = '#fff9db';
  circle(ctx, ox + 32, 40 + breath, 2.5);
  ctx.fill();
}

function drawElowen(ctx: Ctx): void {
  ctx.fillStyle = '#2a384c';
  ctx.fillRect(8, 12, 14, 18);
  ctx.fillStyle = '#40536e';
  ctx.fillRect(10, 13, 10, 15);
  ctx.fillStyle = '#f0d3bc';
  ctx.fillRect(11, 5, 8, 7);
  ctx.fillStyle = '#d9e2ec';
  ctx.fillRect(9, 3, 12, 4);
  ctx.fillRect(9, 6, 2, 5);
  ctx.fillStyle = '#1a2230';
  ctx.fillRect(16, 8, 2, 2);
  ctx.fillStyle = '#6b4c35';
  ctx.fillRect(24, 7, 2, 23);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(23, 6, 5, 6);
  ctx.fillStyle = '#fff9db';
  ctx.fillRect(24, 8, 3, 3);
}

function drawPip(ctx: Ctx): void {
  ctx.fillStyle = '#2f6e52';
  ctx.fillRect(6, 10, 5, 4);
  ctx.fillRect(21, 10, 5, 4);
  ctx.fillStyle = '#3b8c66';
  ctx.fillRect(9, 13, 14, 14);
  ctx.fillStyle = '#57b585';
  ctx.fillRect(11, 14, 10, 10);
  ctx.fillStyle = '#162620';
  ctx.fillRect(11, 15, 10, 6);
  ctx.fillStyle = '#fff3b0';
  ctx.fillRect(12, 16, 3, 3);
  ctx.fillRect(17, 16, 3, 3);
  ctx.fillStyle = '#1e3b2e';
  ctx.fillRect(11, 27, 3, 3);
  ctx.fillRect(18, 27, 3, 3);
}

function drawBrindle(ctx: Ctx): void {
  // Rounded inventor with brass goggles & oversized pack
  ctx.fillStyle = '#6b4c35';
  ctx.fillRect(5, 12, 6, 14); // pack
  ctx.fillStyle = '#4a3b52';
  ctx.fillRect(9, 13, 16, 15);
  ctx.fillStyle = '#e8c4a8';
  ctx.fillRect(11, 6, 11, 7);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(10, 4, 13, 3); // messy white hair
  // Brass goggles
  ctx.fillStyle = '#f2a65a';
  ctx.fillRect(12, 8, 4, 3);
  ctx.fillRect(17, 8, 4, 3);
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(13, 9, 2, 1);
  ctx.fillRect(18, 9, 2, 1);
}

function drawMira(ctx: Ctx): void {
  // Independent Mossbell herbalist explorer
  ctx.fillStyle = '#3b6b4c';
  ctx.fillRect(9, 13, 14, 15);
  ctx.fillStyle = '#8f5d38';
  ctx.fillRect(19, 17, 5, 7); // herb satchel
  ctx.fillStyle = '#f0ccb0';
  ctx.fillRect(11, 6, 10, 7);
  ctx.fillStyle = '#4a2b1d';
  ctx.fillRect(10, 4, 12, 4);
  ctx.fillRect(9, 6, 2, 7);
  ctx.fillStyle = '#1b1d2b';
  ctx.fillRect(17, 9, 2, 2);
}

function drawRowan(ctx: Ctx): void {
  // Upright Lantern Guard Captain with spear & insignia
  ctx.fillStyle = '#2d3b52';
  ctx.fillRect(8, 12, 14, 17);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(13, 15, 4, 4); // guard insignia
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(10, 4, 10, 7); // helmet
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(12, 8, 7, 2);
  // Spear
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(24, 4, 2, 26);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(23, 2, 4, 5);
}

function drawSister(ctx: Ctx): void {
  // Rowan's sister in forest-dweller leaf cloak
  ctx.fillStyle = '#2f6a57';
  ctx.fillRect(9, 13, 14, 16);
  ctx.fillStyle = '#f0ccb0';
  ctx.fillRect(11, 6, 10, 7);
  ctx.fillStyle = '#3b2418';
  ctx.fillRect(10, 4, 12, 4);
  ctx.fillStyle = '#a8f0c6';
  ctx.fillRect(10, 14, 12, 3);
}

function drawClue(ctx: Ctx): void {
  ctx.fillStyle = '#3d2a22';
  ctx.fillRect(8, 4, 16, 28);
  ctx.fillStyle = '#573c30';
  ctx.fillRect(10, 6, 12, 24);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(13, 11, 6, 2);
  ctx.fillRect(15, 13, 2, 7);
  ctx.fillRect(12, 18, 8, 2);
}

function drawMural(ctx: Ctx): void {
  // Ancient Mossbell shrine stone mural
  ctx.fillStyle = '#474252';
  ctx.fillRect(4, 2, 24, 30);
  ctx.fillStyle = '#2d2a36';
  ctx.fillRect(6, 4, 20, 26);
  // Painted golden tree & figures
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(15, 8, 2, 14);
  ctx.fillRect(10, 8, 12, 3);
  ctx.fillStyle = '#7ef2d0';
  ctx.fillRect(9, 20, 4, 5);
  ctx.fillRect(19, 20, 4, 5);
}

function drawJournal(ctx: Ctx): void {
  // Elowen's glowing leather journal on a root pedestal
  ctx.fillStyle = 'rgba(255, 209, 102, 0.28)';
  circle(ctx, 16, 16, 12);
  ctx.fill();
  ctx.fillStyle = '#5c3324';
  ctx.fillRect(8, 11, 16, 12);
  ctx.fillStyle = '#fff3b0';
  ctx.fillRect(10, 13, 12, 8);
  ctx.fillStyle = '#d97b43';
  ctx.fillRect(15, 11, 2, 12);
}

/* ----------------------------------------------------------------- entry */

export function createGameTextures(scene: Phaser.Scene): void {
  makeCanvas(scene, TEX.tileDirt, 32, 32, drawDirt);
  makeCanvas(scene, TEX.tileGrass, 32, 32, drawGrass);
  makeCanvas(scene, TEX.tileOneway, 32, 32, drawOneway);
  makeCanvas(scene, TEX.platform, 96, 24, drawPlatform);
  makeCanvas(scene, TEX.spike, 32, 32, drawSpike);
  makeCanvas(scene, TEX.spring, 32, 32, drawSpring);
  makeCanvas(scene, TEX.coin, 24, 24, drawCoin);
  makeCanvas(scene, TEX.ember, 24, 24, drawEmber);
  makeCanvas(scene, TEX.goal, 32, 96, drawGoal);
  makeCanvas(scene, TEX.npc, 32, 32, drawElowen);
  makeCanvas(scene, TEX.elowen, 32, 32, drawElowen);
  makeCanvas(scene, TEX.pip, 32, 32, drawPip);
  makeCanvas(scene, TEX.brindle, 32, 32, drawBrindle);
  makeCanvas(scene, TEX.mira, 32, 32, drawMira);
  makeCanvas(scene, TEX.rowan, 32, 32, drawRowan);
  makeCanvas(scene, TEX.sister, 32, 32, drawSister);
  makeCanvas(scene, TEX.clue, 32, 32, drawClue);
  makeCanvas(scene, TEX.mural, 32, 32, drawMural);
  makeCanvas(scene, TEX.journal, 32, 32, drawJournal);

  makeCanvas(scene, TEX.particle, 8, 8, (ctx) => {
    ctx.fillStyle = '#ffffff';
    circle(ctx, 4, 4, 3.5);
    ctx.fill();
  });

  makeSpriteSheet(scene, TEX.hero, HERO_FRAME_SIZE, HERO_FRAME_SIZE, HERO_FRAME_COUNT, drawFinnFrame);
  makeSpriteSheet(scene, TEX.finn, HERO_FRAME_SIZE, HERO_FRAME_SIZE, HERO_FRAME_COUNT, drawFinnFrame);
  makeSpriteSheet(scene, TEX.walker, 32, 32, 2, drawWalkerFrame);
  makeSpriteSheet(scene, TEX.stalker, 32, 32, 2, drawStalkerFrame);
  makeSpriteSheet(scene, TEX.wisp, 32, 32, 2, drawWispFrame);
  makeSpriteSheet(scene, TEX.hollowKing, 64, 64, 2, drawHollowKingFrame);
  makeSpriteSheet(scene, TEX.checkpoint, 32, 32, 2, drawCheckpointFrame);
}
