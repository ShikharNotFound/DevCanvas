# Design Document

## 1. Art Direction
Retro 16-bit arcade racer style featuring flat-shaded polygons, scanline aesthetics, and clean vector shapes drawn directly to the HTML5 canvas. Color palettes use high-contrast neon highlights against dark asphalt and vibrant terrain to ensure instant readability during fast-moving pseudo-3D perspective projection. Typography is strictly monospaced and pixel-aligned for authentic arcade telemetry.

## 2. Design Tokens
- **Colors:**
  - Sky Deep: `#0f172a` (Horizon background gradient top)
  - Sky Horizon: `#38bdf8` (Horizon background gradient bottom)
  - Parallax Hills: `#1e293b`
  - Asphalt Road: `#334155`
  - Road Striping: `#f8fafc` & `#ef4444` (Alternating segments)
  - Grass Terrain: `#15803d`
  - Boost Pad: `#22c55e` with `#a7f3d0` arrows
  - Hazard Obstacle: `#78350f` (Tree trunk), `#166534` (Tree leaves), `#dc2626` (Sign red)
  - Player Car Body: `#ef4444` (Red sports car), `#1e293b` (Windows/Details)
  - AI Car 1 Body: `#3b82f6` (Blue)
  - AI Car 2 Body: `#eab308` (Yellow)
  - AI Car 3 Body: `#a855f7` (Purple)
  - HUD Text & Borders: `#f8fafc` (Pure white/slate)
  - HUD Background: `rgba(15, 23, 42, 0.85)`
- **Font Stack:** `'Courier New', Courier, monospace, sans-serif`
- **Type Sizes:** 
  - Telemetry/Speed: 16px bold
  - HUD Labels / Lap Tracker: 14px bold
  - Countdown / Go: 64px bold
  - Finish Screen Title: 36px bold
- **Spacing Scale:** 8px base grid (8px, 16px, 24px, 32px)
- **Radius:** 4px for HUD cards and buttons
- **Shadows:** Drop shadow on UI panels: `0px 4px 6px rgba(0, 0, 0, 0.5)`

## 3. Screens & Layout
- **Game Canvas:** Fixed 800px width by 600px height, centered in viewport on desktop and scaled to fit mobile screens while maintaining aspect ratio.
- **Race HUD (Top & Corners):**
  - Top Left: Lap Counter (`LAP 1/3`), Race Timer (`00:00.0`). Position: x: 20px, y: 30px.
  - Top Right: Position Tracker (`POS 1/4`), Speedometer (`180 MPH`). Position: x: 600px, y: 30px.
  - Top Center (Minimap): 120px wide by 60px high radar displaying track loop and 4 colored dot coordinates. Position: x: 340px, y: 15px.
- **Countdown Overlay (Center):** Centered at x: 400px, y: 300px, displaying large scale numbers `3`, `2`, `1`, then `GO!`.
- **Finish Screen Overlay (Center):** 
  - Semi-transparent backdrop: `rgba(15, 23, 42, 0.9)`, covering full 800x600 canvas.
  - Modal Card: 480px wide by 360px high, centered at x: 160px, y: 120px.
  - Content inside modal: Title ("RACE COMPLETE"), Final Place ("1ST PLACE"), Race Time (`01:23.4`), Best Time (`01:20.1`), Restart Button (`[ PRESS ENTER OR CLICK TO RESTART ]`).

## 4. Components & States
- **Restart Button:** 
  - Default: Solid `#3b82f6` background, white 14px monospace text, 4px radius, size 240px wide by 44px high.
  - Hover: `#2563eb` background with 2px solid `#f8fafc` stroke.
  - Focus: Ring glow using `#60a5fa`.
  - Disabled: `#64748b` background, non-interactive.
- **Speedometer Bar:** Horizontal gauge filling from left to right, transitioning from `#38bdf8` (low speed) to `#ef4444` (top speed / boost).
- **Minimap Track:** Static grey circuit line (`#64748b`) with dynamic points plotted in player red (`#ef4444`) and AI colors.

## 5. Characters & Objects
- **Player Car (Behind-the-View Sprite):**
  - Chassis: Trapezoid polygon, base width 90px, top width 70px, height 45px, color `#ef4444`.
  - Rear Window: Dark polygon `#1e293b`, width 50px, height 18px.
  - Tail Lights: Two rectangles, 10px by 6px, glowing `#f97316`.
  - Wheels: Two side rectangles, 14px by 22px, color `#0f172a`.
  - Leaning offset: Shifts x-coordinates by up to ±12px when steering/drifting.
- **AI Cars (Opponent Sprites):**
  - Similar trapezoidal silhouette to player car, scaled via distance perspective, colored `#3b82f6`, `#eab308`, and `#a855f7`.
- **Roadside Objects & Hazards:**
  - Trees: Brown trunk (12px wide, 30px high), green foliage circle/triangle cluster (60px diameter).
  - Signs: White/red warning rectangles on wooden posts.
  - Boost Pads: Bright green stripes (`#22c55e`) embedded across road width.
  - Grass: Solid green side bands flanking the asphalt road segments.
- **Background & Ground:**
  - Sky: Vertical linear gradient from `#0f172a` to `#38bdf8` occupying top 45% of screen (y: 0 to 270).
  - Parallax Hills: Repeating wave polyline in `#1e293b` scrolling horizontally based on camera steering angle.
  - Road Segments: Trapezoidal slices computed via pseudo-3D projection from y: 270 to y: 600.

## 6. Motion & Feedback
| Animation | Trigger | Duration (ms) | What Moves |
| :--- | :--- | :--- | :--- |
| **Idle** | Game start / Countdown | Continuous | Background clouds, subtle vehicle engine vibration (±1px y-offset). |
| **Accelerate / Drive** | W / Up Arrow pressed | Continuous | Parallax background scrolls horizontally; road segments stream downward; speed lines emanate. |
| **Steering / Leaning** | A / D / Left / Right pressed | Continuous | Player car body translates horizontally and skews/leans toward turn apex. |
| **Drifting** | Spacebar held during turn | Continuous | Rear tires emit grey smoke particle sprites; car angle offsets sharply against velocity vector. |
| **Boost Pad Impact** | Crossing green road stripe | 1500 | Velocity multiplies by 1.5x; field-of-view stretches; cyan motion lines overlay canvas edges. |
| **Obstacle / Car Collision** | Hit tree, sign, or AI car | 300 | Canvas origin shakes randomly by ±8px on x and y axes; velocity drops by 50%. |
| **Grass Slowdown** | Driving off asphalt edge | Continuous | Vehicle speed capped at 40% of max; brown dust particle sprites kick up from tires. |
| **Start Countdown** | Level load / Restart | 4000 (1000 per step) | Numbers 3, 2, 1 scale down from 120px to 64px with fade-in/fade-out; "GO!" flashes bright green. |
| **Finish Screen Transition** | Crossing finish line on Lap 3 | 500 | Finish modal slides down from top screen edge (y: -360 to y: 120). |