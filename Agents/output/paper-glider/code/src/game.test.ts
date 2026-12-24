import { describe, it, expect } from 'vitest';
import { GameConfig } from './types';
import {
  createInitialPlane,
  applyJump,
  updatePlanePhysics,
  calculateObstacleSpeed,
  spawnObstaclePair,
  updateObstacles,
  checkBoundaryCollision,
  checkObstacleCollision,
  checkAnyObstacleCollision,
  updateScore
} from './physics';

const mockConfig: GameConfig = {
  canvasWidth: 800,
  canvasHeight: 600,
  gravity: 0.4,
  jumpImpulse: -7.5,
  baseSpeed: 2.5,
  maxSpeed: 6.0,
  speedIncrementPerScore: 0.2,
  speedScoreStep: 5,
  spawnInterval: 250,
  minGap: 120,
  maxGap: 180,
  planeRadius: 15.0
};

describe('Paper Plane Physics and Collisions', () => {
  it('should create an initial plane at the correct starting coordinates', () => {
    const plane = createInitialPlane(mockConfig);
    expect(plane.x).toBe(80.0);
    expect(plane.y).toBe(mockConfig.canvasHeight / 2);
    expect(plane.vy).toBe(0);
    expect(plane.radius).toBe(15.0);
    expect(plane.angle).toBe(0);
  });

  it('should apply jump impulse when applyJump is called', () => {
    let plane = createInitialPlane(mockConfig);
    plane = applyJump(plane, mockConfig);
    expect(plane.vy).toBe(-7.5);
  });

  it('should update plane physics by applying gravity to vertical velocity and updating vertical position', () => {
    let plane = createInitialPlane(mockConfig);
    plane.vy = -5.0;
    const initialY = plane.y;
    plane = updatePlanePhysics(plane, mockConfig);
    
    // vy = vy + gravity => -5.0 + 0.4 = -4.6
    expect(plane.vy).toBeCloseTo(-4.6, 5);
    // y = y + vy => initialY - 4.6
    expect(plane.y).toBeCloseTo(initialY - 4.6, 5);
  });

  it('should calculate obstacle speed based on score and configuration rules', () => {
    // Score < 5: Speed should be baseSpeed (2.5)
    expect(calculateObstacleSpeed(0, mockConfig)).toBe(2.5);
    expect(calculateObstacleSpeed(4, mockConfig)).toBe(2.5);

    // Score = 5: Speed should be 2.5 + 1 * 0.2 = 2.7
    expect(calculateObstacleSpeed(5, mockConfig)).toBe(2.7);

    // Score = 10: Speed should be 2.5 + 2 * 0.2 = 2.9
    expect(calculateObstacleSpeed(10, mockConfig)).toBe(2.9);

    // Speed should be capped at maxSpeed (6.0)
    expect(calculateObstacleSpeed(100, mockConfig)).toBe(6.0);
  });

  it('should spawn obstacle pair with correct positioning limits', () => {
    const obstacle = spawnObstaclePair(1, mockConfig);
    expect(obstacle.id).toBe(1);
    expect(obstacle.x).toBe(mockConfig.canvasWidth);
    expect(obstacle.width).toBe(55.0);
    expect(obstacle.scored).toBe(false);
    expect(obstacle.topHeight).toBeGreaterThan(0);
    expect(obstacle.bottomY).toBeGreaterThan(obstacle.topHeight);
    expect(obstacle.bottomY - obstacle.topHeight).toBeGreaterThanOrEqual(mockConfig.minGap);
    expect(obstacle.bottomY - obstacle.topHeight).toBeLessThanOrEqual(mockConfig.maxGap);
  });

  it('should move obstacles to the left based on active speed', () => {
    const initialObstacles = [
      { id: 1, x: 500, width: 55, topHeight: 150, bottomY: 300, scored: false },
      { id: 2, x: 750, width: 55, topHeight: 100, bottomY: 280, scored: false }
    ];
    const speed = 4.0;
    const updated = updateObstacles(initialObstacles, speed);
    
    expect(updated[0].x).toBe(496);
    expect(updated[1].x).toBe(746);
  });

  it('should detect boundary collisions', () => {
    const plane = createInitialPlane(mockConfig);
    
    // In middle: no collision
    expect(checkBoundaryCollision(plane, mockConfig)).toBe(false);

    // Too high (ceiling collision)
    plane.y = 5;
    expect(checkBoundaryCollision(plane, mockConfig)).toBe(true);

    // Too low (floor collision)
    plane.y = mockConfig.canvasHeight - 5;
    expect(checkBoundaryCollision(plane, mockConfig)).toBe(true);
  });

  it('should detect obstacle collision when plane intersects an obstacle', () => {
    const obstacle = {
      id: 1,
      x: 70, // Overlaps with plane.x = 80
      width: 55,
      topHeight: 150,
      bottomY: 300,
      scored: false
    };

    const plane = createInitialPlane(mockConfig); // plane.x = 80, plane.radius = 15

    // Case 1: Plane inside top book stack height
    plane.y = 100;
    expect(checkObstacleCollision(plane, obstacle)).toBe(true);

    // Case 2: Plane inside bottom book stack
    plane.y = 350;
    expect(checkObstacleCollision(plane, obstacle)).toBe(true);

    // Case 3: Plane safely in the middle of the vertical gap (gap is 150 to 300, center is 225)
    plane.y = 225;
    expect(checkObstacleCollision(plane, obstacle)).toBe(false);
  });

  it('should detect if any obstacle in a list collides with the plane', () => {
    const obstacles = [
      { id: 1, x: 500, width: 55, topHeight: 150, bottomY: 300, scored: false },
      { id: 2, x: 70, width: 55, topHeight: 150, bottomY: 300, scored: false }
    ];

    const plane = createInitialPlane(mockConfig);
    plane.y = 100;
    expect(checkAnyObstacleCollision(plane, obstacles)).toBe(true);

    plane.y = 225;
    expect(checkAnyObstacleCollision(plane, obstacles)).toBe(false);
  });

  it('should correctly evaluate state transitions and score incrementing when plane passes obstacles', () => {
    const plane = createInitialPlane(mockConfig); // x = 80.0
    const obstacles = [
      { id: 1, x: 20, width: 50, topHeight: 150, bottomY: 300, scored: false }, // passed completely (80 > 20+50)
      { id: 2, x: 200, width: 50, topHeight: 150, bottomY: 300, scored: false } // not yet passed (80 < 200)
    ];

    const result = updateScore(plane, obstacles, 0);
    expect(result.newScore).toBe(1);
    expect(result.updatedObstacles[0].scored).toBe(true);
    expect(result.updatedObstacles[1].scored).toBe(false);
  });
});