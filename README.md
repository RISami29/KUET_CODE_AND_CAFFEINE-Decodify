# Decodify: The Hollow Lantern

> A light can keep the darkness away. It can also keep the world apart.

**Decodify: The Hollow Lantern** is a narrative-driven 2D action-platformer built for the **Decode December — Online Preliminary Hackathon**. Explore a fractured fantasy kingdom, master lantern-powered movement and combat, and uncover a mystery that challenges the boundary between light and darkness.

Built with **Phaser 3**, **TypeScript**, and **Vite**, the project expands the original Decodify starter into a 12-chapter adventure with three distinct game modes, original procedural visuals, synthesized audio, and optional AI-assisted gameplay hints.

![Phaser 3](https://img.shields.io/badge/Phaser-3.90-6C47FF) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6) ![Vite](https://img.shields.io/badge/Vite-8-646CFF) ![Platform](https://img.shields.io/badge/Platform-Web-2D9D78)

## The story

In Lumeria, the lanterns have long protected its inhabitants from the unknown forest. When the central light fails, **Finn**, an apprentice lantern keeper, sets out to discover what happened to his mentor, Elowen. Along the way, a small forest companion named Pip helps him discover that the darkness may not be the enemy he was taught to fear.

The journey moves from the streets of Lanternfall to forgotten railways, underground roots, and the heart of the forest. Its central theme is coexistence: understanding the world can be more powerful than conquering it.

## Quick start

**Requirements:** Node.js 22.12 or newer and npm. A modern desktop browser and keyboard are recommended. No API key or AI service is required for the core game.

```bash
git clone https://github.com/RISami29/Decodify_Starter.git
cd Decodify_Starter
npm ci
npm run dev
```

Open the URL printed in the terminal (normally `http://localhost:5173`), choose a game mode, and start playing. If you are already inside the repository, skip the first two commands.

On Windows, if PowerShell blocks `npm`, use `npm.cmd` instead or run the commands from Command Prompt.

## Game modes

| Mode | Experience |
| --- | --- |
| **Campaign — Full Story** | Follow Finn through 12 handcrafted chapters spanning six regions. Discover characters, environmental clues, checkpoints, and the story's finale. |
| **Endless Run — Survival** | Navigate procedurally generated stages with escalating challenges. Chase personal records for score, wave reached, and survival time. |
| **Free Roam — Exploration** | Explore generated non-story zones, collect shards, and practise jumping, dashing, and combat without following the campaign. |

### Campaign progression

The campaign is divided into two acts, each containing six chapters.

| Act | Region | Chapter IDs | Setting |
| --- | --- | --- | --- |
| I | Lanternfall | `1-1`, `1-2` | A town facing the failure of its protective lights |
| I | Whispering Woods | `2-1`, `2-2` | Forest paths and elevated canopy platforms |
| I | The Old Railway | `3-1`, `3-2` | Forgotten tracks and mechanical traversal |
| II | Mossbell Village | `4-1`, `4-2` | Rooftops, encounters, and revelations |
| II | The Rootdeep | `5-1`, `5-2` | Underground passages and the lantern network's secrets |
| II | Heart of the Forest | `6-1`, `6-2` | The final confrontation and resolution |

Chapters unlock through progression. On Chapter Select, press `Tab` to switch between acts. Press `U` to unlock all **12 chapters** for judging or testing.

## What we built

The submission retains the required **Decodify** identity and develops the starter's platforming framework into a new game world.

| Area | Custom additions |
| --- | --- |
| **Movement** | Double jump, variable jump height, jump buffering, coyote time, and directional dashing with a regenerating energy meter. |
| **Combat** | Lantern melee attacks, distinct enemy behaviours, and a story-driven guardian encounter that rewards a non-lethal approach. |
| **Enemies** | Bramble Stalkers with telegraphed lunges, Forest Wisps with aerial movement, and the Hollow King encounter. |
| **Exploration** | Collectible shards, moving platforms, bounce mushrooms, hazardous briars, Lantern Shrine checkpoints, and Hearth Ember healing. |
| **Narrative** | A six-region story with an original cast, NPC interactions, environmental storytelling, and scripted events. |
| **Replayability** | Seeded procedural survival waves and separate generated exploration zones. |
| **Presentation** | Code-generated pixel art, regional backgrounds, lantern lighting, HUD feedback, and synthesized sound effects and ambience. |
| **Progress tracking** | Browser-local chapter unlocks, chapter personal bests, and Endless Run records. |
| **Optional AI** | Contextual hints from Pip after repeated campaign failures, with a built-in non-AI fallback. |

### Design highlight: the lantern

The lantern is not merely a weapon or visual accessory. It connects Finn's abilities, the world's storytelling, and the final encounter. The player can use it to interact with characters and eventually resolve a conflict through understanding rather than destruction.

<details>
<summary>Final encounter (spoiler / judge reference)</summary>

In chapter `6-2`, avoid the Hollow King's root attacks and approach it to deliver three lantern pulses using `E`. The encounter is designed to be resolved without defeating the guardian through conventional combat.

</details>

## Controls

| Action | Keyboard / input |
| --- | --- |
| Navigate main menu | `Up` / `Down` or `W` / `S`, then `Enter` / `Space`; mouse also supported |
| Navigate Chapter Select | Arrow keys, then `Enter` / `Space`; mouse also supported |
| Switch campaign acts | `Tab` in Chapter Select |
| Select a chapter on the current page | `1`–`6` in Chapter Select (if unlocked) |
| Move | `A` / `D` or `Left` / `Right` |
| Jump / double jump | `Space`, `W`, `Z`, or `Up` (press again in mid-air) |
| Dash | `Shift` or double-tap a movement direction |
| Lantern melee attack | `J` or `X` |
| Interact / lantern pulse | `E` |
| Pause | `Esc` or `P` |
| Mute / unmute | `M` during gameplay |
| Restart / new zone | `R` — restarts the campaign chapter or Endless Run; generates the next Free Roam zone |
| Physics tuning panel | Backtick (`` ` ``) |
| Unlock all campaign chapters | `U` in Chapter Select |
| Reset saved progress | Press `R` twice on the main menu |

Progress is stored locally in the browser. Resetting it from the main menu clears saved chapter progress and records. A keyboard is recommended for the full move set.

## Optional AI: Pip's contextual hints

Pip is an optional runtime assistance feature, not a requirement for progression. After repeated deaths in a campaign chapter, the game displays a prewritten hint and can request a short, context-aware hint from an OpenAI-compatible model endpoint.

- Authored hints appear without waiting for a network response.
- Model requests run asynchronously, with a cooldown and request timeout.
- Unavailable services, timeouts, and invalid responses do not prevent the player from continuing.
- Story progression, physics, enemies, and generated levels do not depend on AI.

The gateway integration is implemented in [`src/ai/client.ts`](src/ai/client.ts) and [`src/ai/pipHints.ts`](src/ai/pipHints.ts).

### Enable the optional gateway locally

1. Start a compatible local gateway, such as FreeLLMAPI, at `http://localhost:3001` (or use your own compatible gateway).
2. Copy [`.env.example`](.env.example) to `.env.local` and configure the gateway address and model. The default browser endpoint is `/llm/v1`.
3. Restart the Vite development server. The `/llm` development proxy forwards requests to the configured gateway.
4. In Campaign, die at least twice in the same chapter to trigger the hint system on a subsequent attempt.

Keep credentials out of Git. Variables prefixed with `VITE_` may be exposed to browser code; never put a private provider key into a public client build. For public AI-enabled deployment, use a server-side gateway that keeps provider secrets on the server. Static deployments can use the authored hints without an AI service.

### Offline fallback demonstration

Stop the AI gateway while keeping the local game server running. Launch Campaign and trigger Pip's hint system through repeated deaths. Confirm that an authored hint still appears and that the player can continue the chapter. Repeat with the gateway running to demonstrate the optional model-assisted behaviour.

## Technology and architecture

| Technology | Purpose |
| --- | --- |
| Phaser 3.90 | Rendering, scenes, game objects, and Arcade Physics |
| TypeScript | Typed game logic, entities, and level definitions |
| Vite | Development server and production bundling |
| Canvas 2D / Web Audio API | Procedural visual assets and synthesized sound |
| JSON / localStorage | Data-driven levels and browser-local progress |
| Vitest / Playwright | Unit testing and browser smoke testing |

```text
src/
├── ai/             Optional gateway client and Pip hints
├── config/         Game configuration, themes, physics tuning
├── content/        Player configuration and entity registrations
├── core/           Textures, backgrounds, animations, audio, events
├── entities/       Finn, enemies, NPCs, checkpoints, collectibles
├── levels/         Campaign registry and JSON maps
├── scenes/         Menus, gameplay, HUD, pause, results
├── systems/        Input, state, level construction, saves, generation
├── ui/             UI components and tuning tools
└── utils/          Movement helpers, maths, level validation
scripts/            Level validator and submission verification
public/             Static assets
tests/             Unit and end-to-end tests
docs/              Original starter and extension documentation
```

The campaign registry in [`src/levels/worlds.ts`](src/levels/worlds.ts) defines the region and chapter order. The JSON maps describe terrain and entity placement, while the procedural generator in [`src/systems/EndlessGenerator.ts`](src/systems/EndlessGenerator.ts) creates the replayable modes. This separation allows the game to be extended without rewriting its core scene logic.

## Testing and production build

Run the submission verification before handing over the project:

```bash
npm run check
```

This checks the required Decodify naming, scans source files for common hardcoded key patterns, validates level definitions, type-checks the code, runs unit tests, and builds the application. Browser tests are a separate command:

```bash
npx playwright install chromium
npm run test:e2e
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the development server |
| `npm run validate` | Validate non-template level JSON files |
| `npm run typecheck` | Check TypeScript types |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright browser tests |
| `npm run check` | Run the combined submission verification |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run format` | Format project files with Prettier |

To run the production build locally:

```bash
npm run build
npm run preview
```

The `dist/` output can also be deployed to a static web host. A public AI-enabled deployment requires a separately configured gateway; Vite's development proxy is not a production backend.

## Quick walkthrough for judges

1. Start **Campaign** and play chapter `1-1` to experience the narrative setup, traversal, NPC dialogue, and checkpoints.
2. Return to Chapter Select and press `U` to access all 12 chapters. Use `Tab` to reach Act II.
3. Try chapter `6-2` to see how the central lantern mechanic changes the final encounter.
4. Launch **Endless Run** to demonstrate procedural progression and score tracking.
5. Launch **Free Roam** to try movement and combat independently of the story.
6. For the optional AI track, demonstrate Pip's hint behaviour with the gateway both available and unavailable.

## Credits

- Built for the **Decode December — Online Preliminary Hackathon**, using the [official Decodify starter](https://github.com/Forkship/Decodify_Starter) as the foundation.
- The Hollow Lantern's custom story, characters, level designs, procedural pixel art, and synthesized audio are project-specific additions. Visual and audio generators are located in `src/core/`.
- Built with [Phaser](https://phaser.io/), [TypeScript](https://www.typescriptlang.org/), [Vite](https://vite.dev/), [Vitest](https://vitest.dev/), and [Playwright](https://playwright.dev/).
- See the original [starter challenge guide](docs/CHALLENGES.md), [extension documentation](docs/EXTENDING.md), and [AI guide](docs/AI.md) for the underlying framework and hackathon requirements.

---

**DECODIFY — THE HOLLOW LANTERN**  
*The world is not divided into light and darkness. Sometimes, it just needs a different light.*
