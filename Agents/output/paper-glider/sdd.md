# System Design Document

## 1. Overview
Paper Plane Fly is a single-player, frontend-only tap-to-fly web browser game built with TypeScript, Vite, and the HTML Canvas 2D API. The application architecture follows a component-based modular structure with an explicit game loop, deterministic physics calculations, and procedural asset rendering. The entire system runs client-side in the browser without server dependencies, database infrastructure, or external image assets.

## 2. Technology Stack

| Category | Technology | Why |
| :--- | :--- | :--- |
| Frontend Framework | Vanilla TypeScript with Vite | High-performance canvas access without virtual DOM overhead; fast developer build tooling. |
| Rendering Engine | HTML5 Canvas 2D API | Hardware-accelerated 2D procedural rendering without image file dependencies. |
| Persistence | Web Storage API (`localStorage`) | Synchronous local high-score persistence with fallback memory storage. |
| Language | TypeScript (>=5.0) | Strict typing for physics vectors, game state transitions, and canvas options. |
| Test Runner | Vitest (>=1.0) | Fast unit testing for game physics, collision math, and score calculation logic. |

## 3. File & Folder Structure

```
paper-plane-fly/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── game.ts
    ├── game.test.ts
    ├── main.ts
    ├── physics.ts
    ├── renderer.ts
    ├── storage.ts
    └── types.ts
```

## 4. Data Model

### Plane
- **Purpose**: Represents the player's controlled paper plane state.
- **Fields**:
  - `x`: `number` — Horizontal center position on canvas (fixed at 80.0 px).
  - `y`: `number` — Vertical center position on canvas in pixels.
  - `vy`: `number` — Vertical velocity in pixels per frame.
  - `radius`: `number` — Bounding circle collision radius (15.0 px).
  - `angle`: `number` — Visual tilt angle in radians (derived from `vy`).

### ObstaclePair
- **Purpose**: Represents a pair of upper and lower book stacks with a passable vertical gap.
- **Fields**:
  - `id`: `number` — Unique identifier for score tracking.
  - `x`: `number` — Horizontal position of the obstacle pair's left edge.
  - `width`: `number` — Width of the book stack rectangles (55.0 px).
  - `topHeight`: `number` — Height of the upper book stack from the top boundary.
  - `bottomY`: `number` — Vertical start coordinate of the lower book stack.
  - `scored`: `boolean` — Flag indicating if the plane has successfully passed this obstacle.

### GameStore
- **Purpose**: Holds runtime state variables and game session metrics.
- **Fields**:
  - `state`: `'READY' | 'PLAYING' | 'GAMEOVER'` — Current state machine phase.
  - `score`: `number` — Active round point count.
  - `highScore`: `number` — Highest score retrieved from or saved to local storage.

## 5. API Endpoints
None. This is a client-side frontend application operating entirely in the browser without network endpoints or API requests.

## 6. Core User Flows

### Flight Input & Physics Updates
1. User dispatches `keydown` (Space), `click`, or `touchstart` while in `PLAYING` state.
2. `GameEngine` receives the input event and triggers `applyJump()`.
3. Vertical velocity `vy` is set to `-7.5` px/frame.
4. On each `requestAnimationFrame` tick:
   - Gravity constant (`0.4` px/frame²) is added to `vy`.
   - Vertical position `y` increases by `vy`.
   - Plane angle `angle` updates based on `vy` (-20° while rising, scaling to +45° while diving).
5. Canvas renderer redraws plane at updated position and rotation angle.

### Obstacle Movement, Dynamic Speed, & Scoring
1. On each tick during `PLAYING` state:
   - Active leftward movement speed is calculated: `2.5 + Math.floor(score / 5) * 0.2`, capped at `6.0` px/frame.
   - All obstacle pairs decrease their `x` coordinate by the active speed.
   - If horizontal distance from the last obstacle pair reaches `250` px, a new `ObstaclePair` is generated off-screen at `x = canvas.width`.
2. When `plane.x > (obstacle.x + obstacle.width)` and `obstacle.scored === false`:
   - `obstacle.scored` is set to `true`.
   - `score` increments by 1.
3. Canvas renderer updates active score display text.

### Boundary/Obstacle Collision & Game Over State
1. On each tick during `PLAYING` state:
   - Check ceiling bound: `plane.y - plane.radius <= 0`.
   - Check floor bound: `plane.y + plane.radius >= canvas.height`.
   - Check rectangle intersection between plane circle/bounding box and active upper/lower book stacks.
2. If any collision check returns `true`:
   - Game state transitions to `GAMEOVER`.
   - `saveHighScore(score)` checks `localStorage` key `paper_plane_highscore` and updates if `score > highScore`.
   - Game loop stops obstacle movement.
   - Canvas renderer displays "Game Over", final score, best score, and restart prompt overlay.

## 7. Authentication & Authorization
None required. The game is a frontend-only client application without user accounts, authentication, or authorization boundaries.

## 8. External Dependencies
- `typescript`: Type checking and browser JavaScript compilation.
- `vite`: Development server and bundling pipeline.
- `vitest`: Unit test framework for game logic validation.

## 9. Architectural Decisions

1. **Procedural HTML5 Canvas Rendering**:
   - *Decision*: Render graphics purely using canvas drawing primitives (`fillRect`, `arc`, `fillText`) instead of external PNG/SVG files.
   - *Justification*: Eliminates network asset loading latency, prevents asset baseline path errors, and satisfies zero-external-media requirements.

2. **Decoupled Game Logic & Renderer**:
   - *Decision*: Separate pure math functions (`physics.ts`) from canvas API calls (`renderer.ts`) and state management (`game.ts`).
   - *Justification*: Enables pure unit testing of collision detection, score calculation, and physics formulas without requiring DOM canvas context mocks.

3. **In-Memory Fallback for Storage**:
   - *Decision*: Wrap `localStorage` access in `try/catch` blocks inside `storage.ts`.
   - *Justification*: Ensures the game functions without uncaught runtime exceptions when browser privacy modes block Web Storage access.

4. **Fixed Step Physics with Frame Request**:
   - *Decision*: Update physics based on standardized frame ticks within `requestAnimationFrame`.
   - *Justification*: Guarantees smooth 60 FPS motion on standard displays with minimal complexity.

## 10. Contracts

### 10.1 Pinned Versions

| Package | Minimum version |
| :--- | :--- |
| node | >=18.0.0 |
| npm | >=9.0.0 |
| typescript | >=5.0.0 |
| vite | >=5.0.0 |
| vitest | >=1.0.0 |

### 10.2 Ports & URLs

| Service | Port | Base URL |
| :--- | :--- | :--- |
| Frontend Dev Server | 5173 | http://localhost:5173 |
| Backend API | N/A | N/A |
| Database | N/A | N/A |

API Prefix: `N/A`

### 10.3 Environment Variables

| Name | Used by | Example value | Required |
| :--- | :--- | :--- | :--- |
| VITE_APP_TITLE | Frontend | Paper Plane Fly | No |

### 10.4 Module & Import Conventions
- **Working Directory**: Project root directory (`/`).
- **TypeScript Import Style**: Relative imports (`import { createInitialPlane } from './physics'`).
- **File Extensions**: Standard `.ts` extensions without JSX.
- **Entry Points**: `index.html` referencing `/src/main.ts`.

### 10.5 API Schemas
No backend API endpoints exist in this client-only application.

Standard error response shape format for local runtime errors:
```json
{
  "error": {
    "code": "STORAGE_DISABLED",
    "message": "localStorage is unavailable. High scores will persist in runtime memory only."
  }
}
```

### 10.6 Module Interfaces

#### `src/types.ts`
```typescript
export type GameState = 'READY' | 'PLAYING' | 'GAMEOVER';

export interface Plane {
  x: number;
  y: number;
  vy: number;
  radius: number;
  angle: number;
}

export interface ObstaclePair {
  id: number;
  x: number;
  width: number;
  topHeight: number;
  bottomY: number;
  scored: boolean;
}

export interface GameConfig {
  canvasWidth: number;
  canvasHeight: number;
  gravity: number;
  jumpImpulse: number;
  baseSpeed: number;
  maxSpeed: number;
  speedIncrementPerScore: number;
  speedScoreStep: number;
  spawnInterval: number;
  minGap: number;
  maxGap: number;
  planeRadius: number;
}
```

#### `src/storage.ts`
```typescript
export function getHighScore(): number;
export function saveHighScore(score: number): number;
```

#### `src/physics.ts`
```typescript
import { Plane, ObstaclePair, GameConfig } from './types';

export function createInitialPlane(config: GameConfig): Plane;
export function applyJump(plane: Plane, config: GameConfig): Plane;
export function updatePlanePhysics(plane: Plane, config: GameConfig): Plane;
export function calculateObstacleSpeed(score: number, config: GameConfig): number;
export function spawnObstaclePair(id: number, config: GameConfig): ObstaclePair;
export function updateObstacles(obstacles: ObstaclePair[], speed: number): ObstaclePair[];
export function checkBoundaryCollision(plane: Plane, config: GameConfig): boolean;
export function checkObstacleCollision(plane: Plane, obstacle: ObstaclePair): boolean;
export function checkAnyObstacleCollision(plane: Plane, obstacles: ObstaclePair[]): boolean;
export function updateScore(plane: Plane, obstacles: ObstaclePair[], currentScore: number): { newScore: number; updatedObstacles: ObstaclePair[] };
```

#### `src/renderer.ts`
```typescript
import { Plane, ObstaclePair, GameState } from './types';

export function clearCanvas(ctx: CanvasRenderingContext2D, width: number, height: number): void;
export function renderBackground(ctx: CanvasRenderingContext2D, width: number, height: number): void;
export function renderPlane(ctx: CanvasRenderingContext2D, plane: Plane): void;
export function renderObstaclePair(ctx: CanvasRenderingContext2D, obstacle: ObstaclePair, canvasHeight: number): void;
export function renderUI(ctx: CanvasRenderingContext2D, state: GameState, score: number, highScore: number, width: number, height: number): void;
export function renderGameFrame(ctx: CanvasRenderingContext2D, width: number, height: number, state: GameState, plane: Plane, obstacles: ObstaclePair[], score: number, highScore: number): void;
```

#### `src/game.ts`
```typescript
import { GameState } from './types';

export class GameEngine {
  constructor(canvas: HTMLCanvasElement);
  public init(): void;
  public handleInput(): void;
  public startLoop(): void;
  public stopLoop(): void;
  public destroy(): void;
  public getState(): GameState;
  public getScore(): number;
  public getHighScore(): number;
}
```

#### `src/main.ts`
```typescript
import { GameEngine } from './game';

export function initApp(): GameEngine | null;
```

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
frontend_run: npx vite preview --port 5173
```

## 11. Out of Scope
- Backend web servers, API services, and database persistence.
- User accounts, authentication providers, and cloud synced profiles.
- Image texture files, external audio assets, sound synthesis, or video files.
- Global online multiplayer or external leaderboards.
- Mobile device orientation locks and native mobile wrapper packaging (Capacitor/Cordova).
- CI/CD pipelines, containerization (Docker), reverse proxies (Nginx), and TLS deployment scripts.