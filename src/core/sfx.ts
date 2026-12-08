import { bus } from '@/core/EventBus';

const MUTE_KEY = 'decodify.muted.v1';

export type SfxKey =
  | 'jump'
  | 'double-jump'
  | 'dash'
  | 'attack'
  | 'stomp'
  | 'coin'
  | 'hurt'
  | 'checkpoint'
  | 'lantern'
  | 'outage'
  | 'complete'
  | 'npc'
  | 'guardian'
  | 'resonate';

export type AmbienceMode =
  | 'lanternfall'
  | 'whispering_woods'
  | 'old_railway'
  | 'mossbell'
  | 'rootdeep'
  | 'heart_of_forest'
  | 'outage'
  | null;

/**
 * Zero-dependency Web Audio synthesizer for Decodify: The Hollow Lantern.
 */
class SoundController {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientNodes: { osc: OscillatorNode; gain: GainNode } | null = null;
  private currentAmbience: AmbienceMode = null;

  constructor() {
    try {
      if (typeof localStorage !== 'undefined') {
        this.muted = localStorage.getItem(MUTE_KEY) === '1';
      }
    } catch {
      this.muted = false;
    }
  }

  get isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
      }
    } catch {
      // ignore storage errors
    }
    if (this.ambientNodes && this.ctx) {
      this.ambientNodes.gain.gain.setTargetAtTime(
        this.muted ? 0 : 0.026,
        this.ctx.currentTime,
        0.08,
      );
    }
    bus.emit('audio:muted', { muted: this.muted });
    return this.muted;
  }

  setAmbience(mode: AmbienceMode): void {
    if (this.currentAmbience === mode) return;
    this.currentAmbience = mode;

    if (this.ambientNodes) {
      try {
        this.ambientNodes.osc.stop();
        this.ambientNodes.osc.disconnect();
        this.ambientNodes.gain.disconnect();
      } catch {
        // ignore
      }
      this.ambientNodes = null;
    }

    if (!mode || !this.ctx || this.ctx.state !== 'running') return;

    const freqMap: Record<Exclude<AmbienceMode, null>, number> = {
      lanternfall: 146.8,
      whispering_woods: 110.0,
      old_railway: 98.0,
      mossbell: 164.8,
      rootdeep: 65.4,
      heart_of_forest: 130.8,
      outage: 73.4,
    };

    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = mode === 'rootdeep' || mode === 'outage' ? 'sawtooth' : mode === 'old_railway' ? 'triangle' : 'sine';
      osc.frequency.value = freqMap[mode];
      filter.type = 'lowpass';
      filter.frequency.value = mode === 'outage' || mode === 'rootdeep' ? 170 : 310;
      gain.gain.value = this.muted ? 0 : 0.024;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      this.ambientNodes = { osc, gain };
    } catch {
      // ignore audio failures
    }
  }

  play(key: SfxKey): void {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    switch (key) {
      case 'jump':
        this.tone(now, 'triangle', 260, 440, 0.11, 0.09);
        break;
      case 'double-jump':
        this.tone(now, 'sine', 380, 680, 0.13, 0.09);
        break;
      case 'dash':
        this.tone(now, 'sawtooth', 320, 120, 0.12, 0.07);
        break;
      case 'attack':
        this.tone(now, 'square', 520, 210, 0.09, 0.06);
        break;
      case 'stomp':
        this.tone(now, 'triangle', 220, 95, 0.14, 0.11);
        break;
      case 'coin':
        this.tone(now, 'sine', 660, 990, 0.11, 0.08);
        break;
      case 'hurt':
        this.tone(now, 'sawtooth', 190, 85, 0.18, 0.1);
        break;
      case 'checkpoint':
        this.tone(now, 'sine', 440, 554, 0.18, 0.09);
        this.tone(now + 0.1, 'sine', 554, 659, 0.24, 0.09);
        break;
      case 'lantern':
        this.tone(now, 'sine', 520, 780, 0.22, 0.08);
        break;
      case 'outage':
        this.tone(now, 'sawtooth', 165, 52, 0.55, 0.12);
        this.tone(now + 0.08, 'sine', 110, 48, 0.65, 0.09);
        break;
      case 'guardian':
        this.tone(now, 'sawtooth', 95, 58, 0.42, 0.11);
        this.tone(now + 0.06, 'triangle', 140, 82, 0.4, 0.08);
        break;
      case 'resonate':
        this.tone(now, 'sine', 392, 587, 0.28, 0.1);
        this.tone(now + 0.12, 'sine', 587, 784, 0.35, 0.1);
        break;
      case 'complete':
        this.tone(now, 'triangle', 440, 554, 0.14, 0.09);
        this.tone(now + 0.12, 'triangle', 554, 659, 0.16, 0.09);
        this.tone(now + 0.24, 'triangle', 659, 880, 0.28, 0.1);
        break;
      case 'npc':
        this.tone(now, 'sine', 340, 420, 0.07, 0.05);
        break;
    }
  }

  private tone(
    start: number,
    type: OscillatorType,
    fromHz: number,
    toHz: number,
    duration: number,
    peakGain: number,
  ): void {
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(fromHz, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), start + duration);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(peakGain, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    } catch {
      // ignore
    }
  }
}

export const sfx = new SoundController();
