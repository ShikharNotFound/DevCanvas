# System Design Document

## 1. Overview
Boss Fight is a single-page, browser-only 2D action game built with Vite and TypeScript. It uses a canvas-based rendering loop driven by `requestAnimationFrame` to manage real-time player movement, boss AI, and combat mechanics. The architecture is modular, separating game state, input handling, rendering, and UI logic to ensure testability via a `window.__qa` interface.

## 2. Technology Stack
| Category | Technology | Why |
| :--- | :--- | :--- |
| Frontend Framework | Vite | Fast dev server, optimized builds, native ESM support. |
| Language | TypeScript | Static typing for game state and logic, strict mode compliance. |
| Rendering | HTML5 Canvas | High-performance 2D drawing for game entities and effects. |
| Testing | Vitest | Fast, Vite-native unit testing for game logic and QA interface. |
| Styling | Plain CSS | Minimal styling for UI overlays (buttons, health bars). |

## 3. File & Folder Structure
```text
boss-fight/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
└── src/
    ├── main.ts          # Entry point, initializes game, sets window.__qa
    ├── game/
    │   ├── state.ts     # Game state types, initial state, update logic
    │   ├── input.ts     # Keyboard event listeners, key mapping
    │   ├── boss.ts      # Boss AI logic (movement, attack selection)
    │   ├── player.ts    # Player logic (movement, actions, cooldowns)
    │   └── render.ts    # Canvas drawing functions (entities, UI, effects)
    ├── ui/
    │   ├── startScreen.ts # Start button logic
    │   └── endScreen.ts   # Victory/Defeat overlay logic
    └── types.ts         # Shared TypeScript interfaces
```

## 4. Data Model
**GameState**
- `phase`: `"menu" | "playing" | "victory" | "defeat"`
- `player`: `PlayerState`
- `boss`: `BossState`
- `floatingTexts`: `FloatingText[]`

**PlayerState**
- `hp`: `number` (0-100)
- `x`: `number` (0-800)
- `y`: `number` (0-600)
- `cooldowns`: `{ basic: number, dodge: number, special: number }` (ms remaining)
- `invincibleUntil`: `number` (timestamp)

**BossState**
- `hp`: `number` (0-300)
- `x`: `number` (0-800)
- `y`: `number` (0-600)
- `nextAttackInMs`: `number` (ms until next attack decision)
- `warningActive`: `boolean`
- `warningUntil`: `number` (timestamp)

**FloatingText**
- `text`: `string`
- `x`: `number`
- `y`: `number`
- `createdAt`: `number` (timestamp)
- `color`: `string`

## 5. API Endpoints
No backend API endpoints. This is a client-side only application.

## 6. Core User Flows
1. **Start Game**: User clicks "Start" → `phase` changes to `"playing"` → UI hides start screen, shows HUD → Game loop begins.
2. **Combat**: User presses keys → Input handler updates state (movement/cooldowns) → Boss AI updates position/attacks → Collision/Damage logic applies HP changes → Floating text added → Render loop draws updated state.
3. **End Game**: HP reaches 0 → `phase` changes to `"victory"` or `"defeat"` → Game loop pauses logic updates → End screen overlay shown → User clicks "Play Again" → State reset to initial values → `phase` changes to `"playing"`.

## 7. Authentication & Authorization
Not applicable. Single-player local game with no user accounts or network communication.

## 8. External Dependencies
None. All assets are procedural (canvas drawing) or bundled. No network requests.

## 9. Architectural Decisions
1. **Canvas Rendering**: Chosen over DOM for performance (60fps requirement) and ease of drawing game entities/effects.
2. **State-Driven Logic**: Game logic is pure functions operating on a state object, making it testable and deterministic.
3. **`window.__qa` Interface**: Directly exposes state getters/setters for automated testing without coupling test code to internal modules.
4. **Fixed Time Step**: Logic updates use delta time to ensure consistent speed across different frame rates.
5. **Modular File Structure**: Separates concerns (input, logic, rendering) to maintainability and clarity.

## 10. Contracts

### 10.1 Pinned Versions
| Package | Minimum version |
| :--- | :--- |
| TypeScript | >=5.0 |
| Vite | >=5.0 |
| Vitest | >=1.0 |
| @vitejs/plugin-vanilla | >=5.0 |

### 10.2 Ports & URLs
| Service | Port | Base URL |
| :--- | :--- | :--- |
| Frontend Dev Server | 5173 | http://localhost:5173 |
| Frontend Preview | 4173 | http://localhost:4173 |

API Prefix: `none`

### 10.3 Environment Variables
| Name | Used by | Example value | Required |
| :--- | :--- | :--- | :--- |
| `VITE_APP_TITLE` | `index.html` | Boss Fight | no |

### 10.4 Module & Import Conventions
- Working directory: `boss-fight/`
- Import root: `src/`
- App entrypoint: `src/main.ts`
- Frontend path style: Relative imports (e.g., `./game/state`)
- File extension: `.ts`

### 10.5 API Schemas
No API schemas.

### 10.6 Module Interfaces
**`src/game/state.ts`**
- `export interface GameState`
- `export function createInitialState(): GameState`
- `export function updateGame(state: GameState, dt: number, input: InputState): GameState`
- `export function resetGame(state: GameState): GameState`

**`src/game/input.ts`**
- `export interface InputState`
- `export function setupInput(canvas: HTMLCanvasElement, onInput: (input: InputState) => void): void`

**`src/game/boss.ts`**
- `export function updateBoss(state: GameState, dt: number): GameState`

**`src/game/player.ts`**
- `export function updatePlayer(state: GameState, dt: number, input: InputState): GameState`

**`src/game/render.ts`**
- `export function render(ctx: CanvasRenderingContext2D, state: GameState): void`

**`src/main.ts`**
- `export function initGame(): void`
- `window.__qa`: `{ getState(): GameState, setState(partial: Partial<GameState>): void }`
  - `getState()` returns: `phase`, `player` (`hp`, `x`, `y`, `cooldowns`), `boss` (`hp`, `x`, `y`, `nextAttackInMs`), `floatingTexts`
  - `setState(partial)` accepts: `phase`, `player`, `boss`, `floatingTexts`

### 10.7 Commands
```yaml
backend_install: none
backend_import_check: none
backend_test: none
backend_run: none
frontend_install: npm install
frontend_typecheck: npx tsc --noEmit
frontend_test: npx vitest run
frontend_build: npm run build
frontend_run: npm run dev
```

## 11. Out of Scope
- Mobile touch controls
- Multiple difficulty levels
- Persistent high-score storage
- Customizable key bindings
- Animated background and particle effects
- Localization of UI text
- Sound effects
- Pause/resume functionality
- CI/CD pipelines
- Monitoring services
- Reverse proxies
- TLS configuration