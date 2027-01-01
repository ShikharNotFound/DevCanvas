# System Design Document

## 1. Overview
A fully client-side, pseudo-3D arcade racing game built with Vite and TypeScript, rendering to an 800x600 HTML5 canvas without any UI framework. The architecture is a single-page application with a modular game engine: a fixed-timestep update loop, a perspective projection renderer, vehicle physics, AI pathfinding, and a state machine for race flow (countdown, racing, finished). All state is in-memory; only the best race time persists to browser localStorage.

## 2. Technology Stack
| Category | Technology | Why |
|---|---|---|
| Build Tool | Vite | Fast dev server, TS support, single-file bundle |
| Language | TypeScript | Type safety for physics/state contracts |
| Rendering | HTML5 Canvas 2D | Required; no WebGL, no UI framework |
| Persistence | localStorage | Best-time storage, no backend |
| Test Runner | Vitest | Unit tests for physics, AI, storage, state |

## 3. File & Folder Structure
```
/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
└── src/
    ├── main.ts
    ├── types.ts
    ├── constants.ts
    ├── storage.ts
    ├── input.ts
    ├── track.ts
    ├── physics.ts
    ├── ai.ts
    ├── camera.ts
    ├── render.ts
    ├── hud.ts
    ├── game.ts
    └── __tests__/
        ├── physics.test.ts
        ├── ai.test.ts
        ├── storage.test.ts
        └── game.test.ts
```

## 4. Data Model
**GameState** — top-level mutable state.
- `phase: 'countdown' | 'racing' | 'finished'`
- `countdownValue: number` (3,2,1,0=GO)
- `raceTime: number` (seconds, tenths precision)
- `lap: number` (1-3)
- `player: Car`
- `aiCars: Car[]` (length 3)
- `bestTime: number | null`
- `shake: { x: number; y: number; remaining: number }`
- `boostActive: boolean`

**Car** — a vehicle (player or AI).
- `id: number`
- `position: number` (distance along track, meters)
- `offset: number` (lateral, -1..1, 0 = center)
- `speed: number` (m/s)
- `lap: number`
- `color: string`
- `isPlayer: boolean`
- `lean: number` (-1..1)
- `drifting: boolean`

**TrackSegment** — one road slice.
- `index: number`
- `curve: number` (left/right)
- `elevation: number` (uphill/downhill)
- `hasBoost: boolean`
- `hasObstacle: boolean`
- `obstacleSide: -1 | 1`

## 5. API Endpoints
None. This project has no backend.

## 6. Core User Flows
**Flow 1 — Start & Countdown:**
1. `main.ts` loads, reads best time from `storage.ts`, builds track via `track.ts`, creates `GameState` via `game.ts`.
2. `phase='countdown'`, `countdownValue=3`.
3. Fixed-timestep loop decrements countdown every 1000ms; `render.ts` draws 3/2/1/GO.
4. At 0, `phase='racing'`, `raceTime` starts accumulating.

**Flow 2 — Racing:**
1. `input.ts` reads keys into a `keys` map each frame.
2. `physics.ts` applies acceleration/brake/steer/drift to `player`; centrifugal force from current segment curve; grass slowdown if `|offset|>1`; boost if on boost segment; collision if overlapping AI/obstacle (reduces speed, sets `shake`).
3. `ai.ts` updates each AI car: follow curve, maintain target speed < player max, overtake logic.
4. `camera.ts` computes projection from player position/offset.
5. `render.ts` draws sky, parallax, road segments, roadside objects, cars, HUD.
6. `hud.ts` draws lap, timer, position, speedometer, minimap.

**Flow 3 — Finish:**
1. When `player.lap` exceeds 3 and crosses finish line, `phase='finished'`.
2. `storage.ts` saves race time if better than best.
3. `render.ts` draws finish modal with place, time, best time, restart button.
4. Click/Enter → `game.ts` resets state to initial grid, `phase='countdown'`.

## 7. Authentication & Authorization
None. No backend, no accounts. Access control is not applicable.

## 8. External Dependencies
None. All rendering, physics, and persistence are local. No third-party runtime services.

## 9. Architectural Decisions
1. **Fixed-timestep update with variable render** — decouples physics determinism from frame rate; ensures consistent physics across machines.
2. **Single mutable GameState object** — simple, no framework; all modules read/write it directly. Avoids over-engineering with state libraries.
3. **Track as precomputed segment array** — curves/elevation/boost/obstacles are static data; rendering and physics index by `position`.
4. **Canvas-only rendering** — no DOM UI; HUD, countdown, finish screen all drawn to canvas per design doc.
5. **localStorage wrapped in try/catch** — NFR-04: safe if storage disabled.

## 10. Contracts

### 10.1 Pinned Versions
| Package | Minimum version |
|---|---|
| Node | >=18 |
| TypeScript | >=5.0 |
| Vite | >=5.0 |
| @vitejs/plugin-vue | none (not used) |
| vitest | >=1.0 |

### 10.2 Ports & URLs
| Service | Port | Base URL |
|---|---|---|
| Frontend dev server | 5173 | http://localhost:5173 |
| Frontend build output | — | dist/ |

No backend. No API prefix.

### 10.3 Environment Variables
| Name | Used by | Example value | Required |
|---|---|---|---|
| (none) | — | — | no |

### 10.4 Module & Import Conventions
- Working directory: project root (`/`).
- Frontend path style: relative imports (`./types`, `./constants`).
- File extension: `.ts` for all source files.
- Entry file: `src/main.ts`, referenced by `index.html` via `<script type="module" src="/src/main.ts">`.
- `index.html` lives in project root next to `vite.config.ts`.

### 10.5 API Schemas
None. No backend.

Error response shape: N/A.

### 10.6 Module Interfaces

**Backend:** None.

**Frontend:**

| Module path | Exported names | Signatures / Props |
|---|---|---|
| `src/types.ts` | `GameState`, `Car`, `TrackSegment`, `Phase` | Type definitions only |
| `src/constants.ts` | `CANVAS_WIDTH`, `CANVAS_HEIGHT`, `MAX_SPEED`, `AI_MAX_SPEED`, `BOOST_MULTIPLIER`, `GRASS_SPEED_CAP`, `COLLISION_SPEED_PENALTY`, `SHAKE_DURATION`, `SHAKE_MAGNITUDE`, `TOTAL_LAPS`, `COUNTDOWN_STEPS`, `BEST_TIME_KEY` | `const CANVAS_WIDTH: number = 800`, `const CANVAS_HEIGHT: number = 600`, `const MAX_SPEED: number = 80`, `const AI_MAX_SPEED: number = 70`, `const BOOST_MULTIPLIER: number = 1.5`, `const GRASS_SPEED_CAP: number = 0.4`, `const COLLISION_SPEED_PENALTY: number = 0.5`, `const SHAKE_DURATION: number = 300`, `const SHAKE_MAGNITUDE: number = 8`, `const TOTAL_LAPS: number = 3`, `const COUNTDOWN_STEPS: number = 4`, `const BEST_TIME_KEY: string = 'racing_best_time'` |
| `src/storage.ts` | `loadBestTime`, `saveBestTime` | `function loadBestTime(): number \| null`, `function saveBestTime(time: number): void` |
| `src/input.ts` | `initInput`, `getKeys` | `function initInput(canvas: HTMLCanvasElement): void`, `function getKeys(): Record<string, boolean>` |
| `src/track.ts` | `buildTrack`, `getSegmentAt` | `function buildTrack(): TrackSegment[]`, `function getSegmentAt(segments: TrackSegment[], position: number): TrackSegment` |
| `src/physics.ts` | `updatePlayerPhysics` | `function updatePlayerPhysics(state: GameState, keys: Record<string, boolean>, dt: number): void` |
| `src/ai.ts` | `updateAiCars` | `function updateAiCars(state: GameState, dt: number): void` |
| `src/camera.ts` | `computeProjection` | `function computeProjection(state: GameState): { segments: ProjectedSegment[]; horizonY: number }` |
| `src/render.ts` | `renderGame` | `function renderGame(ctx: CanvasRenderingContext2D, state: GameState): void` |
| `src/hud.ts` | `renderHud` | `function renderHud(ctx: CanvasRenderingContext2D, state: GameState): void` |
| `src/game.ts` | `createInitialState`, `updateGame`, `resetGame` | `function createInitialState(bestTime: number \| null): GameState`, `function updateGame(state: GameState, dt: number): void`, `function resetGame(state: GameState): void` |
| `src/main.ts` | `window.__qa` | `function getState(): GameState`, `function setState(partial: Partial<GameState>): void` |

**`window.__qa` contract (set by `src/main.ts`):**
- `getState()` returns a plain deep copy of the live `GameState`.
- `setState(partial)` overwrites top-level fields of `GameState`.
- Exact field names in returned state: `phase`, `countdownValue`, `raceTime`, `lap`, `player`, `aiCars`, `bestTime`, `shake`, `boostActive`.
- All timing uses `requestAnimationFrame`, `Date.now`, or `performance.now`.

### 10.7 Commands
```yaml
backend_install: none
backend_import_check: none
backend_test: none
backend_run: none
frontend_install: npm install
frontend_typecheck: npx tsc --noEmit
frontend_test: npx vitest run
frontend_build: npx vite build
frontend_run: npx vite
```

## 11. Out of Scope
- Sound effects, music, audio engine.
- Multiplayer / networking.
- Additional track themes or selectable vehicles.
- Mobile touch controls (keyboard only).
- CI/CD pipelines, monitoring, reverse proxies, TLS.
- Server-side persistence or leaderboards.
- Custom vehicle color selection.
- Operational business targets.