# Decodify: The Hollow Lantern — Project Context (`docs/ai/CONTEXT.md`)

> **Baseline Commit:** `origin/main` @ `0e229a9` (`RISami29/Decodify_Starter`)  
> **Last Verified:** 2026-12-08  
> **Status:** T00 Baseline Complete. Grounded in starter codebase, `AGENTS.md`, `START_HERE.md`, `MASTER_PROMPT.txt`, `STORY_BIBLE.txt`, and `docs/Decodify_Problem_Statement.pdf`. Ready for **A01**, **B01**, **C01**.

---

## 1. Creative & Hackathon North Star

- **Premise (`STORY_BIBLE.txt`):** In the forest-ringed kingdom of **Lumeria**, **Finn** (17, apprentice lantern keeper) follows a tiny forest creature (**Pip**) from **Lanternfall** into the **Whispering Woods** after the central lantern goes out and mentor **Elowen** vanishes. Finn discovers the creatures are trying to protect the lantern network—not attack the kingdom—because the lanterns have been draining the ancient guardian (**The Hollow King**).
- **5-Hour Vertical Slice Scope ("The First Night", `STORY_BIBLE.txt` §13 + `MASTER_PROMPT.txt` P0/P1):**
  - **Playable Stages:** `1-1` **Lanternfall** (Lantern Hall, Elowen farewell, central lantern outage, shadowy escape to forest boundary) -> `1-2` **Whispering Woods** (Pip encounter, original forest enemy, lantern shrines, hazards, Elowen's carved clue: *"If the light begins to fade, look beneath the tracks."*) -> optional `1-3` **Old Railway Threshold** (Professor Brindle cameo / machinery platforming to solidly exceed R3).
  - **Core Mechanics (P0/P1):** Responsive movement + double jump (`B01`), double-tap Left/Right dash with regenerating energy meter + basic melee attack + original forest enemy (`B02`), Lantern Shrine checkpoints with respawn + lantern illumination/reveal + health pickup (`B03`).
  - **Presentation (C01–C03):** Distinct Lumeria palettes (`lanternfall`, `whispering_woods`, `old_railway`), Finn / Elowen / Pip / enemy sprites, central lantern outage lighting shift, parallax & particles, guarded SFX + region music + `M` mute toggle.
  - **Explicitly Deferred to Stretch / Post-5h (Do NOT put on critical path):** Full 6-region campaign, multi-phase Hollow King boss fight, Shop/Skins, Shadow Replay, Endless Survival, and runtime AI hints (`src/ai/client.ts` remains ready if core finishes early).

---

## 2. Hackathon Non-Negotiables (`Decodify_Problem_Statement.pdf`)

- **R1 — Keep the Name (`npm run check` enforced):** Keep `"Decodify"` in `package.json` (`name`), `index.html` (`<title>`), `README.md` (first `#` heading), and literal `'DECODIFY'` in `src/scenes/BootScene.ts` (`TitleScene`).
- **Judge Shortcut:** Keep `U` on `LevelSelectScene` calling `save.unlockAll(...)`.
- **R2–R7:** Zero crashes from Level 1 through all added stages; >=2 new/reworked levels (R3); original mechanics/enemies—do **not** copy `Bouncer`/`Gem` unchanged (R4); polish & feedback (R5); updated `README.md` with controls/credits/offline AI note (R6); green `npm run check` + 2–5 min demo video (R7).
- **Graceful Degradation:** Missing `public/audio/*`, missing optional PNGs, or offline AI gateway must never block boot, movement, pause, restart, or completion.

---

## 3. Verified Baseline Checks (`origin/main` @ `0e229a9`)

| Check | Command | Result | Verified Evidence |
| :--- | :--- | :--- | :--- |
| Dependencies | `npm ci` (Node `v22.14.0`) | **PASS** | 47 packages installed |
| Identity + Secret Scan | `npm run check` | **PASS** | `"Decodify"` intact; 0 hardcoded API keys in `src/` |
| Level Validation | `npm run validate` | **PASS** | `1-1.json`, `1-2.json` valid, 0 warnings |
| Type Checking | `npm run typecheck` | **PASS** | `tsc --noEmit` exit 0 (`strict`, `noImplicitOverride`) |
| Unit Tests | `npm test` | **PASS** | 4 files, 25/25 tests passed (Vitest 5.1.2) |
| Production Build | `npm run build` | **PASS** | Vite 8.4.1 succeeded (`dist/assets/main-*.js` ~1,242 kB / 332.5 kB gzip) |
| E2E / Browser Playtest | `playwright test` (`tests/e2e/smoke.spec.ts`) | **BLOCKED (SANDBOX ENV)** | Preview started on `localhost:4317`, but sandbox Chromium blocked `http://localhost:4317/` with `net::ERR_BLOCKED_BY_ADMINISTRATOR`. **Starter levels `1-1` and `1-2` must be playtested on a developer machine (`npm run dev` / `npm run test:e2e`).** |

---

## 4. Verified Codebase Map & Reusable Systems

- **Entry & Config:**
  - `src/main.ts` — Phaser `3.90.0` (`960×540`, `Phaser.Scale.FIT`, `pixelArt: true`, `roundPixels: true`, Arcade physics), side-effect imports `@/content`, exposes `window.__DECODIFY__`.
  - `src/types.ts` — Framework-free types (`TileKind`, `TilePoint`, `SpawnSpec`, `LevelDef`, `ThemeName`, `Theme`, `GameEvents`, `RunResult`). **Never import Phaser here** (used by Node CLI & Vitest).
  - `src/config/game.ts` — `GAME` (`WIDTH: 960`, `HEIGHT: 540`, `TILE_SIZE: 32`, `FPS: 60`), `DEPTH` layers (`-100` to `200`), `SCENES`, `SAVE_KEY` (`decodify.save.v1`), `TUNING_KEY` (`decodify.tuning.v1`).
  - `src/config/physics.ts` — Live-mutable `TUNING` + `TUNING_META` (`gravity: 1900`, `maxFall: 900`, `runAccel: 2400`, `runDecel: 3000`, `airAccel: 1700`, `maxRun: 265`, `jumpVelocity: 650`, `jumpCut: 0.45`, `coyoteMs: 110`, `jumpBufferMs: 130`, `stompBounce: 430`, `springVelocity: 1000`, `invulnMs: 1200`, `knockbackX: 210`, `knockbackY: 300`). Live-editable via `~` (`src/ui/TuningPanel.ts`).
  - `src/config/theme.ts` — `THEMES` (`meadow`, `cave`, `dusk`) and `resolveTheme()`.
- **Entities & Content Seams:**
  - `src/core/Registry.ts` & `src/content/index.ts` — String-keyed entity factory registry. Built-ins: `coin`, `enemy.walker`, `goal`, `platform.moving`, `npc.keeper`. Unknown types warn and skip safely.
  - `src/content/player.ts` — `PLAYER_SPEC` (8-frame `256×32` strip: `0 idle | 1-4 run | 5 jump | 6 fall | 7 hurt`; body `16×24`, offset `8, 5`) + `createPlayer(scene, x, y)`.
  - `src/entities/Player.ts` — Acceleration/deceleration, variable jump cut, coyote time, jump buffer, invuln blink, and protected `tryAirJump(): boolean` extension hook.
  - `src/entities/Enemy.ts` & `src/entities/enemies/Walker.ts` — Base stompable enemy (`tick(time, delta)` in `preUpdate`, `kill()` squash). Subclasses **must** call `scene.groups.enemies.add(this)`.
  - `src/entities/{Coin,Goal,MovingPlatform,Npc,Spikes,Spring}.ts` — `MovingPlatform` joins `scene.groups.platforms` **before** `setImmovable(true)`. `Npc` supports `setLines(lines)` and optional `texture`.
- **World, Scenes, State & Optional AI:**
  - `src/data/legend.ts`, `src/systems/LevelManager.ts`, `src/utils/validateLevel.ts` — Rectangular ASCII `map` + `legend` (`solid`, `oneway`, `spike`, `spring`), merged horizontal static bodies, `isSolidAt(px, py)`, `tileToWorld(tx, ty)`, object spawning.
  - `src/levels/worlds.ts` — `WORLDS`, `registerLevel()`, `allLevels()`, `getLevel()`, `nextLevel()`.
  - `src/scenes/{BootScene,LevelSelectScene,GameScene,HudScene,PauseScene,ResultScene}.ts` — Full scene flow. `GameScene` handles `WorldGroups`, collisions, stomp check (`velocity.y > 40 && player.bottom <= enemy.top + 18`), `carryRiders()`, particle `burst()`. `HudScene` runs in parallel via `bus`.
  - `src/systems/{InputManager,GameState,SaveManager}.ts` — Global `input` singleton, `gameState` run singleton (`lives: 3`, `coins`, `levelCoins`, `score`, `currentLevelId`), versioned `SaveManager` (`version: 1`).
  - `src/core/{EventBus,textures,animations,background}.ts` — Typed `bus`, procedural `TEX` canvas art, animation builder, parallax hills/clouds.
  - `src/ai/client.ts` — Unwired OpenAI-compatible client (`ask`, `askJson`, `askLines`, 25 s timeout, `/llm/v1` proxy, returns `null` on failure).

---

## 5. Prompt-vs-Codebase Conflicts & Baseline Risks

1. **Keybind Conflict (`KeyZ`):** `InputManager.ts` binds `KeyZ` to **Jump** (`['Space', 'KeyZ', 'KeyW', 'ArrowUp']`). Do **not** bind Attack or Dash to `KeyZ`. Use **double-tap `A/D`/`←/→` + optional `Shift`** for Dash, **`KeyJ` / `KeyX`** for Melee, **`KeyE`** for Interact/Lantern, **`KeyM`** for Mute.
2. **NPC Interaction Model:** Starter `Npc.ts` triggers `talk()` automatically on overlap; `MASTER_PROMPT.txt` specifies pressing an interact key (`E`) near an NPC with a dialogue box. Contract: show a `[E] Talk` prompt when overlapping and advance on `E` (keep a clean, non-blocking dialogue box; never freeze movement permanently).
3. **Checkpoint vs. Full-Scene Restart:** `GameScene.killPlayer()` currently restarts `GameScene` from `def.playerStart`. Checkpoint respawn (`B03`) must store active checkpoint tile/world coords in `GameState` (cleared on `startLevel()` / `startRun()`), and `GameScene.create()` must spawn Finn at the checkpoint if active.
4. **Hardcoded 3-Heart HUD:** `HudScene.ts` computes empty hearts via `Math.max(0, 3 - gameState.lives)`. Add `maxLives` to `GameState` if health capacity changes.
5. **Preload Texture Key Collision:** `BootScene` generates procedural `TEX.*` keys *before* `PreloadScene` runs. All external PNGs in `public/assets/` must use **new** keys (e.g., `finn-sheet`, `npc-elowen`, `npc-pip`).
6. **Phaser Group Order Quirk:** Always call `scene.groups.<group>.add(this)` **before** `body.setImmovable(true)` on dynamic kinematic bodies (`MovingPlatform`, moving hazards).
7. **Git CRLF Churn on Feature Branches:** Remote `feat/gameplay` (`cae0219`) and `feat/presentation` (`5d72f2f`) rewrote root files with CRLF line endings and omitted `docs/ai/`. Land `docs/ai/` cleanly on `main` with LF endings first, then sync lanes.
