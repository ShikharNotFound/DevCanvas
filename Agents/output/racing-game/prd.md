# Product Requirements Document

## 1. Overview
A browser-based pseudo-3D racing game built with Vite and TypeScript on an 800x600 HTML5 canvas without UI frameworks, featuring a behind-the-car perspective. Players race against three computer-controlled opponents across three laps, managing acceleration, braking, steering, drifting, and boost pads while navigating curves, elevation changes, and roadside obstacles. The game delivers classic arcade-style racing with local best-time persistence entirely client-side.

## 2. Goals
- Players can race a 3-lap event against three computer opponents with full physics for acceleration, braking, steering, drifting, and collision response.
- Players can view race telemetry via an in-game HUD including a lap counter, race timer, position tracker, speedometer, and minimap.
- Players can achieve local high score persistence for best race times saved in the browser.
- Players can experience escalating track geometry including left/right curves, uphill/downhill sections, scaling roadside objects, and parallax scrolling backgrounds.

## 3. Target Users
- **Arcade Racing Enthusiasts**: Goal is to achieve clean lines through curves and beat best lap times; main pain point is overly punishing or unresponsive physics.
- **Casual Browser Gamers**: Goal is to quickly start a 3-lap race and win against AI opponents; main pain point is overly complex setup or missing progression feedback.

## 4. Key Features
- **Pseudo-3D Track Engine** — Renders road segments with perspective projection, curves, elevation changes, sky, horizon, scrolling parallax background, and scaling roadside trees and signs.
  - Priority: P0
  - Brief description of behavior: Draws segmented road slices with curving and vertical offsets, blitting sprites that scale based on distance from the camera.
- **Player Vehicle Dynamics** — Controls vehicle movement, leaning, physics, and collisions.
  - Priority: P0
  - Brief description of behavior: Responds to W/Up (accelerate), S/Down (brake), A/D/Left/Right (steer), and Space (drift). Applies centrifugal force outward on curves, deceleration on grass, and speed reduction with screen shake upon hitting obstacles or other cars.
- **Computer Opponent AI** — Simulates 3 competing cars.
  - Priority: P0
  - Brief description of behavior: 3 AI cars stay on the road, follow curves smoothly, maintain a top speed slightly lower than the player's straight-line top speed, and can overtake or be overtaken.
- **Boost Pads and Track Hazards** — Modifies vehicle velocity upon contact.
  - Priority: P1
  - Brief description of behavior: Boost pads on the road surface grant a temporary burst of speed; roadside objects, grass, and collisions reduce speed and trigger screen shake.
- **Race HUD and Minimap** — Displays real-time race data.
  - Priority: P0
  - Brief description of behavior: Shows current lap (1-3), race timer, position out of 4, speedometer, and a minimap rendering the positions of all 4 cars.
- **Start Countdown and Finish Screen** — Manages race flow transitions.
  - Priority: P0
  - Brief description of behavior: Displays a 3-2-1-GO countdown at race start. Upon crossing the final finish line, displays a finish screen showing final place, race time, best saved time, and a restart button.

## 5. User Flow
1. User opens the application in a browser and sees the initial canvas displaying the race track and player car stationary behind the starting line.
2. The 3-2-1-GO countdown sequence runs, blocking player movement until "GO" appears.
3. User drives the car using keyboard controls (accelerate, brake, steer, drift) across 3 laps, competing against 3 AI cars while avoiding grass, roadside objects, and collisions, utilizing boost pads.
4. User views real-time status on the HUD and minimap throughout the race.
5. Upon crossing the finish line on lap 3, the finish screen appears displaying the user's final place, race time, and best time saved in the browser.
6. User clicks the restart button to reset the race state and return to the starting line.

## 6. Functional Requirements
- FR-01: The game canvas must initialize at exactly 800x600 pixels resolution.
- FR-02: The application must support keyboard inputs: W or Up Arrow for acceleration, S or Down Arrow for braking, A/D or Left/Right Arrows for steering, and Spacebar for drifting.
- FR-03: The game loop must render a pseudo-3D perspective road composed of individual segments supporting left and right curves, uphill and downhill elevation changes, a sky background, a horizon, and a scrolling parallax background.
- FR-04: Roadside objects (trees, signs) and track hazards (grass, boost pads) must scale dynamically in size based on their longitudinal distance relative to the camera position.
- FR-05: The player car sprite must render from a behind-the-car perspective, displaying a visible body, rear window, tail lights, and wheels, and must visibly lean toward the inside of turns when steering.
- FR-06: Steering through curves must apply an outward centrifugal force pushing the player car toward the edges of the road.
- FR-07: Driving onto grass segments must reduce the vehicle's current velocity.
- FR-08: Collisions with roadside objects or other cars must reduce vehicle velocity and trigger a canvas/screen shake effect.
- FR-09: Stepping onto boost pads on the road must instantly apply a temporary velocity multiplier resulting in a short burst of extra speed.
- FR-10: Exactly 3 computer-controlled cars must spawn and participate in the race, adhering to road constraints, navigating curves, maintaining a straight-line top speed lower than the player's maximum, and capable of overtaking and being overtaken.
- FR-11: A start sequence must display a visual 3-2-1-GO countdown before allowing player or AI movement.
- FR-12: An on-screen HUD must display a lap counter (current lap out of 3), a race timer accurate to tenths of a second, the player's current position out of 4, a speedometer reflecting current velocity, and a minimap plotting the real-time coordinates of all 4 cars.
- FR-13: Crossing the finish line at the end of lap 3 must transition the game to a finish screen.
- FR-14: The finish screen must display the player's final race place, total race time, the all-time best race time retrieved from browser storage, and a restart button.
- FR-15: Clicking the restart button must reset all car positions, lap counters, timers, and race states back to the initial starting grid.
- FR-16: Best race times must be saved to browser local storage and loaded on application start; if no saved time exists, the best time display must default to an empty state or "--:--.--".

## 7. Non-Functional Requirements
- NFR-01: All keyboard input listeners must respond immediately without perceptible input lag during gameplay loops.
- NFR-02: The application must run entirely client-side with zero external backend or network dependencies.
- NFR-03: Text rendering and UI elements on the 800x600 canvas must maintain legibility against background elements.
- NFR-04: Local storage reads and writes for best times must execute safely without throwing unhandled exceptions if storage is restricted or disabled.
- NFR-05: The codebase must be written in TypeScript and bundled via Vite.

## 8. MVP Scope
- **Must Have:**
  - 800x600 HTML5 canvas rendering engine with pseudo-3D perspective road segments, curves, elevation, sky, horizon, and parallax background.
  - Player car rendering with rear view, tail lights, wheels, leaning physics, and controls (W/S/A/D/Arrows/Space).
  - 3 computer opponent cars with basic pathfinding, curve navigation, and overtaking capabilities.
  - Physics interactions: centrifugal curve forces, grass slowdown, boost pads, obstacle collisions, and screen shake.
  - 3-2-1-GO start countdown.
  - HUD including lap counter, race timer, position out of 4, speedometer, and minimap.
  - Finish screen with placement, race time, best time browser persistence, and restart button.
- **Should Have:**
  - Distinct scaling sprites for multiple types of roadside trees and warning signs.
- **Later:**
  - Additional track themes, multiplayer networking, sound effects, custom vehicle color selection, and operational business targets.

## 9. Success Metrics
- Percentage of initiated races that successfully complete all 3 laps to the finish screen.
- Average session length per user.
- Frequency of local best time updates stored in browser local storage.
- Ratio of wins to losses for players utilizing clean driving lines versus careless driving.

## 10. Assumptions
- The application uses Vite and TypeScript as specified in the project description.
- Rendering is performed exclusively on an 800x600 HTML5 canvas context without React or external UI libraries.
- Browser local storage is available for persisting the best race time.