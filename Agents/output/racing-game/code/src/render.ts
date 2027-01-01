import { COUNT, LAPS, LENGTH, MAX, SEG, State, lapOf, segAt, track } from './game';

const ROAD = 2000, DEPTH = 0.84, CAM = 1000, DRAW = 160;
type C = CanvasRenderingContext2D;

function poly(c: C, color: string, ...p: number[]) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.fill();
}
const box = (c: C, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h); };

// Drawn 100 units wide with its wheels on y = 0.
function car(c: C, x: number, y: number, w: number, color: string, lean = 0, brake = false) {
  c.save();
  c.translate(x, y);
  c.scale(w / 100, w / 100);
  box(c, 'rgba(0,0,0,.35)', -54, -6, 108, 10);
  box(c, '#111', -52, -24, 18, 24);
  box(c, '#111', 34, -24, 18, 24);
  c.rotate(lean * 0.06);
  poly(c, color, -48, -10, -46, -36, -30, -40, 30, -40, 46, -36, 48, -10);
  poly(c, color, -31, -39, -21, -60, 21, -60, 31, -39);
  poly(c, '#0f172a', -25, -40, -18, -55, 18, -55, 25, -40);
  box(c, '#222', -46, -45, 92, 5);
  box(c, brake ? '#ff5a3c' : '#a11', -41, -30, 20, 9);
  box(c, brake ? '#ff5a3c' : '#a11', 21, -30, 20, 9);
  box(c, '#eee', -10, -23, 20, 9);
  c.restore();
}

function prop(c: C, kind: string, x: number, y: number, w: number) {
  if (kind === 'tree') {
    box(c, '#6b4226', x - w * 0.04, y - w * 0.4, w * 0.08, w * 0.4);
    for (let i = 0; i < 3; i++)
      poly(c, i % 2 ? '#166534' : '#14532d', x - w * (0.3 - i * 0.05), y - w * (0.3 + i * 0.25),
        x, y - w * (0.75 + i * 0.25), x + w * (0.3 - i * 0.05), y - w * (0.3 + i * 0.25));
  } else {
    box(c, '#555', x - w * 0.03, y - w * 0.4, w * 0.06, w * 0.4);
    box(c, '#f8fafc', x - w * 0.3, y - w * 0.75, w * 0.6, w * 0.38);
    poly(c, '#dc2626', x - w * 0.18, y - w * 0.68, x + w * 0.18, y - w * 0.56, x - w * 0.18, y - w * 0.44);
  }
}

export function render(c: C, s: State, steer: number, braking: boolean, best: number | null) {
  const p = s.player;
  c.save();
  if (s.shake > 0) c.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);

  const sky = c.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, '#1e3a8a');
  sky.addColorStop(1, '#fbbf77');
  c.fillStyle = sky;
  c.fillRect(-10, -10, 820, 620);
  const drift = p.z * 0.002 + segAt(p.z).curve * 8;
  for (const [color, base, height, speed] of [['#4c5a8a', 320, 80, 0.4], ['#2f4858', 350, 50, 1]] as const)
    for (let i = -1; i < 7; i++) {
      const x = i * 180 - ((drift * speed) % 180);
      poly(c, color, x - 40, base, x + 90, base - height, x + 220, base, x + 220, 600, x - 40, 600);
    }

  const base = Math.floor(p.z / SEG), frac = (p.z % SEG) / SEG;
  const at = (n: number) => track[(base + n) % COUNT];
  const camZ = CAM * DEPTH;                       // camera sits this far behind the player
  const camY = CAM + at(0).y + (at(1).y - at(0).y) * frac;
  let curveX = 0, dx = -at(0).curve * frac, clip = 600;
  const view: { x: number; y: number; w: number; clip: number }[] = [];

  const project = (n: number, offset: number) => {
    const scale = DEPTH / Math.max(1, (n - frac) * SEG + camZ);
    return { x: 400 + scale * (-p.x * ROAD + offset) * 400, y: 300 - scale * (at(n).y - camY) * 300, w: scale * ROAD * 400 };
  };

  for (let n = 0; n < DRAW; n++) {
    const a = project(n, curveX), b = project(n + 1, curveX + dx);
    curveX += dx;
    dx += at(n).curve;
    view.push({ ...a, clip });
    if (b.y >= clip) continue;
    const odd = Math.floor((base + n) / 3) % 2;
    box(c, odd ? '#3f8f3a' : '#479c41', -10, b.y, 820, Math.min(a.y, clip) - b.y + 1);
    const band = (color: string, l: number, r: number) =>
      poly(c, color, a.x + a.w * l, a.y, a.x + a.w * r, a.y, b.x + b.w * r, b.y, b.x + b.w * l, b.y);
    band(odd ? '#e5e7eb' : '#dc2626', -1.12, 1.12);
    band((base + n) % COUNT < 3 ? '#fff' : odd ? '#52525b' : '#5b5b66', -1, 1);
    if (odd) { band('#f4f4f5', -0.35, -0.32); band('#f4f4f5', 0.32, 0.35); }
    if (at(n).boost) band(odd ? '#22d3ee' : '#0891b2', -0.8, 0.8);
    clip = b.y;
  }

  for (let n = DRAW - 1; n > 0; n--) {
    const v = view[n];
    c.save();
    c.beginPath();
    c.rect(-10, -10, 820, v.clip + 10);
    c.clip();
    const item = at(n).prop;
    if (item) prop(c, item.kind, v.x + v.w * item.x, v.y, v.w * 0.55);
    for (const r of s.rivals) {
      const ahead = ((((r.z - p.z) % LENGTH) + LENGTH) % LENGTH) + (p.z % SEG);
      if (Math.floor(ahead / SEG) === n) car(c, v.x + v.w * r.x, v.y, v.w * 0.42, r.color);
    }
    c.restore();
  }
  car(c, 400, 570, 210, p.color, steer, braking);
  c.restore();
  hud(c, s, best);
}

export const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

function text(c: C, value: string, x: number, y: number, size = 22, align: CanvasTextAlign = 'left') {
  c.font = `bold ${size}px monospace`;
  c.textAlign = align;
  c.fillStyle = '#000';
  c.fillText(value, x + 2, y + 2);
  c.fillStyle = '#fff';
  c.fillText(value, x, y);
}

function hud(c: C, s: State, best: number | null) {
  text(c, `LAP ${lapOf(s)}/${LAPS}`, 16, 32);
  text(c, `POS ${s.place}/4`, 16, 60);
  text(c, clock(s.time), 400, 32, 26, 'center');
  text(c, `${Math.round(s.player.speed / MAX * 240)} km/h`, 784, 580, 30, 'right');
  c.strokeStyle = '#fff';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(720, 70, 55, 40, 0, 0, Math.PI * 2);
  c.stroke();
  for (const car of [...s.rivals, s.player]) {
    const a = (car.z / LENGTH) * Math.PI * 2 - Math.PI / 2;
    box(c, car.color, 715 + Math.cos(a) * 55, 65 + Math.sin(a) * 40, 10, 10);
  }
  if (s.phase === 'countdown') text(c, String(Math.ceil(s.count)), 400, 250, 96, 'center');
  else if (s.time < 1) text(c, 'GO!', 400, 250, 96, 'center');
  if (s.phase === 'finished') {
    box(c, 'rgba(0,0,0,.75)', 200, 150, 400, 260);
    text(c, s.place === 1 ? 'YOU WIN!' : `FINISHED ${s.place} OF 4`, 400, 210, 36, 'center');
    text(c, `Time ${clock(s.time)}`, 400, 260, 24, 'center');
    text(c, `Best ${best === null ? '--' : clock(best)}`, 400, 295, 24, 'center');
    box(c, '#dc2626', 310, 330, 180, 50);
    text(c, 'RESTART (R)', 400, 363, 22, 'center');
  }
}
