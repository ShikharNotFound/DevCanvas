# Product Requirements Document

## 1. Overview
Boss Fight is a browser‑only 2D action game built with Vite and TypeScript that runs on an 800 × 600 canvas. A single player controls a character that duels a scripted boss. The game tracks health, cooldowns, and positions, and provides a QA interface (`window.__qa`) for automated testing.

## 2. Goals
- Enable the player to move, attack, dodge, and use a special ability in real time.  
- Present clear visual feedback for health, cooldowns, and damage.  
- Resolve the encounter with a Victory screen (boss HP = 0) or Defeat screen (player HP = 0).  
- Allow the entire match to be reset with a Play Again button.  

## 3. Target Users
- **Casual browser gamer** – wants a quick, skill‑based duel – frustrated by unclear feedback on damage and cooldowns.  
- **QA engineer / automated test runner** – needs deterministic read/write access to game state – limited by lack of a programmatic API.  
- **Game developer learning TypeScript** – wants a clean, well‑structured example – hindered by missing documentation of input limits and state handling.

## 4. Key Features
- **Start Screen** — launches the match.  
  - Priority: P0  
  - Shows a centered “Start” button; clicking transitions to the gameplay phase.

- **Player Controls** — WASD / Arrow keys for movement, J/K/L for actions.  
  - Priority: P0  
  - Implements movement at 200 px/s, basic attack (10 dmg, 500 ms cooldown), dodge roll (300 ms invincibility, 1000 ms cooldown), special ability (25 dmg, 5 s cooldown).

- **Boss AI** — scripted behavior with random attacks.  
  - Priority: P0  
  - Moves at 100 px/s; every 3 s selects either a basic (15 dmg) or special (30 dmg) attack, preceded by a 500 ms visual warning.

- **Health & Cooldown UI** — on‑screen bars with numeric HP and cooldown indicators.  
  - Priority: P0  
  - Player HP max 100, Boss HP max 300; cooldowns displayed as overlay timers.

- **Floating Damage Numbers** — numbers that appear at hit location and fade after 1 s.  
  - Priority: P0  
  - Shows positive damage for player attacks and negative for boss attacks.

- **End Screens** — Victory or Defeat overlay with Play Again button.  
  - Priority: P0  
  - Appears when either combatant reaches 0 HP; Play Again resets all state.

- **QA Interface (`window.__qa`)** — `getState()` and `setState()` for testing.  
  - Priority: P0  
  - Provides read‑only snapshot of phase, HP, positions, and cooldown timers; allows setting those values for test setup.

## 5. User Flow
1. **Landing** – User sees a full‑screen canvas with a centered **Start** button.  
2. **Start Game** – Clicking **Start** hides the button and shows health bars, cooldown indicators, and the arena. Player character appears at the left side, boss at the right.  
3. **Gameplay** – User moves with WASD/Arrow keys; presses J, K, or L to perform actions. Damage numbers float on each successful hit. Boss attacks automatically every 3 s with a warning flash before damage is applied.  
4. **Victory / Defeat** – When either HP reaches 0, the game pauses, displays the appropriate overlay (Victory or Defeat) with a **Play Again** button.  
5. **Reset** – Clicking **Play Again** resets player HP to 100, boss HP to 300, positions to start locations, clears all cooldown timers, and returns to step 2.

## 6. Functional Requirements
- **FR-01**: Canvas size must be exactly 800 px width × 600 px height; any attempt to resize the canvas is ignored and the canvas remains at these dimensions.  
- **FR-02**: Player movement speed is fixed at 200 px/s; movement is constrained within the canvas bounds (0 ≤ x ≤ 800, 0 ≤ y ≤ 600).  
- **FR-03**: Player basic attack (key **J**) deals 10 damage, can be triggered only if its cooldown timer is 0; after activation the cooldown is set to 500 ms. Invalid activation (cooldown > 0) is ignored and no damage is dealt.  
- **FR-04**: Player dodge roll (key **K**) grants 300 ms of invincibility starting at activation time, then sets a 1000 ms cooldown; activation is ignored if cooldown > 0. While invincible, any incoming boss damage is discarded.  
- **FR-05**: Player special ability (key **L**) deals 25 damage, activates only if its cooldown timer is 0; sets a 5 s cooldown. Invalid activation is ignored.  
- **FR-06**: Boss movement speed is fixed at 100 px/s; boss stays within canvas bounds and mirrors player’s vertical position (optional simple AI).  
- **FR-07**: Every 3 s the boss selects an attack type uniformly at random: **basic** (15 damage) or **special** (30 damage). A visual warning (e.g., flashing outline) appears for exactly 500 ms before damage is applied.  
- **FR-08**: Damage application reduces the target’s HP; HP cannot drop below 0 or exceed its maximum (Player max 100, Boss max 300).  
- **FR-09**: Health bar UI reflects current HP as a filled proportion and displays the numeric HP value beside it. When HP = 0, the corresponding end screen is triggered.  
- **FR-10**: Cooldown indicators show remaining time in seconds with one‑decimal precision; when cooldown reaches 0 the indicator disappears.  
- **FR-11**: Floating damage numbers appear at the hit location, use a font size of 20 px, fade out linearly over 1 s, then are removed from the render tree.  
- **FR-12**: **Start** button is focusable via keyboard (Tab) and activates on **Enter** or mouse click; after activation it becomes hidden and disabled.  
- **FR-13**: **Play Again** button behaves like the Start button but also resets all game state to initial values (HP, positions, cooldowns, timers).  
- **FR-14**: `window.__qa.getState()` returns a JSON object containing: `phase` (enum: "menu", "playing", "victory", "defeat"), `player` { `hp`, `x`, `y`, `cooldowns` { `basic`, `dodge`, `special` } }, `boss` { `hp`, `x`, `y`, `nextAttackInMs` }, and any active floating damage objects.  
- **FR-15**: `window.__qa.setState(state)` accepts a JSON object with the same schema; any missing fields are left unchanged, any out‑of‑range numeric values (e.g., HP > max, negative positions) cause the call to be rejected with a clear validation error and no state change.  
- **FR-16**: All keyboard inputs are ignored when the game phase is not “playing”.  

## 7. Non-Functional Requirements
- **NFR-01**: The game must run in the latest stable releases of Chrome, Firefox, and Edge on desktop platforms.  
- **NFR-02**: All visual updates must be rendered at a minimum of 60 fps on a typical consumer laptop (Intel i5 or equivalent).  
- **NFR-03**: Input handling must debounce key repeats to avoid multiple activations within a single cooldown period.  
- **NFR-04**: All user‑visible text must meet WCAG AA contrast ratio (minimum 4.5:1).  
- **NFR-05**: The codebase must compile without TypeScript errors under `strict` mode.  
- **NFR-06**: The QA interface must not expose mutable references to internal objects; `getState()` returns a deep copy.  
- **NFR-07**: No external network requests are permitted; all assets are bundled at build time.  

## 8. MVP Scope
- **Must Have**
  - Start screen & button
  - Player movement and three actions with correct cooldowns
  - Boss AI with random attacks and warning visual
  - Health bars with numeric HP
  - Cooldown indicators
  - Floating damage numbers
  - Victory / Defeat screens with Play Again button
  - QA interface (`window.__qa.getState()` / `setState()`)

- **Should Have**
  - Simple sound effects for attacks and hits
  - Pause/resume functionality via **Esc** key
  - Visual effect for dodge invincibility (e.g., semi‑transparent sprite)

- **Later**
  - Mobile touch controls
  - Multiple difficulty levels
  - Persistent high‑score storage
  - Customizable key bindings
  - Animated background and particle effects
  - Localization of UI text

## 9. Success Metrics
1. **Automated test pass rate** – ≥ 95 % of QA test suites (using `window.__qa`) pass on each CI run.  
2. **Average frame rate** – ≥ 58 fps measured over a full match on the reference hardware.  
3. **User‑reported input latency** – ≤ 100 ms from key press to action visualized (collected via post‑play survey).  
4. **Bug count** – ≤ 2 critical bugs reported in the first 4 weeks after release.  

## 10. Assumptions
- The game is a single‑page application; navigation to other URLs is not required.  
- All assets (sprites, fonts) are pre‑bundled; no runtime loading from external servers.  
- The QA interface is only used in test environments; production builds may omit it.  
- No persistent storage (localStorage, IndexedDB) is needed for the MVP.  
- The described key bindings (WASD/Arrow + J/K/L) are the only required inputs.  
- The warning visual for boss attacks is a simple 500 ms flash; no additional animation is required.