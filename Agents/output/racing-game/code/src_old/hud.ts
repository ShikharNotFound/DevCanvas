import { GameState } from './types';
import { TOTAL_LAPS } from './constants';
import { buildTrack } from './track';

const segments = buildTrack();
// Assume typical segment length of 200 meters
const TRACK_LENGTH = segments.length * 200;

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const t = Math.floor((seconds * 10) % 10);
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${t}`;
}

export function renderHud(ctx: CanvasRenderingContext2D, state: GameState): void {
  // Top panels background
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  
  // Left Panel
  ctx.beginPath();
  ctx.roundRect(15, 15, 180, 60, 4);
  ctx.fill();
  
  // Right Panel
  ctx.beginPath();
  ctx.roundRect(605, 15, 180, 60, 4);
  ctx.fill();

  // Typography for panels
  ctx.font = 'bold 14px "Courier New", Courier, monospace';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'left';
  
  // Left Panel Texts
  const currentLap = Math.min(state.lap, TOTAL_LAPS);
  ctx.fillText(`LAP ${currentLap}/${TOTAL_LAPS}`, 30, 38);
  ctx.fillText(`TIME ${formatTime(state.raceTime)}`, 30, 58);

  // Right Panel Texts
  // Calculate player's position (1st to 4th)
  const allCars = [state.player, ...state.aiCars];
  allCars.sort((a, b) => {
    if (a.lap !== b.lap) return b.lap - a.lap;
    return b.position - a.position;
  });
  const playerRank = allCars.findIndex(c => c.isPlayer) + 1;
  const suffix = playerRank === 1 ? 'ST' : playerRank === 2 ? 'ND' : playerRank === 3 ? 'RD' : 'TH';

  ctx.fillText(`POS ${playerRank}/${allCars.length}`, 620, 38);
  
  // Speedometer
  const speedMph = Math.floor(Math.max(0, state.player.speed * 2.237));
  ctx.fillText(`SPD ${speedMph} MPH`, 620, 58);

  // Speedometer Bar
  ctx.fillStyle = '#334155';
  ctx.fillRect(620, 64, 150, 4);
  const maxMph = 180;
  const speedRatio = Math.min(1, speedMph / maxMph);
  ctx.fillStyle = speedRatio > 0.8 ? '#ef4444' : '#38bdf8';
  ctx.fillRect(620, 64, 150 * speedRatio, 4);

  // Minimap Radar (x: 340, y: 15, width: 120, height: 60)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.beginPath();
  ctx.roundRect(340, 15, 120, 60, 4);
  ctx.fill();

  // Draw simplified track oval line inside minimap
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(400, 45, 45, 18, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Draw cars on minimap
  allCars.forEach(car => {
    const progress = (car.position % TRACK_LENGTH) / TRACK_LENGTH;
    const angle = progress * Math.PI * 2 - Math.PI / 2;
    const cx = 400 + Math.cos(angle) * 45;
    const cy = 45 + Math.sin(angle) * 18;
    
    ctx.fillStyle = car.isPlayer ? '#ef4444' : car.color;
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  });

  // Countdown Overlay
  if (state.phase === 'countdown') {
    const step = state.countdownValue;
    let label = '';
    let color = '#f8fafc';
    if (step === 3) label = '3';
    else if (step === 2) label = '2';
    else if (step === 1) label = '1';
    else if (step === 0) {
      label = 'GO!';
      color = '#22c55e';
    }

    if (label) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = color;
      ctx.font = 'bold 72px "Courier New", Courier, monospace';
      ctx.fillText(label, 400, 300);
      ctx.restore();
    }
  }

  // Finish Screen Overlay
  if (state.phase === 'finished') {
    // Backdrop
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(0, 0, 800, 600);

    // Modal Card (480x360, centered at x: 160, y: 120)
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(160, 120, 480, 360, 8);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Title
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 32px "Courier New", Courier, monospace';
    ctx.fillText('RACE COMPLETE', 400, 180);

    // Stats
    ctx.font = 'bold 18px "Courier New", Courier, monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`FINAL PLACE: ${playerRank}${suffix}`, 400, 240);
    ctx.fillText(`YOUR TIME: ${formatTime(state.raceTime)}`, 400, 280);

    const bestTimeStr = state.bestTime ? formatTime(state.bestTime) : '--:--.-';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`BEST TIME: ${bestTimeStr}`, 400, 320);

    // Restart Button (240x44, centered at x: 280, y: 375)
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.roundRect(280, 375, 240, 44, 4);
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 13px "Courier New", Courier, monospace';
    ctx.fillText('PRESS ENTER TO RESTART', 400, 402);
  }
}