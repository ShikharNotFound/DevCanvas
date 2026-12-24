export type GameState = 'READY' | 'PLAYING' | 'GAMEOVER';

export interface Plane {
  x: number;
  y: number;
  vy: number;
  radius: number;
  angle: number;
}

export interface ObstaclePair {
  id: number;
  x: number;
  width: number;
  topHeight: number;
  bottomY: number;
  scored: boolean;
}

export interface GameConfig {
  canvasWidth: number;
  canvasHeight: number;
  gravity: number;
  jumpImpulse: number;
  baseSpeed: number;
  maxSpeed: number;
  speedIncrementPerScore: number;
  speedScoreStep: number;
  spawnInterval: number;
  minGap: number;
  maxGap: number;
  planeRadius: number;
}