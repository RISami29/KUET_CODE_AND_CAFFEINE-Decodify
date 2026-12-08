import Phaser from 'phaser';
import { DEPTH, GAME } from '@/config/game';
import { TEX } from '@/core/textures';
import type { Theme } from '@/types';

/**
 * Atmospheric Lumeria parallax backdrop: moon/lantern haze, layered forest
 * silhouettes, mist clouds, and subtle floating fireflies/dust motes.
 */
export function createBackground(scene: Phaser.Scene, theme: Theme, widthPx: number): void {
  scene.cameras.main.setBackgroundColor(theme.sky);

  // Moon / distant lantern glow pinned to camera
  const moon = scene.add
    .graphics()
    .setScrollFactor(0)
    .setDepth(DEPTH.hills - 2);
  moon.fillStyle(theme.accent, 0.1);
  moon.fillCircle(GAME.WIDTH - 150, 108, 88);
  moon.fillStyle(theme.accent, 0.22);
  moon.fillCircle(GAME.WIDTH - 150, 108, 48);
  moon.fillStyle(0xffffff, 0.22);
  moon.fillCircle(GAME.WIDTH - 150, 108, 28);

  // Distant stars
  const stars = scene.add.graphics().setScrollFactor(0.05).setDepth(DEPTH.hills - 3);
  stars.fillStyle(0xffffff, 0.45);
  let starSeed = 17;
  for (let i = 0; i < 36; i++) {
    starSeed = (starSeed * 1103515245 + 12345) & 0x7fffffff;
    const sx = starSeed % Math.max(GAME.WIDTH, Math.floor(widthPx * 0.15 + GAME.WIDTH));
    const sy = 20 + ((starSeed >> 8) % 210);
    stars.fillRect(sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
  }

  // Far ancient tree/hill silhouettes
  const farWidth = widthPx * 0.25 + GAME.WIDTH;
  const far = scene.add.graphics().setScrollFactor(0.25).setDepth(DEPTH.hills);
  far.fillStyle(theme.hillFar, 1);
  for (let x = -80; x < farWidth + 200; x += 170) {
    far.fillEllipse(x, GAME.HEIGHT - 6, 320, 230);
    // Ancient tree trunks
    far.fillRect(x - 14, 140, 28, GAME.HEIGHT - 140);
  }

  // Near silhouettes
  const nearWidth = widthPx * 0.45 + GAME.WIDTH;
  const near = scene.add
    .graphics()
    .setScrollFactor(0.45)
    .setDepth(DEPTH.hills + 1);
  near.fillStyle(theme.hillNear, 1);
  for (let x = 40; x < nearWidth + 200; x += 220) {
    near.fillEllipse(x, GAME.HEIGHT + 18, 400, 220);
  }

  // Drifting mist
  const cloudWidth = widthPx * 0.12 + GAME.WIDTH;
  const clouds = scene.add.graphics().setScrollFactor(0.12).setDepth(DEPTH.clouds);
  clouds.fillStyle(theme.cloud, 0.35);
  let seed = 3;
  for (let x = 0; x < cloudWidth + 300; x += 250) {
    const y = 85 + ((seed = (seed * 7 + 5) % 11) / 11) * 120;
    clouds.fillEllipse(x, y, 170, 30);
    clouds.fillEllipse(x + 55, y - 10, 110, 26);
  }

  // Subtle floating fireflies / lantern motes
  if (scene.textures.exists(TEX.particle)) {
    const motes = scene.add.particles(0, 0, TEX.particle, {
      x: { min: 0, max: GAME.WIDTH },
      y: { min: 80, max: GAME.HEIGHT - 40 },
      speedY: { min: -14, max: -4 },
      speedX: { min: -10, max: 10 },
      lifespan: 4200,
      scale: { start: 0.35, end: 0 },
      alpha: { start: 0.55, end: 0 },
      frequency: 260,
      tint: theme.accent,
    });
    motes.setScrollFactor(0);
    motes.setDepth(DEPTH.clouds + 1);
  }
}
