# Design Document

## 1. Art Direction
The aesthetic is a "Hand-Drawn Storybook," utilizing a soft, warm color palette and organic, slightly imperfect line-work. Plants are represented as minimalist, whimsical SVG icons that evolve in complexity from a simple seed to a stylized bloom, ensuring a tactile and comforting experience.

## 2. Design Tokens
*   **Colors:**
    *   Background: `#FDFBF7` (Cream)
    *   Surface: `#FFFFFF` (White)
    *   Primary: `#5D737E` (Slate Blue)
    *   Accent: `#A3B18A` (Sage)
    *   Error: `#BC6C25` (Rust)
    *   Text: `#283618` (Dark Olive)
*   **Typography:**
    *   Font Stack: `'Segoe Print', 'Comic Sans MS', cursive`
    *   Sizes: H1 (24px), Body (16px), Small (12px)
*   **Spacing:** 4px, 8px, 16px, 24px, 32px
*   **Radius:** 12px (Cards), 20px (Buttons)
*   **Shadows:** `0 4px 6px -1px rgba(0,0,0,0.1)`

## 3. Screens & Layout
*   **Header:** Fixed top. Left: "Pocket Garden". Right: "Plants: [N] | Harvests: [N]".
*   **Main Grid:** 
    *   Desktop: 3-column masonry layout, 24px gap.
    *   Mobile: 1-column stack, 16px gap.
*   **Add Plant Form:** Centered modal overlay with input field and type selection (radio buttons with icons).
*   **Empty State:** Centered container with a large SVG pot icon and "Your garden is quiet. Plant a seed to begin."

## 4. Components & States
*   **Buttons:** Rounded pill shape, solid background.
    *   Default: `#A3B18A` (Sage)
    *   Hover: `#8A9A70`
    *   Disabled: `#E0E0E0`, text `#A0A0A0`
*   **Cards:** White background, 1px border `#E0E0E0`, 12px radius.
*   **Inputs:** 1px border, 8px padding. Error state: 2px border `#BC6C25`.
*   **Confirm Modal:** Dimmed background (`rgba(0,0,0,0.4)`), centered card with "Delete [Name]?" text and "Cancel"/"Confirm" buttons.

## 5. Characters & Objects
*   **Plant SVGs (All 64x64px):**
    *   **Seed:** A small brown oval with a curved line.
    *   **Sprout:** A vertical green line with two small leaves.
    *   **Bud:** A closed green bulb atop a stem.
    *   **Bloom (Sunflower):** Large yellow circle with brown center.
    *   **Bloom (Cactus):** Green rounded shape with small pink dots.
    *   **Bloom (Tulip):** Red bell-shaped petal structure.
*   **Pot Icon:** Simple U-shape with a horizontal rim, used for empty state.
*   **Ground Layer:** A subtle horizontal dashed line at the bottom of each card.

## 6. Motion & Feedback
| Animation | Trigger | Duration | Movement |
| :--- | :--- | :--- | :--- |
| Fade In | Card Load | 300ms | Opacity 0 to 1 |
| Grow | Water Click | 500ms | Scale up 1.0 to 1.1 |
| Burst | Harvest | 400ms | Scale 1.0 to 1.5, Opacity 1 to 0 |
| Shake | Error | 200ms | Horizontal translate -5px to +5px |

*Note: All transitions disabled if `prefers-reduced-motion` is active.*