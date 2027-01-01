import { Keys, State, newState, update } from './game';
import { render } from './render';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const MAP: Record<string, keyof Keys> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right', Space: 'drift',
};
let keys: Keys = {};
let state = newState();
let best: number | null = null;
try { best = Number(localStorage.getItem('racing_best_time')) || null; } catch { /* storage blocked */ }

const restart = () => { state = newState(); keys = {}; };
addEventListener('keydown', e => {
  if (MAP[e.code]) { keys[MAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'KeyR' && state.phase === 'finished') restart();
});
addEventListener('keyup', e => { if (MAP[e.code]) keys[MAP[e.code]] = false; });
addEventListener('blur', () => { keys = {}; });
canvas.addEventListener('click', e => {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) * 800 / r.width, y = (e.clientY - r.top) * 600 / r.height;
  if (state.phase === 'finished' && x > 310 && x < 490 && y > 330 && y < 380) restart();
});

let last = performance.now();
requestAnimationFrame(function loop(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const was = state.phase;
  update(state, keys, dt);
  if (was === 'racing' && state.phase === 'finished' && (best === null || state.time < best)) {
    best = state.time;
    try { localStorage.setItem('racing_best_time', String(best)); } catch { /* storage blocked */ }
  }
  render(ctx, state, (keys.right ? 1 : 0) - (keys.left ? 1 : 0), !!keys.down, best);
  requestAnimationFrame(loop);
});

Object.assign(window, {
  __qa: { getState: () => structuredClone(state), setState: (part: Partial<State>) => Object.assign(state, part) },
});
