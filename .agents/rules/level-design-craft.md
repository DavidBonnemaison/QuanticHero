# QuanticHero — Level Design Craft Charter

Every level in QuanticHero (campaign `Z=1..118`, secret molecules, and Particle Accelerator rooms) must feel handcrafted, readable on mobile portrait (`390×844`), and honest about its physics.

## 1. Zero-Compromise Player-First Geometry
- **Never** add invisible steps, redundant ground plaques, or decorative micro-ledges just to appease a simulator bot or test assertion.
- Every visible platform must serve a clear player purpose (path, landing, wall-kick, puzzle anchor, or hazard framing).
- If a level fails the simulator while being genuinely good for players, fix the simulator's physics parity / solver — or document it in `MANUAL_PUZZLE_NO_GHOST_ALLOWLIST` if it requires multi-loop / fusion / dive-warp sequencing.

## 2. True Phaser 4-Sided Hitbox Parity (`64×64`)
- The Hero Arcade Physics body is **`64×64 px`** (`halfW = 32`, `halfH = 32`).
- All non-pass-through static platforms are **4-sided solid colliders**. No trajectory or `authorGhost` may pass upward through a solid platform underside.
- **Neon Wall Chimneys**:
  - Inner shaft gap: **`>= 150 px`** (never `< 80 px` — `DEAD_END_CHIMNEY`).
  - Entry doorway clearance: **`>= 96 px`** vertically.
  - Zero overhanging lips protruding into the climb shaft.
- **L-junctions & joints**: trim vertical walls flush beneath horizontal decks (`y = deck.y + deck.height`) so zero rectangles overlap by `> 6 px` (`OVERLAPPING_PLATFORMS`).
- Flush pads (e.g. Plasma launchers) must sit adjacent to solid decks instead of protruding `10 px` out of overlapping floor slabs.

## 3. Hazard & Portal Safety Zones
- The portal ring sits at **`(door.x - 48, door.y - 96)`** (and symmetric `betaDoor` when entangled), radius **`36 px`**.
- Zero non-superposed spikes overlapping hero spawn or portal ring (`SPIKE_ON_SPAWN_OR_PORTAL`).
- Zero rhythm lasers intersecting the portal ring (`LASER_ON_PORTAL`).
- **Phase consistency**: never place an unphased (`phase === undefined`) spike flush on a `cyan` or `magenta` platform (`UNPHASED_SPIKE_ON_PHASED_PLATFORM`). Opposite-phase spikes (`Z=8`, `Z=22`) are allowed when intentional.
- Keep `player.position` and `door` strictly inside world bounds (`FLOATING_PORTAL_OR_SPAWN`).

## 4. Mandatory Verification Pipeline
Run after any level, generator, or physics change:
1. `npm run generate:campaign` (when handcrafted definitions or `simulator.ts` change)
2. `npm run verify:campaign` — verifies all 118 campaign levels + 12 secret molecules pass integrity, ghost validity, and zero `lintLevelCraft` violations.
3. `npm run test` — includes `handcraftedCampaign.test.ts` (all 118 levels), `levelCraftLinter.test.ts`, and `portraitRoomGenerator.test.ts` (all 13 Particle Accelerator archetypes).
4. `npm run lint` — zero Biome errors (no `!` non-null assertions).
5. `npm run build` + `npm run verify:levels:live -- --levels 3,<edited_levels>` — confirms real Phaser runtime playability and captures mobile `390×844` screenshots in `.artifacts/level-previews/`.
6. Visually inspect captured PNGs before opening or updating a PR.
