# Modular Fearless Draft Studio

A modular, client-side League of Legends **Fearless Draft** workspace built for the **Cloud9 × JetBrains Hackathon** (Category 2: League of Legends).

## Features
- **Full Draft Board**: 5 Bans + 5 Picks for Blue and Red sides with standard pro draft auto-advance, click-to-select slots, instant slot clear, search, and role filtering (`Top`, `Jungle`, `Mid`, `ADC`, `Support`).
- **Fearless Draft Lockout (BO3 / BO5)**: Champions picked by either team in earlier games are automatically locked out in subsequent games with clear `LOCKED G#` indicators and a Series Lockout Vault.
- **Modular Draggable Workspace**: Toggle visibility and drag-and-drop reorder 4 workspace modules (`Draft Board`, `Champion Pool`, `Comp & Counter Analysis`, `Series & Fearless Log`). Both layout and series state persist in `localStorage`.
- **Rule-Based Comp & Counter Analysis**: Live AD/AP/Mixed damage distribution bars, Frontline & Engage counts, tactical warnings, and Fearless-filtered counter suggestions.
- **Zero-Backend Data Dragon + Offline Fallback**: Fetches pinned Riot Data Dragon `14.24.1` champion data at runtime with a 5s timeout, seamlessly falling back to a built-in 36-champion pro-play dataset and initials avatars when offline.
- **One-Click Export**: Export full series state as JSON or render a 1200×675 esports draft summary card as a PNG directly via HTML5 Canvas.

## Tech Stack & Architecture
- **Frontend**: React 18 + TypeScript (`strict: true`, zero `any`) + Vite 6.
- **State Management (`src/store/draftStore.ts`)**: Built with React `useReducer` + Context instead of an external store library to keep runtime dependencies minimal while enforcing exhaustive discriminated-union actions and deterministic `localStorage` persistence.

## Quick Start
```bash
npm install
npm run dev
```
Build for production (runs strict `tsc` type-checking before Vite bundling):
```bash
npm run build
```

## JetBrains Tooling Evidence
This project is developed and maintained using **JetBrains WebStorm** and **Junie**:
- Strict TypeScript inspections (`strict`, `noUnusedLocals`, `noUnusedParameters`) verified via WebStorm IDE inspections.
- Project configuration and AI-assisted development traces are committed under `.idea/` and `.junie/` (excluding user-local workspace files) per hackathon submission requirements.

## License
MIT
