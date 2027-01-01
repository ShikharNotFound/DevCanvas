import { describe, expect, it } from 'vitest';
import { Keys, newState, segAt, update } from './game';

function race(drive: (x: number, curve: number, s: ReturnType<typeof newState>) => Keys) {
  const s = newState();
  for (let i = 0; i < 60 * 300 && s.phase !== 'finished'; i++) update(s, drive(s.player.x, segAt(s.player.z).curve, s), 1 / 60);
  return s;
}

describe('race', () => {
  it('holds the cars during the countdown', () => {
    const s = newState();
    update(s, { up: true }, 1);
    expect(s.player.z).toBe(0);
  });
  it('can be won by a driver who steers well', () => {
    const s = race((x, curve, s) => {
      const ahead = s.rivals.find(r => r.z > s.player.z && r.z - s.player.z < 1500 && Math.abs(r.x - x) < 0.6);
      const line = ahead ? (ahead.x > 0 ? ahead.x - 0.75 : ahead.x + 0.75) : 0;
      const want = x - line - curve * 0.1;
      return { up: true, left: want > 0.05, right: want < -0.05 };
    });
    console.log('clean', s.phase, s.place, s.time.toFixed(1));
    expect(s.place).toBe(1);
  });
  it('is lost by a driver who never steers', () => {
    const s = race(() => ({ up: true }));
    console.log('careless', s.phase, s.place, s.time.toFixed(1));
    expect(s.place).toBeGreaterThan(1);
  });
});
