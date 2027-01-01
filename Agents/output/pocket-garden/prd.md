# Product Requirements Document

## 1. Overview
Pocket Garden is a web application that lets users grow virtual plants in a simple garden interface. Users can add seeds, water them through growth stages, harvest mature plants, and remove plants. All data persists across page reloads without requiring a login.

## 2. Goals
- Enable users to create a plant by entering a name and selecting a type.  
- Allow users to advance a plant through the defined growth stages by watering.  
- Let users harvest mature (Bloom) plants and track the total harvest count.  
- Provide the ability to delete any plant after confirmation.  

## 3. Target Users
- **Casual hobbyist** – wants a quick, low‑effort way to watch a plant grow; pain point is lack of time for complex games.  
- **Child or learner** – seeks an educational, visual experience of plant life cycles; pain point is confusing interfaces.  
- **Design‑focused user** – appreciates a storybook aesthetic and smooth animations; pain point is generic, bland UI.  

## 4. Key Features
- **Plant a Seed** — add a new plant with a name and type.  
  - Priority: P0  
- **Water Plant** — advance a plant one stage, with visual feedback.  
  - Priority: P0  
- **Harvest Plant** — remove a Bloom plant and increment the harvest counter.  
  - Priority: P0  
- **Remove Plant** — delete any plant after a confirmation prompt.  
  - Priority: P0  
- **Garden Summary** — display total plant count and harvest count.  
  - Priority: P0  
- **Persistent State** — keep plants, stages, and harvest count after reloads.  
  - Priority: P0  
- **Responsive Layout** — adapt the garden view to desktop and narrow phone widths.  
  - Priority: P1  
- **Reduced‑Motion Support** — detect system preference and scale back animations.  
  - Priority: P1  

## 5. User Flow
1. The user lands on the garden page and sees either the empty‑garden message or a list of existing plant cards.  
2. The user clicks “Add Plant”, enters a name, selects Sunflower, Cactus, or Tulip, and confirms.  
3. If the name is valid, a new plant card fades in; otherwise an inline error message appears.  
4. The user clicks the water button on a plant card; the plant animates, advances one stage, and the button disables when the plant reaches Bloom.  
5. When a plant is in Bloom, the user can click “Harvest”; the plant card bursts, the plant is removed, and the harvest count increments.  
6. The user may also click “Remove” on any plant; a confirmation dialog appears, and confirming deletes the plant.  
7. Throughout, the garden header updates the total plant count and harvest count.  
8. Reloading the page restores the garden to its last state.

## 6. Functional Requirements
- FR-01: The backend must accept a POST request to create a plant with fields `name` (string) and `type` (enum: sunflower, cactus, tulip).  
- FR-02: `name` must be a non‑empty string containing at least one non‑whitespace character and no more than 30 characters; otherwise the request is rejected with a validation error and no plant is saved.  
- FR-03: `type` must be exactly one of the three allowed values; invalid values cause a validation error.  
- FR-04: On successful creation, the plant is stored with stage set to `Seed` and a unique integer ID.  
- FR-05: The backend must provide a GET endpoint that returns all plants ordered by creation time, each with `id`, `name`, `type`, and `stage`.  
- FR-06: The backend must accept a PATCH request to water a plant identified by its `id`.  
- FR-07: Watering changes the plant’s `stage` from Seed → Sprout → Bud → Bloom; if already Bloom, the request is rejected with a validation error and no change.  
- FR-08: After a plant reaches Bloom, the water action is disabled in the UI; the backend still validates and rejects further water requests.  
- FR-09: The backend must accept a DELETE request to harvest a plant identified by its `id` only if its `stage` is Bloom.  
- FR-10: Harvesting removes the plant record and atomically increments a single integer `harvest_count` stored in the database.  
- FR-11: The backend must accept a DELETE request to remove any plant (non‑harvest) after confirmation; the request succeeds regardless of stage.  
- FR-12: The GET endpoint must also return the current `harvest_count`.  
- FR-13: All responses must be JSON objects with explicit field names; on error, the response includes an `error` field with a human‑readable message.  
- FR-14: The SQLite database file is created on first run and persists in the server’s working directory.  
- FR-15: On server start, if the database schema is missing, it is created with tables for `plants` (id PK, name, type, stage) and `metadata` (key, value) for `harvest_count`.  
- FR-16: The frontend must validate the name field client‑side with the same rules as FR-02 before sending the request.  
- FR-17: When validation fails client‑side, an inline error message is displayed and the request is not sent.  
- FR-18: The plant card UI must display the correct SVG shape for the plant’s type and current stage.  
- FR-19: The water button is hidden or disabled when the plant’s stage is Bloom.  
- FR-20: The harvest button is visible only when the plant’s stage is Bloom.  
- FR-21: The remove button is always visible; clicking it opens a modal with “Confirm” and “Cancel”. Selecting “Confirm” triggers the delete request.  
- FR-22: After any mutation (create, water, harvest, remove), the frontend refreshes the garden view by re‑fetching the GET endpoint.  
- FR-23: The empty‑garden message with an SVG pot is shown only when the GET endpoint returns zero plants.  
- FR-24: The UI must detect the CSS media query `prefers-reduced-motion` and, when true, skip all CSS/JS animation classes.  
- FR-25: All input fields must have `maxlength="30"` attributes to enforce the server limit client‑side.

## 7. Non-Functional Requirements
- Input validation must be performed both client‑side (HTML/TS) and server‑side (FastAPI Pydantic models).  
- All API responses use `application/json` content type and UTF‑8 encoding.  
- The frontend must work on the latest stable releases of Chrome, Firefox, Safari, and Edge on desktop and iOS/Android browsers.  
- Accessibility: all interactive elements have accessible names, focus order is logical, and color contrast meets WCAG AA.  
- SVG graphics must have `role="img"` and appropriate `aria-label` describing plant type and stage.  
- Data stored in SQLite must be protected from SQL injection via parameterized queries (FastAPI ORM or raw statements with placeholders).  
- The application must not expose any authentication or session cookies; CSRF protection is not required due to same‑origin POSTs from the SPA.  

## 8. MVP Scope
- **Must Have**
  - Plant a Seed
  - Water Plant with stage progression
  - Harvest Plant and update harvest count
  - Remove Plant with confirmation
  - Garden Summary (plant count, harvest count)
  - Persistent State via SQLite
  - Empty‑garden message
- **Should Have**
  - Responsive layout for desktop and narrow phone
  - Reduced‑motion detection
  - Basic SVG shapes for each plant type and stage
- **Later**
  - Full animation suite (sway, water drops, growth transition, petal burst, card fade/slide)
  - Themed storybook styling beyond basic colors and fonts
  - Internationalization / localization
  - Export/Import garden data
  - Advanced accessibility testing tools

## 9. Success Metrics
1. **Plant Creation Success Rate** – % of submitted plant forms that result in a stored plant (target ≥ 98%).  
2. **Harvest Count Accuracy** – after 100 random harvest actions, the displayed harvest count matches the backend count 100% of the time.  
3. **Persistence Validation** – after a page reload, ≥ 99% of plants and the harvest count remain unchanged.  
4. **Validation Error Visibility** – 100% of empty or whitespace‑only name submissions show the inline error message.  
5. **Responsive Rendering** – visual regression tests confirm correct layout on at least one desktop width (≥1024 px) and one phone width (≤375 px).

## 10. Assumptions
- Plant name length limit is 30 characters (assumed for UI constraints).  
- The FastAPI backend will run on a single process with a local SQLite file; no clustering is required.  
- All API endpoints return JSON; no other content types are needed.  
- The frontend build uses Vite with TypeScript; no additional frameworks (e.g., React) are assumed.  
- System‑level reduced‑motion preference is accessed via the CSS media query `prefers-reduced-motion`.  
- No user authentication or multi‑user isolation is required.