# Decodify: The Hollow Lantern

**Decodify: The Hollow Lantern** is a complete 2D Phaser 3 + TypeScript action-platformer built for the **Decode December: Online Preliminary Hackathon**. Play as **Finn**, an apprentice lantern keeper in **Lumeria**, across a **12-chapter Story Campaign across all 6 Regions** (from Lanternfall to the Heart of the Forest) or test your reflexes in **Endless Run — Survival Mode**.

## Quickstart

Requires **Node 22.12+ LTS** (`node -v`).

```bash
npm install
npm run dev
```

Open the printed URL to reach the **Main Menu**, choose **Campaign — Full Story** or **Endless Run — Survival**, and play. On Campaign Chapter Select, press **`U`** to unlock all 6 chapters immediately (judge shortcut).

## What We Built (Change Summary)

### Main Menu & Three Game Modes (Campaign · Endless Run · Free Roam)
- **Main Menu (`src/scenes/BootScene.ts`):** Preserves the required **`DECODIFY`** identity and lets players pick between **Campaign — Full Story (12 Chapters)**, **Endless Run — Survival**, and **Free Roam — Non-Story Exploration** with keyboard (`↑`/`↓` + `Enter`) or mouse.
- **Endless Run — Survival (`src/systems/EndlessGenerator.ts`, `SaveManager.ts`):** Procedurally generates validated, escalating waves across all 6 Lumeria themes with increasing Bramble Stalkers, Forest Wisps, moving platforms, springs, and briars. Tracks wave reached, survival timer, and persistent all-time high scores (`localStorage`).

### Complete 12-Chapter Story Campaign Across 6 Regions (`1-1` through `6-2`)
1. **`1-1` — Lanternfall: The Last Light:** Lantern Hall start with **Elowen**, central lantern outage cinematic trigger, shadowy town escape, hidden Hearth Ember alcove, Lantern Shrine checkpoint, Bramble Stalker, and **Pip** tending a broken boundary lamp.
2. **`1-2` — Whispering Woods: Into the Canopy:** Misty forest platforming, bounce mushrooms, moving platforms, **Pip** guidance, Bramble Stalkers, hidden canopy ember, **Elowen's carved tree clue**, and Old Railway reveal.
3. **`1-3` — The Old Railway: Beneath the Tracks:** **Professor Brindle's** workshop, rusted moving railway platforms, **Forest Wisps**, Bramble Stalkers, Lantern Shrine, and Pip's discovery of creatures repairing relays.
4. **`1-4` — Mossbell Village: Beyond the Lights:** Rooftop paths, **Mira** encounter, **Captain Rowan** Lantern Guard confrontation, and the **Ancient Shrine Mural** depicting the Folk and creatures beneath the Hollow King.
5. **`1-5` — The Rootdeep: Buried Truth:** Deep underground root caverns, moving platforms, Wisps & Stalkers, and **Elowen's Journal** revealing that the lantern network drains the Hollow King.
6. **`1-6` — Heart of the Forest: The Hollow King:** Rescue **Elowen**, survive the **Hollow King's** telegraphed root-shock waves, and calm it using **3 Lantern Pulses (`E`)** instead of killing it — unlocking **Rowan & his sister's reunion** and the **Lumeria Reunited** coexistence epilogue.

### Custom Mechanics, Cast, Audio & Optional AI
- **Movement, Dash & Combat (`FinnPlayer.ts`, `InputManager.ts`, `movement.ts`):** Coyote time, jump buffer, variable jump, **double jump**, **double-tap `A`/`D` or `←`/`→` (+ `Shift`) dash** with wall-stop and regenerating HUD energy bar, and **`J`/`X` melee lantern swipe** (hit-once per swing).
- **Original Enemies & Guardian (`BrambleStalker.ts`, `ForestWisp.ts`, `HollowGuardian.ts`):** Ground stalker with cyan anticipation lunge, aerial sine-bobbing wisp, and non-lethal Hollow King resonance encounter with HUD Resonance bar.
- **Checkpoints, Healing & Dialogue (`Checkpoint.ts`, `EmberPickup.ts`, `Npc.ts`, `HudScene.ts`):** Lantern Shrines with safe respawn + anti-farm tracking, capped Hearth Ember healing, `E` lantern pulse & `[E]` HUD dialogue box.
- **Original Procedural Art & Zero-Dependency Audio (`textures.ts`, `background.ts`, `sfx.ts`):** Custom Canvas 2D pixel art for the full cast (Finn, Elowen, Pip, Brindle, Mira, Rowan, Rowan's Sister, Hollow King, Stalker, Wisp) + 6 Lumeria themes + Web Audio synthesized SFX and regional ambiences with persisted `M` mute toggle.
- **Optional AI Pip Hints (`src/ai/pipHints.ts`):** Non-blocking contextual Pip hints after repeated deaths using `src/ai/client.ts` (`/llm/v1`), with instant authored offline fallback.

## Controls

| Action | Keys |
| :--- | :--- |
| Main Menu / Chapter Select | `↑` `↓` `←` `→` + `Enter` (or mouse) |
| Move | `A` / `D` or `←` / `→` |
| Jump / Double Jump | `Space`, `W`, `Z`, or `↑` |
| Dash | Double-tap `A`/`D` or `←`/`→` (or `Shift`) |
| Melee Lantern Swipe | `J` or `X` |
| Talk to NPC / Lantern Pulse (Calm Hollow King) | `E` |
| Mute / Unmute Audio | `M` |
| Pause | `Esc` or `P` |
| Restart Chapter / Endless Run | `R` |
| Unlock All 6 Chapters (Chapter Select) | `U` |
| Live Physics Tuning Panel | `~` (backtick) |
| Erase Saved Progress (Main Menu) | `R` twice |

## Scripts & Verification

```bash
npm run check      # Identity check, secret scan, validate, typecheck, unit tests, build
npm run validate   # Validate all 6 campaign level JSONs
npm run typecheck  # Strict TypeScript check
npm test           # Vitest unit tests (save, validator, registry, math, movement/dash, endless)
npm run build      # Production Vite bundle in dist/
npm run test:e2e   # Playwright smoke tests (`npx playwright install chromium` once)
```

## Asset & Audio Credits

All sprites, tiles, backgrounds, and Web Audio sound effects are **100% original procedural code** authored inside `src/core/textures.ts`, `src/core/background.ts`, and `src/core/sfx.ts` with zero third-party copyrighted assets.
