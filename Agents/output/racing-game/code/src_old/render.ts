import { CANVAS_WIDTH, CANVAS_HEIGHT, SHAKE_MAGNITUDE } from './constants';
import { GameState, Car, ProjectedSegment } from './types';
import { computeProjection } from './camera';
import { renderHud } from './hud';

export function renderGame(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const { segments, horizonY } = computeProjection(state);
  const shakeX = state.shake.remaining > 0 ? (Math.random() - 0.5) * SHAKE_MAGNITUDE : 0;
  const shakeY = state.shake.remaining > 0 ? (Math.random() - 0.5) * SHAKE_MAGNITUDE : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 1. Sky & Background
  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, '#0f172a');
  skyGrad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, horizonY);

  // Parallax Hills
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(0, horizonY);
  for (let i = 0; i <= 10; i++) {
    ctx.lineTo(i * (CANVAS_WIDTH / 10), horizonY - 40 + Math.sin(i + state.player.position * 0.01) * 20);
  }
  ctx.lineTo(CANVAS_WIDTH, horizonY);
  ctx.fill();

  // 2. Road Segments (Painter's Algorithm: Back to Front)
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];
    renderSegment(ctx, seg, i);
  }

  // 3. AI Cars
  state.aiCars.forEach(car => {
    renderCar(ctx, car, segments);
  });

  // 4. Player Car
  renderCar(ctx, state.player, segments);

  ctx.restore();

  // 5. HUD
  renderHud(ctx, state);
}

function renderSegment(ctx: CanvasRenderingContext2D, seg: ProjectedSegment, index: number): void {
  const { p1, p2 } = seg;
  
  // Grass
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, p1.y, CANVAS_WIDTH, p2.y - p1.y);

  // Road
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(p1.x - p1.w, p1.y);
  ctx.lineTo(p1.x + p1.w, p1.y);
  ctx.lineTo(p2.x + p2.w, p2.y);
  ctx.lineTo(p2.x - p2.w, p2.y);
  ctx.fill();

  // Striping
  if (index % 2 === 0) {
    ctx.fillStyle = '#f8fafc';
    const w1 = p1.w * 0.05;
    const w2 = p2.w * 0.05;
    ctx.beginPath();
    ctx.moveTo(p1.x - w1, p1.y);
    ctx.lineTo(p1.x + w1, p1.y);
    ctx.lineTo(p2.x + w2, p2.y);
    ctx.lineTo(p2.x - w2, p2.y);
    ctx.fill();
  }
}

function renderCar(ctx: CanvasRenderingContext2D, car: Car, segments: ProjectedSegment[]): void {
  const segmentIndex = Math.floor(car.position / 200) % segments.length;
  const segment = segments[segmentIndex] || segments[0];
  if (!segment) return;

  const scale = segment.p1.y / CANVAS_HEIGHT;
  const x = segment.p1.x + (car.offset * segment.p1.w);
  const y = segment.p1.y;
  const w = 90 * scale;
  const h = 45 * scale;

  ctx.fillStyle = car.color;
  ctx.fillRect(x - w / 2, y - h, w, h);
  
  // Windows
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - w / 4, y - h * 0.8, w / 2, h * 0.4);
  
  // Wheels
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x - w / 2 - 5 * scale, y - h * 0.3, 14 * scale, 22 * scale);
  ctx.fillRect(x + w / 2 - 9 * scale, y - h * 0.3, 14 * scale, 22 * scale);
}