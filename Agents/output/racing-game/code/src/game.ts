export const SEG = 200, COUNT = 900, LENGTH = SEG * COUNT, LAPS = 3, MAX = 8000;

export interface Seg { curve: number; y: number; boost: boolean; prop?: { x: number; kind: 'tree' | 'sign' } }
export interface Car { z: number; x: number; speed: number; pace: number; lane: number; color: string }
export interface Keys { up?: boolean; down?: boolean; left?: boolean; right?: boolean; drift?: boolean }

const CURVES = [[60, 160, 3], [220, 300, -4], [380, 500, 2], [560, 640, -5], [700, 820, 4]];

export const track: Seg[] = Array.from({ length: COUNT }, (_, i) => {
  const a = (i / COUNT) * Math.PI * 2;
  const c = CURVES.find(([s, e]) => i >= s && i < e);
  return {
    curve: c ? c[2] * Math.sin(((i - c[0]) / (c[1] - c[0])) * Math.PI) : 0,
    y: 1400 * Math.sin(a * 3) + 500 * Math.sin(a * 7),
    boost: i % 220 >= 200 && i % 220 < 208,
    prop: i % 9 === 0 ? { x: (i % 2 ? 1 : -1) * (1.5 + (i % 5) * 0.15), kind: i % 63 === 0 ? 'sign' : 'tree' } : undefined,
  };
});

export const segAt = (z: number) => track[Math.floor((((z % LENGTH) + LENGTH) % LENGTH) / SEG)];

export function newState() {
  return {
    phase: 'countdown' as 'countdown' | 'racing' | 'finished',
    count: 3, time: 0, shake: 0, boost: 0, place: 4,
    player: { z: 0, x: 0, speed: 0, pace: 1, lane: 0, color: '#e23b3b' } as Car,
    rivals: [['#3b82f6', 0.95, -0.6], ['#facc15', 0.97, 0.6], ['#a855f7', 0.99, 0]].map(
      ([color, pace, lane], i) => ({ z: 600 * (i + 1), x: lane, speed: 0, pace, lane, color }) as Car),
  };
}
export type State = ReturnType<typeof newState>;

export const position = (s: State) => 1 + s.rivals.filter(r => r.z > s.player.z).length;
export const lapOf = (s: State) => Math.min(LAPS, Math.floor(s.player.z / LENGTH) + 1);

export function update(s: State, keys: Keys, dt: number): void {
  if (s.phase === 'countdown') {
    s.count -= dt;
    if (s.count <= 0) s.phase = 'racing';
    return;
  }
  const p = s.player, seg = segAt(p.z), pct = p.speed / MAX;
  const racing = s.phase === 'racing';
  if (racing) s.time += dt;
  s.shake = Math.max(0, s.shake - dt);
  s.boost = seg.boost && Math.abs(p.x) < 1 ? 1.5 : Math.max(0, s.boost - dt);

  const steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  p.x += steer * (keys.drift ? 3 : 2) * Math.min(1, pct) * dt;
  p.x -= seg.curve * pct * pct * 0.33 * dt;
  p.x = Math.max(-2.2, Math.min(2.2, p.x));

  const limit = MAX * (s.boost > 0 ? 1.3 : 1) * (Math.abs(p.x) > 1 ? 0.4 : 1);
  const accel = !racing || keys.down ? -7000 : s.boost > 0 ? 5000 : keys.up ? 2600 : -1800;
  p.speed += (accel - (keys.drift ? 500 : 0)) * dt;
  if (p.speed > limit) p.speed = Math.max(limit, p.speed - 6000 * dt);
  p.speed = Math.max(0, p.speed);
  p.z += p.speed * dt;

  for (const r of s.rivals) {
    r.speed = Math.min(MAX * r.pace, r.speed + 2400 * dt);
    r.z += r.speed * dt;
    const gap = r.z - p.z;
    // Move aside when closing on the player from behind, otherwise hold the lane.
    const target = gap < 0 && gap > -1200 ? (p.x > 0 ? p.x - 0.8 : p.x + 0.8) : r.lane;
    r.x += Math.max(-dt, Math.min(dt, target - r.x));
    if (racing && gap > 0 && gap < 220 && Math.abs(r.x - p.x) < 0.45 && p.speed > r.speed) {
      p.speed = r.speed * 0.7;
      s.shake = 0.3;
    }
  }

  const prop = seg.prop;
  if (prop && Math.abs(p.x - prop.x) < 0.3) {
    p.speed = Math.min(p.speed, MAX * 0.15);
    p.x -= Math.sign(prop.x) * 0.35;
    s.shake = 0.4;
  }

  if (racing) {
    s.place = position(s);
    if (p.z >= LENGTH * LAPS) s.phase = 'finished';
  }
}
