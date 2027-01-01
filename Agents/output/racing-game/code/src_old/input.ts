/**
 * src/input.ts
 *
 * Keyboard input tracking for the pseudo-3D arcade racer.
 *
 * The module owns a single mutable map of currently pressed logical controls and
 * exposes it through `getKeys()`. `initInput` installs the DOM listeners
 * (window keydown/keyup, window blur, canvas blur and document visibility
 * change) that keep that map in sync. Every physical key that maps to a logical
 * control is registered under both its canonical name and its raw alias, so
 * consumers can read either spelling from the returned record.
 *
 * Logical controls:
 *   up      - accelerate            (W / Up arrow)
 *   down    - brake / reverse       (S / Down arrow)
 *   left    - steer left            (A / Left arrow)
 *   right   - steer right           (D / Right arrow)
 *   space   - drift                 (Space)
 *   shift   - drift / boost modifier (Shift)
 *
 * The returned record is read-only by convention; callers should only read it.
 */

type CanonicalKey = 'up' | 'down' | 'left' | 'right' | 'space' | 'shift';

/** Live map of pressed controls. Canonical names plus raw aliases. */
const keys: Record<string, boolean> = {};

/** Physical KeyboardEvent.code -> logical control. */
const ALIASES: Record<string, CanonicalKey> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'space',
  ShiftLeft: 'shift',
  ShiftRight: 'shift',
};

/** Lower-cased event.key / legacy names -> logical control. */
const RAW_ALIASES: Record<string, CanonicalKey> = {
  up: 'up',
  w: 'up',
  arrowup: 'up',
  arrow_up: 'up',
  down: 'down',
  s: 'down',
  arrowdown: 'down',
  arrow_down: 'down',
  left: 'left',
  a: 'left',
  arrowleft: 'left',
  arrow_left: 'left',
  right: 'right',
  d: 'right',
  arrowright: 'right',
  arrow_right: 'right',
  space: 'space',
  ' ': 'space',
  spacebar: 'space',
  shift: 'shift',
};

const CANONICAL_KEYS: readonly CanonicalKey[] = [
  'up',
  'down',
  'left',
  'right',
  'space',
  'shift',
];

/** Keys whose default browser behaviour (scrolling, button activation) is suppressed. */
const PREVENT_DEFAULT: ReadonlySet<CanonicalKey> = new Set<CanonicalKey>([
  'up',
  'down',
  'left',
  'right',
  'space',
]);

let initialized = false;

/** Set (or clear) one logical control and every alias that maps to it. */
function setCanonical(canonical: CanonicalKey, pressed: boolean): void {
  keys[canonical] = pressed;
  for (const raw of Object.keys(RAW_ALIASES)) {
    if (RAW_ALIASES[raw] === canonical) {
      keys[raw] = pressed;
    }
  }
}

/** Release every tracked control (used on blur / tab switch / restart). */
function clearKeys(): void {
  for (const canonical of CANONICAL_KEYS) {
    setCanonical(canonical, false);
  }
}

/** Translate a keyboard event into a logical control, or null if unmapped. */
function resolveKey(event: KeyboardEvent): CanonicalKey | null {
  const code = event.code;
  if (code && Object.prototype.hasOwnProperty.call(ALIASES, code)) {
    return ALIASES[code];
  }

  const key = (event.key ?? '').toLowerCase();
  if (key && Object.prototype.hasOwnProperty.call(RAW_ALIASES, key)) {
    return RAW_ALIASES[key];
  }

  return null;
}

function onKeyDown(event: KeyboardEvent): void {
  const canonical = resolveKey(event);
  if (!canonical) {
    return;
  }

  if (PREVENT_DEFAULT.has(canonical)) {
    event.preventDefault();
  }

  // Auto-repeat is harmless: the state is already true.
  setCanonical(canonical, true);
}

function onKeyUp(event: KeyboardEvent): void {
  const canonical = resolveKey(event);
  if (!canonical) {
    return;
  }

  setCanonical(canonical, false);
}

/**
 * Install the global keyboard listeners for the game.
 *
 * Safe to call more than once: subsequent calls are ignored so listeners are
 * never duplicated. Listeners are attached to `window` so the game responds
 * even when the canvas itself does not hold focus, and released state is
 * cleared whenever the window loses focus or the document is hidden so a
 * released key can never get stuck "down".
 *
 * @param canvas The game canvas. Used for focus/blur bookkeeping; keyboard
 *               events themselves are captured at the window level.
 */
export function initInput(canvas: HTMLCanvasElement): void {
  if (initialized) {
    return;
  }
  initialized = true;

  window.addEventListener('keydown', onKeyDown, false);
  window.addEventListener('keyup', onKeyUp, false);
  window.addEventListener('blur', clearKeys, false);
  window.addEventListener('pointerdown', clearKeys, false);

  canvas.addEventListener('blur', clearKeys, false);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearKeys();
    }
  }, false);
}

/**
 * Return the current keyboard state.
 *
 * The record contains canonical keys (`up`, `down`, `left`, `right`, `space`,
 * `shift`) plus raw aliases (`w`/`a`/`s`/`d`, `arrowup`/`arrowdown`/
 * `arrowleft`/`arrowright`, `shiftleft`/`shiftright`, `space`, ` `, ...).
 * A value of `true` means the control is currently held down.
 */
export function getKeys(): Record<string, boolean> {
  return keys;
}