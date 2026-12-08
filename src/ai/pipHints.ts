import { askLines } from '@/ai/client';
import { bus } from '@/core/EventBus';

const FALLBACK_HINTS: Record<string, string[]> = {
  '1-1': [
    'Pip chirps: Double-tap A/D or press Shift to dash past startled creatures!',
    'Pip chirps: Jump once more in mid-air to reach high ledges.',
    'Pip chirps: Light the Lantern Shrine to save your path through Lanternfall.',
  ],
  '1-2': [
    'Pip chirps: Watch the Bramble Stalker glow before it lunges—dash or swipe with J/X!',
    'Pip chirps: Bounce mushrooms refill your mid-air jump.',
    'Pip chirps: Press E to pulse your lantern and speak with Pip or read carvings.',
  ],
};

let lastHintAt = 0;

/**
 * Optional C04 AI-assisted Pip contextual hint system.
 *
 * - Triggers only after repeated failures (`deaths >= 2`) with a cooldown.
 * - Shows an authored offline Pip hint immediately if no AI response arrives.
 * - Never blocks gameplay, never throws, and guards scene lifecycle cleanly.
 */
export function requestPipHint(
  levelId: string,
  levelName: string,
  deaths: number,
  isSceneActive: () => boolean,
): void {
  if (deaths < 2) return;
  const now = Date.now();
  if (now - lastHintAt < 12_000) return;
  lastHintAt = now;

  const pool = FALLBACK_HINTS[levelId] ?? FALLBACK_HINTS['1-1'];
  const fallback = pool[(deaths - 2) % pool.length];

  // Immediately deliver authored offline hint so gameplay never stalls
  bus.emit('dialogue:show', { speaker: 'Pip', text: fallback });

  // Non-blocking optional AI refresh (silently returns null if offline/unconfigured)
  void askLines(
    `You are Pip, a playful tiny forest creature companion in "Decodify: The Hollow Lantern".
Finn struggled ${deaths} times in "${levelName}".
Write 1 short encouraging gameplay hint (max 14 words) without spoiling the story or giving the exact solution.
No quotes.`,
    { temperature: 0.7 },
  ).then((lines) => {
    if (!lines || lines.length === 0 || !isSceneActive()) return;
    const candidate = lines[0].slice(0, 96).trim();
    if (candidate.length >= 8) {
      bus.emit('dialogue:show', { speaker: 'Pip', text: candidate });
    }
  });
}
