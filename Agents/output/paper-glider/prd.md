# Product Requirements Document

## 1. Overview
Paper Plane Fly is a single-player, frontend-only tap-to-fly browser game developed with TypeScript, Vite, and HTML canvas. The player controls a paper plane navigating through vertical gaps between stacks of books. The game provides instant casual gameplay directly in the browser without backend dependencies, account creation, or external media assets.

## 2. Goals
- Allow players to control paper plane elevation using spacebar, mouse click, or screen tap inputs.
- Allow players to score points by navigating through gaps between book stacks without colliding.
- Allow players to view current scores, persisted high scores, and start or game-over state screens with instant restart capability.

## 3. Target Users
- **Desktop Browser Gamers**: Users playing casual games on desktop computers. Goal: Quick, responsive keyboard or mouse gameplay. Main pain point: Games requiring large downloads, plugins, or account registration.
- **Mobile Web Gamers**: Users playing casual games on touch devices. Goal: Simple one-touch tap controls on mobile browsers. Main pain point: Complex controls or poor touch responsiveness on mobile web.

## 4. Key Features
- **Programmatic Canvas Renderer** — Draws all game elements (plane, book stacks, boundaries, background, and UI text) entirely using HTML Canvas 2D API code without external image or audio files.
- Priority: P0
- Renders visuals procedurally on every frame update.

- **Tap-to-Fly Physics Engine** — Simulates downward gravity pull and upward thrust impulses.
- Priority: P0
- Applies constant downward acceleration to the plane, while spacebar, mouse click, or touch tap inputs trigger fixed upward impulse velocity.

- **Obstacle & Collision System** — Spawns moving book stacks with passage gaps and detects collisions.
- Priority: P0
- Continuously moves upper and lower book stacks towards the plane and triggers game over upon contact with obstacles, floor, or ceiling boundaries.

- **Score & High Score Persistence** — Tracks active score and saves the top score locally.
- Priority: P0
- Increments score by 1 upon passing each book stack and persists the highest score in browser local storage.

- **Game State Manager** — Controls transitions between Start, Playing, and Game Over screens.
- Priority: P0
- Manages state machine flow and handles input-driven game restarts.

- **Dynamic Speed Progression** — Gradually increases obstacle movement speed as points increase.
- Priority: P1
- Increases leftward obstacle movement velocity based on the current score threshold.

## 5. User Flow
1. User loads the web application and sees the Start Screen on the canvas showing the game title, saved high score, and start prompt.
2. User triggers an input by pressing the Spacebar, clicking the primary mouse button, or tapping the screen.
3. The game state changes to Playing; the paper plane appears at the default position and begins falling under gravity.
4. User presses Space, clicks, or taps to boost the paper plane upward to steer through gaps between upper and lower book stacks.
5. The paper plane clears a pair of book stacks, and the active score counter increases by 1 point.
6. The paper plane contacts a book stack, upper ceiling, or lower floor boundary.
7. The game state instantly switches to Game Over, displaying final score, highest score, and a restart prompt.
8. User presses Space, clicks, or taps to trigger a reset and start a new round immediately.

## 6. Functional Requirements
- **FR-01**: Input registration — System must listen for keydown events (`Space`), mouse click events (`click`), and touch events (`touchstart`). Valid inputs must apply upward velocity during `PLAYING` state and trigger state transitions during `READY` or `GAMEOVER` states.
- **FR-02**: State management — System must maintain three game states: `READY`, `PLAYING`, and `GAMEOVER`. Default initial state is `READY`.
- **FR-03**: Physics calculation — In `PLAYING` state, system must add a default downward gravity constant of 0.4 pixels/frame² to vertical velocity. Input events must set vertical velocity to a fixed upward value of -7.5 pixels/frame.
- **FR-04**: Canvas boundary collision — System must trigger `GAMEOVER` state if plane center y-coordinate minus plane radius is <= 0 (ceiling) or if plane center y-coordinate plus plane radius is >= canvas height (floor).
- **FR-05**: Obstacle generation — System must spawn upper and lower book stack rectangle pairs off-screen at fixed interval distance of 250 pixels. Each pair must contain a vertical gap between 130 and 180 pixels high, positioned randomly within canvas vertical bounds.
- **FR-06**: Obstacle movement and speed — Active book stacks must move leftward at a base speed of 2.5 pixels per frame. For every 5 points scored, leftward speed must increase by 0.2 pixels per frame, up to a maximum limit of 6.0 pixels per frame.
- **FR-07**: Obstacle collision detection — System must perform bounding box collision detection between plane bounds and active book stack rectangles on every frame. If an overlap occurs, state must transition to `GAMEOVER` immediately.
- **FR-08**: Score tracking — System must increment score integer by 1 exactly once per obstacle pair when the x-coordinate of the plane center exceeds the right edge x-coordinate of that obstacle pair.
- **FR-09**: High score storage — Upon entering `GAMEOVER` state, system must compare current score to integer value stored in `localStorage` key `paper_plane_highscore`. If current score is greater, `localStorage` must update with current score value. If `localStorage` is missing or empty, default high score is 0.
- **FR-10**: Asset-free canvas rendering — System must render plane, book stacks, score text, and background procedurally using standard canvas drawing methods (`fillRect`, `beginPath`, `arc`, `fillText`, `stroke`). No image file formats (PNG, JPG, SVG) or audio formats (MP3, WAV) shall be imported or requested.
- **FR-11**: UI text overlay — Ready screen must display text "Paper Plane Fly" and "Press Space, Click, or Tap to Start". Game Over screen must display text "Game Over", "Score: [N]", "Best: [N]", and "Press Space, Click, or Tap to Restart".

## 7. Non-Functional Requirements
- **NFR-01**: Frame execution rate — Game update loop must execute using `requestAnimationFrame` targeting 60 frames per second.
- **NFR-02**: Input response time — State updates and velocity adjustments in response to user inputs must execute within 16 milliseconds of event dispatch.
- **NFR-03**: Browser compatibility — Code must run without unhandled errors on current versions of Chrome, Firefox, Safari, and Edge.
- **NFR-04**: Local storage error safety — If `localStorage` is disabled or throws an exception, system must fail gracefully by maintaining high score in runtime memory for the active session without throwing uncaught exceptions.
- **NFR-05**: Canvas accessibility — The HTML canvas element must contain an `aria-label="Paper Plane Game"` attribute and `tabindex="0"` for keyboard focusability.

## 8. MVP Scope
### Must Have
- Canvas drawing routines for paper plane, book stack obstacles, floor, ceiling, and text.
- Physics engine handling constant gravity and upward impulses.
- Obstacle generation with random vertical gap placement.
- Collision detection for canvas boundaries and obstacle bounds.
- Score counter and `localStorage` high score saving.
- Start, Playing, and Game Over state control logic.
- Support for Spacebar, mouse click, and touch screen inputs.

### Should Have
- Dynamic obstacle speed scaling as score increases.
- Rotation of paper plane rendering angle based on current vertical velocity (-20 degrees when rising to +45 degrees when diving).

### Later
- Synthesized web audio sound effects generated programmatically via Web Audio API.
- Multiple selectable paper plane color themes.
- Global online leaderboard service integration.
- Mobile device orientation layout optimization.

## 9. Success Metrics
- Average number of games played per active session.
- Percentage of users who complete at least 3 game rounds per session.
- Return user rate indicated by existing high score values present in `localStorage` on page load.
- Median high score achieved across total recorded sessions.

## 10. Assumptions
- The application uses TypeScript, Vite, and HTML Canvas API as specified in the project description.
- No server, database, or external network requests are included or required.
- Visual elements are fully drawn programmatically with basic shapes, lines, and canvas text styles.
- Target viewport size supports standard canvas dimensions of 400x600 pixels or responsive scaling maintaining a 2:3 aspect ratio.