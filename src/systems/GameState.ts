import { bus } from '@/core/EventBus';
import type { GameMode } from '@/types';

export interface ActiveCheckpoint {
  levelId: string;
  id?: string;
  x: number;
  y: number;
}

class GameState {
  mode: GameMode = 'campaign';
  maxLives = 3;
  lives = 3;
  coins = 0;
  score = 0;
  levelCoins = 0;
  currentLevelId = '';

  endlessWave = 1;
  endlessStartMs = 0;
  freeRoamZone = 1;

  activeCheckpoint: ActiveCheckpoint | null = null;
  outageActive = false;
  deathCountInLevel = 0;

  private collectedIds = new Set<string>();

  startRun(levelId: string, mode: GameMode = 'campaign'): void {
    this.mode = mode;
    this.lives = this.maxLives;
    this.coins = 0;
    this.score = 0;
    this.endlessWave = 1;
    this.endlessStartMs = Date.now();
    this.freeRoamZone = 1;
    this.startLevel(levelId);
  }

  startEndless(): void {
    this.startRun('endless-1', 'endless');
  }

  startFreeRoam(zone = 1): void {
    this.startRun(`freeroam-${zone}`, 'freeroam');
    this.freeRoamZone = zone;
  }

  advanceEndlessWave(): number {
    this.endlessWave += 1;
    this.levelCoins = 0;
    this.activeCheckpoint = null;
    this.collectedIds.clear();
    if (this.endlessWave % 2 === 1) {
      this.heal(1);
    }
    return this.endlessWave;
  }

  advanceFreeRoamZone(): number {
    this.freeRoamZone += 1;
    this.levelCoins = 0;
    this.activeCheckpoint = null;
    this.collectedIds.clear();
    this.lives = this.maxLives;
    return this.freeRoamZone;
  }

  get endlessElapsedSec(): number {
    if (this.endlessStartMs <= 0) return 0;
    return Math.max(0, Math.floor((Date.now() - this.endlessStartMs) / 1000));
  }

  startLevel(levelId: string): void {
    const switching = this.currentLevelId !== levelId;
    this.currentLevelId = levelId;
    if (switching) {
      this.levelCoins = 0;
      this.activeCheckpoint = null;
      this.collectedIds.clear();
      this.outageActive = false;
      this.deathCountInLevel = 0;
    }
  }

  resetLevelState(levelId: string): void {
    this.currentLevelId = levelId;
    this.levelCoins = 0;
    this.activeCheckpoint = null;
    this.collectedIds.clear();
    this.outageActive = false;
    this.deathCountInLevel = 0;
  }

  hasCollected(key: string): boolean {
    return this.collectedIds.has(key);
  }

  markCollected(key: string): boolean {
    if (this.collectedIds.has(key)) return false;
    this.collectedIds.add(key);
    return true;
  }

  setCheckpoint(levelId: string, x: number, y: number, id?: string): boolean {
    if (
      this.activeCheckpoint &&
      this.activeCheckpoint.levelId === levelId &&
      Math.hypot(this.activeCheckpoint.x - x, this.activeCheckpoint.y - y) < 8
    ) {
      return false;
    }
    this.activeCheckpoint = { levelId, id, x, y };
    bus.emit('checkpoint:activated', { levelId, id, x, y });
    return true;
  }

  checkpointFor(levelId: string): ActiveCheckpoint | null {
    if (this.activeCheckpoint?.levelId === levelId) return this.activeCheckpoint;
    return null;
  }

  setOutage(active: boolean): void {
    if (this.outageActive === active) return;
    this.outageActive = active;
    bus.emit('outage:changed', { active });
  }

  addCoin(): void {
    this.coins += 1;
    this.levelCoins += 1;
    this.addScore(10);
    bus.emit('coins:changed', { coins: this.coins });
  }

  addScore(points: number): void {
    this.score += points;
    bus.emit('score:changed', { score: this.score });
  }

  heal(amount = 1): boolean {
    if (this.lives >= this.maxLives) return false;
    this.lives = Math.min(this.maxLives, this.lives + Math.max(1, amount));
    bus.emit('lives:changed', { lives: this.lives, maxLives: this.maxLives });
    return true;
  }

  loseLife(): boolean {
    this.lives = Math.max(0, this.lives - 1);
    this.deathCountInLevel += 1;
    bus.emit('lives:changed', { lives: this.lives, maxLives: this.maxLives });
    return this.lives > 0;
  }

  reset(): void {
    this.mode = 'campaign';
    this.lives = this.maxLives;
    this.coins = 0;
    this.score = 0;
    this.levelCoins = 0;
    this.currentLevelId = '';
    this.endlessWave = 1;
    this.endlessStartMs = 0;
    this.freeRoamZone = 1;
    this.activeCheckpoint = null;
    this.collectedIds.clear();
    this.outageActive = false;
    this.deathCountInLevel = 0;
  }
}

export const gameState = new GameState();
