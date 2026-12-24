import { Plane, ObstaclePair, GameState } from './types';

export function clearCanvas(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.clearRect(0, 0, width, height);
}

export function renderBackground(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = '#87CEEB';
  ctx.fillRect(0, 0, width, height);
}

export function renderPlane(ctx: CanvasRenderingContext2D, plane: Plane): void {
  ctx.save();
  ctx.translate(plane.x, plane.y);
  ctx.rotate(plane.angle);
  
  ctx.fillStyle = '#FF4500';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-15, -10);
  ctx.lineTo(-15, 10);
  ctx.closePath();
  ctx.fill();
  
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.stroke();
  
  ctx.restore();
}

export function renderObstaclePair(ctx: CanvasRenderingContext2D, obstacle: ObstaclePair, canvasHeight: number): void {
  ctx.fillStyle = '#8B4513';
  ctx.fillRect(obstacle.x, 0, obstacle.width, obstacle.topHeight);
  ctx.fillRect(obstacle.x, obstacle.bottomY, obstacle.width, canvasHeight - obstacle.bottomY);
  
  ctx.strokeStyle = '#5D2E0A';
  ctx.lineWidth = 2;
  ctx.strokeRect(obstacle.x, 0, obstacle.width, obstacle.topHeight);
  ctx.strokeRect(obstacle.x, obstacle.bottomY, obstacle.width, canvasHeight - obstacle.bottomY);
}

export function renderUI(ctx: CanvasRenderingContext2D, state: GameState, score: number, highScore: number, width: number, height: number): void {
  ctx.fillStyle = '#000';
  ctx.font = '24px Arial';
  ctx.textAlign = 'center';

  if (state === 'READY') {
    ctx.fillText('Tap to Start', width / 2, height / 2);
  } else if (state === 'PLAYING') {
    ctx.fillText(`Score: ${score}`, width / 2, 40);
  } else if (state === 'GAMEOVER') {
    ctx.fillText('GAME OVER', width / 2, height / 2 - 40);
    ctx.fillText(`Score: ${score}`, width / 2, height / 2);
    ctx.fillText(`Best: ${highScore}`, width / 2, height / 2 + 40);
    ctx.fillText('Tap to Restart', width / 2, height / 2 + 80);
  }
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D, 
  width: number, 
  height: number, 
  state: GameState, 
  plane: Plane, 
  obstacles: ObstaclePair[], 
  score: number, 
  highScore: number
): void {
  clearCanvas(ctx, width, height);
  renderBackground(ctx, width, height);
  
  for (const obstacle of obstacles) {
    renderObstaclePair(ctx, obstacle, height);
  }
  
  renderPlane(ctx, plane);
  renderUI(ctx, state, score, highScore, width, height);
}