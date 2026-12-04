# Quantic Hero (v3.0 — Quantum Reforge)

> **A mobile-first portrait quantum physics & speedrun platformer across all 118 elements of the Periodic Table.**

[![License: MIT](https://img.shields.io/badge/License-MIT-00e5ff.svg)](./LICENSE.md)
[![Engine: Phaser 3](https://img.shields.io/badge/Engine-Phaser%203.88-ff00e5.svg)](https://phaser.io/)
[![UI: React 19 + Zustand 5](https://img.shields.io/badge/Stack-React%2019%20%7C%20Zustand%205%20%7C%20Vite-38bdf8.svg)](https://react.dev/)

**Quantic Hero** is a local-first, zero-backend arcade platformer and puzzle-speedrun game designed **Mobile-First in Portrait (`390×844`)** with 1:1 desktop keyboard parity across **all 118 elements of the Periodic Table** ($Z = 1$ Hydrogen to $Z = 118$ Oganesson). Each element features its authentic optical emission spectrum palette (`hue` / `antiHue`), 3 cumulative objectives (`● Clear`, `★ Gold`, `◆ Quantum Challenge` — `354 ★` total), deterministic ghost speedrunning, and zero-cut `< 150 ms` respawns.

---

## Key Features

### 1. Unified 118-Element Portrait Campaign (`fit` Puzzles + `tower` Ascents)
- **35 Handcrafted Signature Levels** across all 7 Periods (7 Noble Gas zero-death playgrounds, 6 Smart Archetypes, Chrono-Loop, Schrödinger Labs, Wormholes & Oganesson Finale) seamlessly unified with **83 Multi-Floor Vertical Portrait Towers** (`540 × 1400–2600 px`, `roomCameraMode: 'tower'`) built from 24 ballistically verified vertical patterns with **Quantum Checkpoints**.
- **3 Cumulative Objectives per Element (`354 ★` Total)**: Complete the level (`● Clear`), beat par time (`★ Gold`), and master each element's unique bilingual **Quantum Challenge** (`◆ Défi` — `max_jumps`, `zero_jumps`, `hyper_finish`, `no_particles`, `no_ground_after_first_jump`, `max_loops`, `max_observations`, `max_switches`).
- **5 Zero-Button Portrait Mechanics**: BPM-synced **Rhythm Lasers**, orbital **Gravity Wells** (attract/repel), **Local Gravity Zones**, the **Cosmic Clone** (`1.5 s` hunter trail), and **Directional Neon Bumpers** (`45°`/lateral).
- **Classic Quantum Mechanics**: Quantum Cloning & Entanglement ($\Psi \otimes \Psi$), Pauli Exclusion Blast, Phase Superposition (`jump` / `wall` / `dive` triggers + phased spikes), Horizontal & Vertical Dive Tunneling, Radioactive Decay, Time Dilation, Wormholes, and Molecular Alchemy (12 secret molecules).

### 2. Particle Accelerator Express (Portrait Roguelite)
- **5–8 second express portrait rooms** (`540×900`, `roomCameraMode: 'fit'`) across 5 non-repeating deterministic templates, with thumb-zone 2-card mutation drafts and glowing synergy badges.

### 3. Visceral Juice, Adaptive WebAudio & Diegetic Portrait HUD
- **Juice & Synesthesia**: Bounded hit-stop (`25–45 ms`), directional micro-shake, burst particles, harmonic SFX flow escalation in each chemical family's musical scale, and 4-layer adaptive BGM (`x1 → x2 → x3 → HYPER`).
- **Minimal 44 px Portrait HUD**: `[≡]` Pause Modal (freezes physics & speedrun timer), diegetic orbital rings, screen-edge coherence borders, vertical tower progress gauge, and thumb-zone `[↻]` + contextual `[⚡]`.

### 4. Offline-Ready PWA, Level Editor & QR Sharing
- **Visual Drag-and-Drop Level Editor (`/editor`)** & serverless LZ-compressed `#custom=...` URL / QR Code challenge sharing (`ShareModal.tsx`).
- **Offline-Ready PWA** powered by `vite-plugin-pwa` and Workbox.

---

## Controls (3 Verbs + 1 Contextual Quantum Action)

| Action | Desktop (Keyboard) | Mobile / Touch (Portrait) |
| :--- | :--- | :--- |
| **Move Left / Right** | `←` / `→` or `A` / `D` | Press & drag horizontally (`< -20px` / `> +20px`) |
| **Jump / Dive** | `↑`, `W`, `Space` / `↓`, `S` | Flick Up (Jump) / Flick Down (Dive) |
| **Contextual Quantum Action (`[⚡]`)** | `E` or `Shift` (`⟲` Rewind, `◉` Observe, `◈` Condense, `⇄` Clone Switch/Fission) | Tap `[⚡]` bottom-right (`64×64`) or Double-Tap |
| **Full Restart / Pause** | `R` / `Esc` | Tap `[↻]` bottom-left / `[≡]` top-left |

### URL Query / Hash Parameters
- **Procedural Seed Mode**: `/game?seed=1337&atom=29` — Generates and validates a deterministic level on the fly.
- **Shared Challenge Mode**: `/game#custom=<lz-compressed-payload>` — Loads a shared custom level and its author ghost challenge.
- **God Mode (Debug)**: `?god=1` — Makes heroes invulnerable to spikes and unlocks all 118 elements in the Periodic Table.

---

## Tech Stack & Project Structure

```text
QuanticHero/
├── public/                     # Static sprite sheets, PWA icons & manifest
├── scripts/
│   ├── generate-campaign.ts    # CLI generator for the Periodic Table campaign
│   ├── generate-quantum-level.ts # CLI procedural level generator & solver verifier
│   └── test-e2e.js             # Puppeteer E2E test suite
├── src/
│   ├── audio/
│   │   └── SoundManager.ts     # 100% procedural WebAudio SFX & dynamic chiptune BGM
│   ├── components/             # React 19 UI views (Menu, LevelSelection, LevelFinished, Explanation)
│   │   └── Editor/             # Drag-and-drop level editor & QR ShareModal
│   ├── data/
│   │   ├── spectroscopy.ts     # Complete 118-element spectroscopy database (Z, symbol, hues, nm lines)
│   │   ├── cosmicNarrative.ts  # 4 Cosmic Acts & level narrative dialogues
│   │   └── level1..114.json    # Verified campaign levels + entanglement levels (110-114)
│   ├── effects/
│   │   └── QuantumEffectsManager.ts # De Broglie matter waves & Kerr portal vortex rendering
│   ├── generator/
│   │   ├── kinematics.ts       # Closed-form ballistic parabola reachability math
│   │   ├── chunks.ts           # Modular level chunk archetypes
│   │   ├── chunkAssembler.ts   # 4-phase level pacing & campaign assembly
│   │   ├── dagGenerator.ts     # Mulberry32 PRNG & A* platform graph solver
│   │   └── simulator.ts        # Headless 60 Hz deterministic physics verification & ghost bot
│   ├── mechanics/
│   │   └── quantumMechanics.ts # Pure functions for Tunneling, Pauli repulsion, Phase, Decay & Collapse
│   ├── physics/
│   │   └── constants.ts        # Core physical constants (gravity, jump impulse, recoil, drag)
│   ├── scenes/
│   │   ├── BootScene.ts        # Initial scene bootstrap
│   │   ├── PreloadScene.ts     # Sprite & animation asset preloader
│   │   ├── GameScene.ts        # Core Phaser 3 gameplay scene, physics, HUD & camera orchestration
│   │   ├── Hero.ts             # Player & clone arcade physics entity
│   │   └── GhostHero.ts        # Interpolated holographic ghost replay entity
│   ├── store/
│   │   └── index.ts            # Zustand persisted state store ('qtmhro' localStorage)
│   └── tools/
│       ├── GhostRecorder.ts    # 15 Hz delta-encoded trajectory recorder & split delta calculator
│       ├── levelCodec.ts       # LZString URL level compressor, validator & sanitizer
│       ├── HapticFeedback.ts   # Mobile vibration controller
│       └── gameEvents.ts       # Typed pub/sub event bus bridging Phaser, Audio & Haptics
└── tests/                      # Vitest unit & integration suites
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20` (LTS recommended)
- **npm**

### Installation & Development

```bash
# Install dependencies
npm install

# Start the Vite development server (http://localhost:3000)
npm run dev

# Build production bundle & PWA service worker into dist/
npm run build

# Preview production build locally
npm run preview
```

### Testing, Linting & Level Generation

```bash
# Run unit and component tests (Vitest)
npm test

# Run linting & formatting checks (Biome)
npm run lint
npm run check

# Generate a single verified quantum level via CLI
npm run generate:level -- --atom=14 --difficulty=medium --seed=42

# Regenerate the full campaign dataset
npm run generate:campaign
```

---

## Architecture & Game Design Audit

A full, deeply sourced functional (Game Design) and technical (Software Architecture) audit of the project is available in [`docs/audit/2026-11-14-audit-complet-quantichero.md`](./docs/audit/2026-11-14-audit-complet-quantichero.md).

---

## License

Released under the [MIT License](./LICENSE.md) — Created by **David Bonnemaison**.
