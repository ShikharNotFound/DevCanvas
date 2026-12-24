import { GameState, Plane, ObstaclePair, GameConfig } from './types';
import {
  createInitialPlane,
  applyJump,
  updatePlanePhysics,
  calculateObstacleSpeed,
  spawnObstaclePair,
  updateObstacles,
  checkBoundaryCollision,
  checkAnyObstacleCollision,
  updateScore,
} from './physics';
import { renderGameFrame } from './renderer';
import { getHighScore, saveHighScore } from './storage';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private config: GameConfig;
  private state: GameState;
  private plane: Plane;
  private obstacles: ObstaclePair[];
  private score: number;
  private highScore: number;
  private nextObstacleId: number;
  private animationFrameId: number | null;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundClick: () => void;
  private boundTouch: (e: TouchEvent) => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is not available');
    }
    this.ctx = ctx;
    this.config = {
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      gravity: 0.4,
      jumpImpulse: -7.5,
      baseSpeed: 2.5,
      maxSpeed: 6.0,
      speedIncrementPerScore: 0.2,
      speedScoreStep: 5,
      spawnInterval: 250,
      minGap: 150,
      maxGap: 200,
      planeRadius: 15,
    };
    this.state = 'READY';
    this.plane = createInitialPlane(this.config);
    this.obstacles = [];
    this.score = 0;
    this.highScore = getHighScore();
    this.nextObstacleId = 1;
    this.animationFrameId = null;
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundClick = this.handleClick.bind(this);
    this.boundTouch = this.handleTouch.bind(this);
  }

  public init(): void {
    this.state = 'READY';
    this.plane = createInitialPlane(this.config);
    this.obstacles = [];
    this.score = 0;
    this.highScore = getHighScore();
    this.nextObstacleId = 1;
    this.renderFrame();
    window.addEventListener('keydown', this.boundKeyDown);
    this.canvas.addEventListener('click', this.boundClick);
    this.canvas.addEventListener('touchstart', this.boundTouch, { passive: true });
  }

  public handleInput(): void {
    if (this.state === 'READY') {
      this.startGame();
    } else if (this.state === 'PLAYING') {
      this.plane = applyJump(this.plane, this.config);
    } else if (this.state === 'GAMEOVER') {
      this.restartGame();
    }
  }

  public startLoop(): void {
    if (this.animationFrameId !== null) {
      return;
    }
    const loop = () => {
      this.tick();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }

  public stopLoop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public destroy(): void {
    this.stopLoop();
    window.removeEventListener('keydown', this.boundKeyDown);
    this.canvas.removeEventListener('click', this.boundClick);
    this.canvas.removeEventListener('touchstart', this.boundTouch);
  }

  public getState(): GameState {
    return this.state;
  }

  public getScore(): number {
    return this.score;
  }

  public getHighScore(): number {
    return this.highScore;
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      this.handleInput();
    }
  }

  private handleClick(): void {
    this.handleInput();
  }

  private handleTouch(e: TouchEvent): void {
    e.preventDefault();
    this.handleInput();
  }

  private startGame(): void {
    this.state = 'PLAYING';
    this.plane = createInitialPlane(this.config);
    this.obstacles = [];
    this.score = 0;
    this.nextObstacleId = 1;
    this.startLoop();
  }

  private restartGame(): void {
    this.state = 'READY';
    this.plane = createInitialPlane(this.config);
    this.obstacles = [];
    this.score = 0;
    this.nextObstacleId = 1;
    this.renderFrame();
  }

  private tick(): void {
    if (this.state !== 'PLAYING') {
      return;
    }

    this.plane = updatePlanePhysics(this.plane, this.config);

    const speed = calculateObstacleSpeed(this.score, this.config);
    this.obstacles = updateObstacles(this.obstacles, speed);

    const lastObstacle = this.obstacles[this.obstacles.length - 1];
    if (!lastObstacle || this.canvas.width - lastObstacle.x >= this.config.spawnInterval) {
      const newObstacle = spawnObstaclePair(this.nextObstacleId, this.config);
      this.obstacles.push(newObstacle);
      this.nextObstacleId++;
    }

    this.obstacles = this.obstacles.filter((o) => o.x + o.width > 0);

    const scoreResult = updateScore(this.plane, this.obstacles, this.score);
    this.score = scoreResult.newScore;
    this.obstacles = scoreResult.updatedObstacles;

    if (checkBoundaryCollision(this.plane, this.config) || checkAnyObstacleCollision(this.plane, this.obstacles)) {
      this.state = 'GAMEOVER';
      this.highScore = saveHighScore(this.score);
      this.stopLoop();
    }

    this.renderFrame();
  }

  private renderFrame(): void {
    renderGameFrame(
      this.ctx,
      this.config.canvasWidth,
      this.config.canvasHeight,
      this.state,
      this.plane,
      this.obstacles,
      this.score,
      this.highScore
    );
  }
}