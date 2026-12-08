# Asset & Audio Manifest — Decodify: The Hollow Lantern

All visual and audio assets in the hackathon MVP are **100% original procedural code** (Canvas 2D + Web Audio API), carrying zero third-party license risk and working completely offline.

## Texture Keys (`src/core/textures.ts`)

| Key | Dimensions | Frames | Description / Silhouette |
| :--- | :--- | :---: | :--- |
| `finn-sheet` | `256×32` | 8 (`32×32`) | Finn: teal cloak, warm scarf, messy dark hair, golden lantern (`0 idle \| 1-4 run \| 5 jump \| 6 fall \| 7 hurt`) |
| `enemy-stalker` | `64×32` | 2 (`32×32`) | Bramble Stalker: dark-moss antlered silhouette, glowing pale-cyan eyes |
| `npc-elowen` | `32×32` | 1 | Elowen: silver hair, layered keeper cloak, golden lantern staff |
| `npc-pip` | `32×32` | 1 | Pip: tiny leaf-cloak forest creature, large ears, bright golden eyes |
| `npc-clue` | `32×32` | 1 | Ancient carved tree trunk with glowing golden rune |
| `checkpoint-lantern` | `64×32` | 2 (`32×32`) | Stone Lantern Shrine (`0` unlit, `1` lit golden glow) |
| `pickup-ember` | `24×24` | 1 | Glowing Hearth Ember vitality pickup |
| `coin` | `24×24` | 1 | Golden lantern shard |
| `goal` | `32×96` | 1 | Tall Lumeria lantern post exit |
| `spring` | `32×32` | 1 | Glowing violet/cyan bounce mushroom |
| `spike` | `32×32` | 1 | Dark forest briar thorns |
| `tile-grass`, `tile-dirt`, `tile-oneway`, `platform` | `32×32` / `96×24` | 1 | Mossy forest stone, masonry earth, timber bridges, lantern-lit moving platforms |

## Audio Keys (`src/core/sfx.ts`)

Synthesized in real time via Web Audio API (unlocked on first user gesture; `M` toggles mute persisted in `decodify.muted.v1`):
- **SFX:** `jump`, `double-jump`, `dash`, `attack`, `stomp`, `coin`, `hurt`, `checkpoint`, `lantern`, `outage`, `complete`, `npc`.
- **Regional Ambience:** `lanternfall` (warm low sine hum), `outage` (deep low-pass rumble), `whispering_woods` (airy triangle drone).
