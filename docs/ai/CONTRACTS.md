# Decodify: The Hollow Lantern — Team Contracts (`docs/ai/CONTRACTS.md`)

> **Governing Rule:** `AGENTS.md` and this file define file ownership, shared interfaces, entity IDs, and integration gates across Lanes A, B, and C. Only **Lane A (Integrator)** merges to `main` and edits shared glue unless explicitly delegated.

## 1. Branching & File Ownership Matrix

| Lane | Branch | Owned Files / Directories | Shared Glue Rules (Coordinate with Owner) | 
| ----- | ----- | ----- | ----- | 
| **A — World & Integration** | `feat/world` | `src/levels/**`, `src/systems/LevelManager.ts`, `src/systems/SaveManager.ts`, `src/scenes/LevelSelectScene.ts`, `src/scenes/ResultScene.ts`, `docs/ai/{CONTEXT,CONTRACTS,TASKS}.md`, `docs/ai/handoffs/A.md`, `README.md` (final pass) | Sole integrator for `src/types.ts`, `src/content/index.ts`, `main` merges, and cross-lane glue | 
| **B — Gameplay** | `feat/gameplay` | `src/entities/**`, `src/content/player.ts`, `src/config/physics.ts`, `src/systems/InputManager.ts`, `src/systems/GameState.ts`, `src/scenes/GameScene.ts` (gameplay rules & HUD event hookups), `tests/unit/**`, `docs/ai/handoffs/B.md` | Owns `PLAYER_SPEC` & gameplay/HUD event hookups; never edits `src/levels/**` or `src/core/textures.ts` without A/C sign-off | 
| **C — Presentation** | `feat/presentation` | `public/assets/**`, `public/audio/**`, `ASSET_MANIFEST.md` (or `docs/ai/ASSET_MANIFEST.md`), `src/config/theme.ts`, `src/core/{textures,animations,background}.ts`, isolated presentation/audio/cinematic modules (`src/core/sfx.ts`, `src/core/cinematics.ts`), `src/scenes/BootScene.ts` (`PreloadScene`/`TitleScene`), `src/scenes/PauseScene.ts`, `src/ui/**`, `docs/ai/handoffs/C.md` | Preserves literal `'DECODIFY'` in `TitleScene`; requests `PLAYER_SPEC` / `GameScene` / `HudScene` hookups from B and `types.ts` / level texture keys from A | 

## 2. Campaign & Level Contracts (MVP: Two Playable Levels — "The First Night")

Per `A01.md`, `A02.md`, and `STORY_BIBLE.txt` §13, the 5-hour MVP consists of **two substantially reworked levels** reusing stable IDs `1-1` and `1-2` (Old Railway, Mossbell, Rootdeep, and Heart of the Forest are **POST / A05**):

| Level ID | File | Region / Title | Theme Key | MVP Beats (`A01` graybox -> `A02` story hookup) | 
| ----- | ----- | ----- | ----- | ----- | 
| `1-1` | `src/levels/world1/1-1.json` | **Lanternfall** (*The Last Light*) | `lanternfall` *(fallback `dusk`)* | 1\. Lantern Hall + Elowen farewell/tutorial, 2. Central lantern outage, 3. Shadowy town escape (fair jumps, spring/moving platform, readable hazard, safe checkpoint candidate + optional hidden reward), 4. Forest boundary: neutral creature at broken lamp before `goal` | 
| `1-2` | `src/levels/world1/1-2.json` | **Whispering Woods** (*Into the Canopy*) | `whispering_woods` *(fallback `cave`)* | 5\. Woods hazards & platforming (safe checkpoint candidate + optional hidden reward), 6. Pip encounter & cooperation, 7. Elowen's carved clue (*"If the light begins to fade, look beneath the tracks."*), 8. Old Railway teaser at `goal` | 

* **Level JSON Rule:** Keep `TileKind = 'solid' | 'oneway' | 'spike' | 'spring'` unchanged for A01. Maps must remain rectangular, tile-based, pass `npm run validate` with 0 errors, and include exactly one `goal`.

* **Graybox Rule (A01):** Only place **currently registered** entity types (`coin`, `enemy.walker`, `platform.moving`, `npc.keeper`, `goal`) in A01 JSONs; record safe checkpoint candidate tiles and B02/C02 entity coordinates in `docs/ai/handoffs/A.md`.

## 3. Entity Registry Contract (`src/content/index.ts`)

| Type Key | Target Task | Owner | JSON Payload Contract | 
| ----- | ----- | ----- | ----- | 
| `coin` | Built-in | Starter | `{ type: "coin", x, y }` *(re-skinned as lantern fragments / forest tokens by C)* | 
| `goal` | Built-in | Starter | `{ type: "goal", x, y }` | 
| `enemy.walker` | Built-in | Starter | `{ type: "enemy.walker", x, y }` | 
| `platform.moving` | Built-in | Starter | `{ type: "platform.moving", x, y, dx?, dy?, speed? }` | 
| `npc.keeper` | Built-in | Starter | `{ type: "npc.keeper", x, y, name?, lines?, texture? }` *(used in A01/A02 for Elowen, Pip, boundary creature, carved clue sign)* | 
| `enemy.stalker` *(or agreed B02 key)* | B02 | B + A | `{ type: "enemy.stalker", x, y, speed?, aggroRange? }` — original startled forest creature with telegraph, knockback, stomp & dash-kill support | 
| `checkpoint.lantern` | B03 | B + A | `{ type: "checkpoint.lantern", x, y, id?: string }` — Lantern Shrine: lights up on approach/interact, emits glow, sets respawn point in `GameState` | 
| `pickup.ember` | B03 | B + A | `{ type: "pickup.ember", x, y, heal?: number }` — restores 1 life/health (capped at `maxLives`) | 
| `trigger.outage` *(optional)* | A02 / C03 | A + C | `{ type: "trigger.outage", x, y }` — triggers central lantern extinguishing event in `1-1` | 

> **Phaser Group Contract:** All enemies **must** call `scene.groups.enemies.add(this)`. All kinematic platforms/hazards **must** join their group *before* `body.setImmovable(true)`.

## 4. Controls, Player, Combat & Physics Contract (B01–B03)

* **Approved Keybinds (Resolving `KeyZ` Conflict):**

  * **Move:** `A`/`D` or `←`/`→`

  * **Jump / Double Jump:** `Space`, `W`, `Z`, `↑` *(existing — do NOT repurpose `Z`)*

  * **Dash (B02):** Normalized double-tap `A`/`D` or `←`/`→` (fixed direction, window `<= 240 ms`), plus optional `ShiftLeft`/`ShiftRight` fallback

  * **Melee Attack (B02):** `J` or `X` (intentional input, range/cooldown, **1 hit per enemy per swing**, preserves neutral NPCs)

  * **Interact / Lantern Pulse (B03):** `E`

  * **Mute Audio (C03):** `M`

  * **System (existing):** `Esc`/`P` pause, `R` restart, `~` tuning panel, `U` unlock all (Level Select)

* **B01 Movement & State Contract (`src/entities/FinnPlayer.ts`, `src/content/player.ts`, `src/config/physics.ts`):**

  * Subclass `Player` and return it from `createPlayer()`. Override `protected override tryAirJump(): boolean` for **exactly 1 extra airborne jump** (no third jump); reset air-jump charge on `body.blocked.down`, `bounce()`, and `springBounce()`.

  * Keep `PLAYER_SPEC.body` fixed at `{ width: 16, height: 24, offsetX: 8, offsetY: 5 }` inside a `32×32` frame so physics stays independent of art/animation.

  * Expose read-only movement state for C (`movementState: 'idle' | 'run' | 'jump' | 'double-jump' | 'fall' | 'hurt'`, `onGround: boolean`, `airJumpsRemaining: number`, `direction: number`) without coupling physics to animation.

  * Add new tunables (`airJumps`, `airJumpMultiplier`, and in B02 `dashSpeed`, `dashDurationMs`, `dashEnergyMax`, `dashEnergyCost`, `dashRegenPerSec`, `attackCooldownMs`) to `TUNING` + `TUNING_META`.

* **B02 Enemy & Combat Contract (`src/entities/Enemy.ts`):**

  * Add `resistsDash = false` capability flag on `Enemy` so ordinary hostile foes die once on dash (awarding score once) while future stronger foes/mini-bosses (`B04`) opt out cleanly.

  * Dash stops cleanly on solid walls (no tunneling) and cannot trigger when dash energy `< dashEnergyCost`.

* **B03 Checkpoint & Survival Contract (`src/systems/GameState.ts`):**

  * Track active checkpoint `{ levelId, x, y }` + `collectedIds` (to prevent coin/reward farming on respawn) and `maxLives` (default `3`, healing capped).

  * On death -> respawn at latest activated checkpoint in current level, resetting velocity, dash energy/cooldown, and invulnerability cleanly; clear checkpoint on `startLevel()` / `startRun()`.

## 5. Event Bus & HUD Contract (`src/types.ts`, `src/core/EventBus.ts`, `src/scenes/HudScene.ts`)

Keep all existing `GameEvents` intact. Lane A merges these additive events into `src/types.ts` at the 1:15 gate:

```
// Additive GameEvents (A merges into src/types.ts):
'dash:changed': { energy: number; maxEnergy: number; ready: boolean };
'checkpoint:activated': { levelId: string; id?: string; x: number; y: number };
'lantern:pulse': { x: number; y: number; radius: number };
'outage:changed': { active: boolean };
'audio:muted': { muted: boolean };

```

* Every scene subscribing to `bus.on(...)` **must** unsubscribe in `this.events.once('shutdown', ...)`.

* `HudScene.ts` reads `gameState.maxLives` instead of hardcoding `3`, and displays the dash energy meter from `'dash:changed'`.

## 6. Art, Animation & Audio Asset Contract (C01–C03)

* **Lumeria Themes (`src/config/theme.ts` + `ThemeName` in `src/types.ts`):**

  * Keep `'meadow' | 'cave' | 'dusk'` working.

  * Add MVP themes: `'lanternfall'` (warm lantern gold `#ffd166`, teal, dusk blue, muted wood -> shifts cold/shadowy on outage) and `'whispering_woods'` (deep green, blue mist, mushroom violet, pale cyan accents).

* **Sprite Sheet & Image Standards (`public/assets/`, preloaded under NEW keys in `PreloadScene.preload()`, documented in `ASSET_MANIFEST`):**

  * `finn-sheet` (`assets/finn.png`): `256×32` PNG, 8 frames of `32×32` (`0 idle | 1-4 run | 5 jump | 6 fall | 7 hurt`), transparent background, feet anchored to bottom of frame, teal/deep-green cloak + scarf + visible lantern. *(Optional extended frames for dash/attack/lantern agreed with B before changing `PLAYER_SPEC.anims`.)*

  * `enemy-stalker` (`assets/enemy-stalker.png`): `64×32` (2-frame) or `128×32` (4-frame) `32×32` transparent PNG.

  * `npc-elowen`, `npc-pip` (`assets/npc-*.png`): `32×32` transparent PNGs with distinct silhouettes (Elowen: silver hair/layered cloak/staff; Pip: tiny leaf-cloak, large glowing eyes/ears).

  * `checkpoint-lantern` (`assets/checkpoint-lantern.png`): `64×32` (frame 0 unlit, frame 1 lit golden glow).

* **Audio & Cinematics Contract (`public/audio/`, `src/core/sfx.ts`, `src/core/cinematics.ts`):**

  * Audio keys: `jump`, `double-jump`, `dash`, `attack`, `stomp`, `coin`, `hurt`, `checkpoint`, `lantern`, `outage`, `music-lanternfall`, `music-woods`.

  * `playSfx(scene, key)` **must** check `scene.cache.audio.exists(key)` and no-op silently if missing.

  * Music starts only after first user gesture; `M` toggles mute persisted in `localStorage` (`decodify.muted.v1`).

  * Cinematics (outage, Pip encounter, Old Railway reveal) **must** restore player controls on all exit/restart paths and release all listeners/tweens on `shutdown`.

## 7. PR & Quality Gate Checklist

Before opening a PR to `main`:

1. `git status --short --branch` and `git diff` clean (LF line endings, scoped to assigned task only, no `.env.local` or `node_modules`).

2. `npm run validate`, `npm run typecheck`, `npm test` all pass.

3. Update only your lane handoff (`docs/ai/handoffs/<A|B|C>.md`) with verified commands, unrun tests, and exact next action.

4. At integration (`main`): A runs `npm run check` (exit 0) + browser playtest across both levels.