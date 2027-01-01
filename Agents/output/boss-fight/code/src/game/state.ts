import type { BossState, FloatingText, GameState, PlayerState } from '../types';
import { updateBoss } from './boss';
import { updatePlayer } from './player';
import type { InputState } from './input';
import { ATTACK_INTERVAL_MS, BOSS_MAX_HP, PLAYER_MAX_HP, TEXT_LIFETIME_MS } from './constants';

export type { BossState, FloatingText, GameState, InputState, PlayerState };

export function createInitialState(): GameState {
  return {
    phase: 'menu',
    player: { hp: PLAYER_MAX_HP, x: 150, y: 500, cooldowns: { basic: 0, dodge: 0, special: 0 }, invincibleUntil: 0, vy: 0, facing: 1, moving: false, swingAt: -1e9, heavy: false, hurtAt: -1e9 },
    boss: {
      hp: BOSS_MAX_HP, x: 650, y: 500, nextAttackInMs: ATTACK_INTERVAL_MS,
      warningActive: false, warningUntil: 0, pendingAttack: 'basic', facing: -1, chargeUntil: 0, chargeHit: false, hurtAt: -1e9,
    },
    floatingTexts: [],
  };
}

/** Ends the match as soon as either side reaches 0 HP. */
export function checkEnd(state: GameState): GameState {
  if (state.phase !== 'playing') return state;
  if (state.boss.hp <= 0) return { ...state, phase: 'victory' };
  if (state.player.hp <= 0) return { ...state, phase: 'defeat' };
  return state;
}

export function updateGame(state: GameState, dt: number, input: InputState): GameState {
  if (state.phase !== 'playing') return state;
  const now = performance.now();
  const next = updateBoss(updatePlayer(state, dt, input), dt, now);
  next.floatingTexts = next.floatingTexts.filter((t) => now - t.createdAt < TEXT_LIFETIME_MS);
  return checkEnd(next);
}

export function resetGame(_state: GameState): GameState {
  return createInitialState();
}
