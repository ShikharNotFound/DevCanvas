import type { GameState } from '../types';
import * as C from './constants';

/** basic = ground slam (jump or back away). special = charge (jump over it or dodge). */
export function updateBoss(state: GameState, dt: number, now = performance.now()): GameState {
  const p = state.player;
  const b = { ...state.boss };
  const s = dt / 1000;
  const enraged = b.hp < C.BOSS_MAX_HP / 2;
  let damage = 0;

  if (now < b.chargeUntil) {
    b.x = C.clamp(b.x + b.facing * C.CHARGE_SPEED * s, 50, C.WIDTH - 50);
    if (!b.chargeHit && Math.abs(p.x - b.x) < 55 && p.y > C.GROUND - 80) {
      damage = C.BOSS_DAMAGE.special;
      b.chargeHit = true;
    }
  } else if (!b.warningActive) {
    b.facing = Math.sign(p.x - b.x) || b.facing;
    if (Math.abs(p.x - b.x) > 70) b.x += b.facing * C.BOSS_SPEED * (enraged ? 1.5 : 1) * s;
  }

  if (b.warningActive && now >= b.warningUntil) {
    b.warningActive = false;
    if (b.pendingAttack === 'special') {
      b.chargeUntil = now + C.CHARGE_MS;
      b.chargeHit = false;
    } else if (Math.abs(p.x - b.x) < C.SLAM_RADIUS && p.y > C.GROUND - 50) {
      damage = C.BOSS_DAMAGE.basic;
    }
  }

  b.nextAttackInMs -= dt;
  if (b.nextAttackInMs <= 0) {
    b.nextAttackInMs = C.ATTACK_INTERVAL_MS * (enraged ? 0.7 : 1);
    b.warningActive = true;
    b.warningUntil = now + C.WARNING_MS;
    b.pendingAttack = Math.random() < 0.5 ? 'basic' : 'special';
  }

  if (!damage || now < p.invincibleUntil) return { ...state, boss: b };
  return {
    ...state,
    boss: b,
    player: { ...p, hp: Math.max(0, p.hp - damage), hurtAt: now },
    floatingTexts: [...state.floatingTexts, { text: `-${damage}`, x: p.x, y: p.y - 70, createdAt: now, color: '#f87171' }],
  };
}
