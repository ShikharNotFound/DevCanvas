import type { GameState } from '../types';
import type { InputState } from './input';
import * as C from './constants';

export function updatePlayer(state: GameState, dt: number, input: InputState): GameState {
  const p = state.player;
  const s = dt / 1000;
  const dir = Number(input.right) - Number(input.left);
  const facing = dir || p.facing;
  const rolling = performance.now() < p.invincibleUntil;
  let vy = input.up && p.y >= C.GROUND ? -C.JUMP_SPEED : p.vy;
  vy += C.GRAVITY * s;
  const y = Math.min(C.GROUND, p.y + vy * s);
  if (y >= C.GROUND) vy = 0;
  const x = C.clamp(p.x + (rolling ? facing * 2.5 : dir) * C.PLAYER_SPEED * s, 20, C.WIDTH - 20);
  const tick = (ms: number) => Math.max(0, ms - dt);
  const c = p.cooldowns;
  return {
    ...state,
    player: { ...p, x, y, vy, facing, moving: dir !== 0,
      cooldowns: { basic: tick(c.basic), dodge: tick(c.dodge), special: tick(c.special) } },
  };
}

export function playerAction(state: GameState, action: 'basic' | 'dodge' | 'special', now: number): GameState {
  const { player: p, boss } = state;
  if (p.cooldowns[action] > 0) return state;
  if (action === 'dodge') {
    return { ...state, player: { ...p, invincibleUntil: now + C.INVINCIBLE_MS,
      cooldowns: { ...p.cooldowns, dodge: C.DODGE_COOLDOWN_MS } } };
  }
  const { damage, cooldown } = C.ATTACKS[action];
  const player = { ...p, swingAt: now, heavy: action === 'special',
    cooldowns: { ...p.cooldowns, [action]: cooldown } };
  const ahead = (boss.x - p.x) * p.facing;
  if (ahead < -30 || ahead > C.REACH[action] || p.y < C.GROUND - 130) return { ...state, player };
  return {
    ...state,
    player,
    boss: { ...boss, hp: Math.max(0, boss.hp - damage), hurtAt: now },
    floatingTexts: [...state.floatingTexts, { text: `${damage}`, x: boss.x, y: boss.y - 90, createdAt: now, color: '#facc15' }],
  };
}
