import type { GameState } from './types';
import { checkEnd, createInitialState, updateGame } from './game/state';
import { emptyInput, setupInput, type InputState } from './game/input';
import { playerAction } from './game/player';
import { render } from './game/render';
import { BOSS_MAX_HP, HEIGHT, PLAYER_MAX_HP, WIDTH } from './game/constants';

type PartialState = {
  phase?: GameState['phase'];
  player?: Partial<GameState['player']>;
  boss?: Partial<GameState['boss']>;
  floatingTexts?: GameState['floatingTexts'];
};

declare global {
  interface Window {
    __qa: { getState(): GameState; setState(partial: PartialState): void };
  }
}

let state = createInitialState();
let held: InputState = emptyInput();

const el = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

/** Throws, leaving the game unchanged, if any value is out of range. */
function validate(p: PartialState): void {
  const check = (name: string, value: unknown, max: number) => {
    if (value === undefined) return;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > max) {
      throw new Error(`${name} must be a number from 0 to ${max}`);
    }
  };
  if (p.phase !== undefined && !['menu', 'playing', 'victory', 'defeat'].includes(p.phase)) {
    throw new Error('invalid phase');
  }
  check('player.hp', p.player?.hp, PLAYER_MAX_HP);
  check('player.x', p.player?.x, WIDTH);
  check('player.y', p.player?.y, HEIGHT);
  check('boss.hp', p.boss?.hp, BOSS_MAX_HP);
  check('boss.x', p.boss?.x, WIDTH);
  check('boss.y', p.boss?.y, HEIGHT);
  check('boss.nextAttackInMs', p.boss?.nextAttackInMs, Number.MAX_SAFE_INTEGER);
  for (const value of Object.values(p.player?.cooldowns ?? {})) check('cooldown', value, Number.MAX_SAFE_INTEGER);
  if (p.floatingTexts !== undefined && !Array.isArray(p.floatingTexts)) throw new Error('floatingTexts must be an array');
}

/** Sync the page with the state. */
function draw(ctx: CanvasRenderingContext2D): void {
  const { phase, player, boss } = state;
  render(ctx, state);
  el('start-screen').classList.toggle('hidden', phase !== 'menu');
  el('end-screen').classList.toggle('hidden', phase !== 'victory' && phase !== 'defeat');
  el('end-message').textContent = phase === 'victory' ? 'Victory!' : 'Defeat!';
  el('hud').classList.toggle('hidden', phase !== 'playing');

  el('player-hp').textContent = String(player.hp);
  el('boss-hp').textContent = String(boss.hp);
  el('player-bar').style.width = `${(player.hp / PLAYER_MAX_HP) * 100}%`;
  el('boss-bar').style.width = `${(boss.hp / BOSS_MAX_HP) * 100}%`;

  for (const name of ['basic', 'dodge', 'special'] as const) {
    const ms = player.cooldowns[name];
    el(`${name}-cooldown`).textContent = (Math.ceil(ms / 100) / 10).toFixed(1);
    el(`${name}-cooldown-row`).classList.toggle('hidden', ms <= 0);
  }
}

export function initGame(): void {
  const canvas = el<HTMLCanvasElement>('game-canvas');
  const ctx = canvas.getContext('2d')!;
  const startButton = el<HTMLButtonElement>('start-button');
  const playAgainButton = el<HTMLButtonElement>('play-again-button');

  const start = (button: HTMLButtonElement): void => {
    state = { ...createInitialState(), phase: 'playing' };
    held = emptyInput();
    button.blur();
    startButton.disabled = true;
    draw(ctx);
  };
  startButton.addEventListener('click', () => start(startButton));
  playAgainButton.addEventListener('click', () => start(playAgainButton));

  setupInput(canvas, (input) => {
    const previous = held;
    held = input;
    if (state.phase !== 'playing') return;
    const now = performance.now();
    for (const action of ['basic', 'dodge', 'special'] as const) {
      if (input[action] && !previous[action]) state = playerAction(state, action, now);
    }
    state = checkEnd(state);
    draw(ctx);
  });

  window.__qa = {
    getState: () => structuredClone(state),
    setState(partial) {
      validate(partial);
      const player = { ...state.player, ...partial.player };
      player.cooldowns = { ...state.player.cooldowns, ...partial.player?.cooldowns };
      state = {
        phase: partial.phase ?? state.phase,
        player,
        boss: { ...state.boss, ...partial.boss },
        floatingTexts: partial.floatingTexts ?? state.floatingTexts,
      };
      draw(ctx);
    },
  };

  let last = performance.now();
  const loop = (): void => {
    const now = performance.now();
    const dt = Math.min(now - last, 100);       // a background tab must not jump ahead
    last = now;
    state = updateGame(state, dt, held);
    draw(ctx);
    requestAnimationFrame(loop);
  };
  draw(ctx);
  requestAnimationFrame(loop);
}

initGame();
