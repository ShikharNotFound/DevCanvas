export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  basic: boolean;
  dodge: boolean;
  special: boolean;
}

const KEYS: Record<string, keyof InputState> = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', Space: 'up',
  ArrowDown: 'down', KeyS: 'down',
  KeyJ: 'basic', KeyK: 'dodge', KeyL: 'special',
};

export const emptyInput = (): InputState => ({
  left: false, right: false, up: false, down: false, basic: false, dodge: false, special: false,
});

/** Calls onInput on every key press and release with the keys currently held. */
export function setupInput(canvas: HTMLCanvasElement, onInput: (input: InputState) => void): void {
  const held = emptyInput();
  const handle = (event: KeyboardEvent, down: boolean): void => {
    const name = KEYS[event.code];
    if (!name || (down && event.repeat)) return;
    event.preventDefault();
    held[name] = down;
    onInput({ ...held });
  };
  window.addEventListener('keydown', (e) => handle(e, true));
  window.addEventListener('keyup', (e) => handle(e, false));
  window.addEventListener('blur', () => {
    Object.assign(held, emptyInput());
    onInput({ ...held });
  });
  canvas.tabIndex = -1;
}
