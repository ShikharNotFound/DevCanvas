import type { GameState } from '../types';
import { BOSS_MAX_HP, GROUND, HEIGHT, SLAM_RADIUS, TEXT_LIFETIME_MS, WIDTH } from './constants';

type Ctx = CanvasRenderingContext2D;

function shape(c: Ctx, color: string, pts: number[]): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.fill();
}
const box = (c: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};

function arena(c: Ctx): void {
  const sky = c.createLinearGradient(0, 0, 0, GROUND);
  sky.addColorStop(0, '#120b2e');
  sky.addColorStop(1, '#7a2f4f');
  box(c, sky as unknown as string, 0, 0, WIDTH, HEIGHT);
  c.fillStyle = '#ffe9c4';
  c.beginPath();
  c.arc(640, 120, 46, 0, 7);
  c.fill();
  shape(c, '#2b1740', [0, GROUND, 120, 280, 260, GROUND, 380, 330, 520, GROUND, 650, 260, 800, GROUND]);
  box(c, '#3a2f3f', 0, GROUND, WIDTH, HEIGHT - GROUND);
  box(c, '#6b5a6e', 0, GROUND, WIDTH, 8);
  for (let x = 0; x < WIDTH; x += 80) {
    box(c, '#2a2230', x, GROUND + 8, 3, 40);
    box(c, '#2a2230', x + 40, GROUND + 48, 3, 52);
  }
  box(c, '#2a2230', 0, GROUND + 46, WIDTH, 3);
}

function knight(c: Ctx, p: GameState['player'], now: number): void {
  c.save();
  c.translate(p.x, p.y);
  c.scale(p.facing, 1);
  if (now < p.invincibleUntil) {          // dodge roll
    c.translate(0, -26);
    c.rotate((now / 300) * Math.PI * 2);
    c.translate(0, 26);
    c.globalAlpha = 0.6;
  }
  const hurt = now - p.hurtAt < 150;
  const step = p.moving && p.y >= GROUND ? Math.sin(now / 70) * 8 : 0;
  const bob = p.moving ? 0 : Math.sin(now / 300) * 1.5;
  shape(c, '#b91c1c', [-6, -44, -28 - Math.abs(step), -10, -8, -14]);     // cape
  box(c, '#1e293b', -10 + step, -16, 8, 16);
  box(c, '#1e293b', 2 - step, -16, 8, 16);
  box(c, hurt ? '#fff' : '#94a3b8', -12, -42 + bob, 24, 28);
  box(c, '#facc15', -12, -22 + bob, 24, 4);
  box(c, hurt ? '#fff' : '#cbd5e1', -11, -62 + bob, 22, 20);
  box(c, '#0f172a', 0, -55 + bob, 11, 4);
  shape(c, '#ef4444', [-4, -62, -16, -76, 6, -62]);                        // plume
  const t = (now - p.swingAt) / (p.heavy ? 280 : 180);
  const angle = t < 1 ? -2.2 + t * 3.4 : -0.7;
  if (t < 1) {
    c.strokeStyle = p.heavy ? 'rgba(125,211,252,0.85)' : 'rgba(255,255,255,0.7)';
    c.lineWidth = p.heavy ? 18 : 9;
    c.beginPath();
    c.arc(8, -32, p.heavy ? 78 : 52, -2.2, angle);
    c.stroke();
  }
  c.translate(8, -30);
  c.rotate(angle);
  box(c, '#78350f', -4, -3, 12, 6);
  box(c, '#facc15', 7, -9, 4, 18);
  shape(c, '#e2e8f0', [11, -4, p.heavy ? 62 : 46, 0, 11, 4]);
  c.restore();
}

function demon(c: Ctx, b: GameState['boss'], now: number): void {
  const slam = b.warningActive && b.pendingAttack === 'basic';
  const charging = now < b.chargeUntil;
  const enraged = b.hp < BOSS_MAX_HP / 2;
  const skin = now - b.hurtAt < 120 ? '#fff' : enraged ? '#c2185b' : '#7c3aed';
  c.save();
  c.translate(b.x, GROUND);
  c.scale(b.facing, 1);
  if (charging) c.rotate(0.3);
  const bob = Math.sin(now / 250) * 3;
  box(c, '#2e1065', -28, -30, 18, 30);
  box(c, '#2e1065', 10, -30, 18, 30);
  shape(c, skin, [-44, -90 + bob, 44, -90 + bob, 30, -26, -30, -26]);
  const armY = slam ? -150 : -76 + bob;                                     // raised before a slam
  box(c, skin, -62, armY, 20, 50);
  box(c, skin, 42, armY, 20, 50);
  box(c, skin, -26, -126 + bob, 52, 40);
  shape(c, '#fde68a', [-24, -120 + bob, -44, -156 + bob, -8, -126 + bob]);
  shape(c, '#fde68a', [24, -120 + bob, 44, -156 + bob, 8, -126 + bob]);
  box(c, enraged ? '#fef08a' : '#f87171', 0, -114 + bob, 8, 7);
  box(c, enraged ? '#fef08a' : '#f87171', 15, -114 + bob, 8, 7);
  box(c, '#1e1b4b', -2, -98 + bob, 24, 6);
  c.restore();
}

export function render(c: Ctx, state: GameState): void {
  const now = performance.now();
  const { player: p, boss: b } = state;
  c.save();
  const since = now - p.hurtAt;
  if (since < 220) c.translate(Math.sin(now) * (220 - since) / 20, Math.cos(now * 1.7) * (220 - since) / 30);
  arena(c);
  if (state.phase !== 'menu') {
    if (b.warningActive) {                 // danger zone
      const color = `rgba(251,146,60,${0.3 + 0.25 * Math.sin(now / 50)})`;
      if (b.pendingAttack === 'basic') box(c, color, b.x - SLAM_RADIUS, GROUND - 14, SLAM_RADIUS * 2, 22);
      else box(c, color, b.facing > 0 ? b.x : 0, GROUND - 70, b.facing > 0 ? WIDTH - b.x : b.x, 70);
    }
    demon(c, b, now);
    knight(c, p, now);
    c.font = 'bold 26px sans-serif';
    c.textAlign = 'center';
    for (const t of state.floatingTexts) {
      const age = Math.max(0, now - t.createdAt) / TEXT_LIFETIME_MS;
      if (age >= 1) continue;
      c.globalAlpha = 1 - age;
      for (let i = 0; age < 0.2 && i < 8; i++) {    // hit sparks
        const r = 12 + age * 220;
        box(c, t.color, t.x + Math.cos(i * 0.8) * r, t.y + 30 + Math.sin(i * 0.8) * r, 5, 5);
      }
      c.fillStyle = t.color;
      c.fillText(t.text, t.x, t.y - age * 40);
    }
  }
  c.restore();
}
