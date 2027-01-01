import { createInitialState, updateGame } from './game';
import { loadBestTime } from './storage';
import { initInput } from './input';
import { renderGame } from './render';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';
import { GameState } from './types';

const canvas = document.createElement('canvas');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
canvas.style.display = 'block';
canvas.style.margin = '0 auto';
canvas.style.border = '1px solid #334155';
document.body.appendChild(canvas);

const ctx = canvas.getContext('2d')!;
const bestTime = loadBestTime();
const state = createInitialState(bestTime);

initInput(canvas);

let lastTime = performance.now();

function loop(now: number) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  updateGame(state, dt);
  renderGame(ctx, state);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

declare global {
  interface Window {
    __qa: {
      getState: () => GameState;
      setState: (partial: Partial<GameState>) => void;
    };
  }
}

window.__qa = {
  getState: () => JSON.parse(JSON.stringify(state)),
  setState: (partial: Partial<GameState>) => {
    Object.assign(state, partial);
  }
};