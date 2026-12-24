import { Plane, ObstaclePair, GameConfig } from './types';

export function createInitialPlane(config: GameConfig): Plane {
  return {
    x: 80.0,
    y: config.canvasHeight / 2,
    vy: 0,
    radius: config.planeRadius,
    angle: 0,
  };
}

export function applyJump(plane: Plane, config: GameConfig): Plane {
  return {
    ...plane,
    vy: config.jumpImpulse,
  };
}

export function updatePlanePhysics(plane: Plane, config: GameConfig): Plane {
  const newVy = plane.vy + config.gravity;
  const newY = plane.y + newVy;
  
  // Angle: -20 degrees (-0.35 rad) when rising fast, up to +45 degrees (0.78 rad) when diving
  let targetAngle = newVy * 0.08;
  const minAngle = -0.35;
  const maxAngle = 0.78;
  if (targetAngle < minAngle) targetAngle = minAngle;
  if (targetAngle > maxAngle) targetAngle = maxAngle;

  return {
    ...plane,
    y: newY,
    vy: newVy,
    angle: targetAngle,
  };
}

export function calculateObstacleSpeed(score: number, config: GameConfig): number {
  const steps = Math.floor(score / config.speedScoreStep);
  const calculatedSpeed = config.baseSpeed + steps * config.speedIncrementPerScore;
  return Math.min(calculatedSpeed, config.maxSpeed);
}

export function spawnObstaclePair(id: number, config: GameConfig): ObstaclePair {
  const width = 55.0;
  const x = config.canvasWidth;
  
  // Random gap height between minGap and maxGap
  const gap = config.minGap + Math.random() * (config.maxGap - config.minGap);
  
  // Allow topHeight to vary, keeping gap within canvas bounds
  const minTopHeight = 50;
  const maxTopHeight = config.canvasHeight - gap - 50;
  const topHeight = minTopHeight + Math.random() * Math.max(0, maxTopHeight - minTopHeight);
  
  const bottomY = topHeight + gap;

  return {
    id,
    x,
    width,
    topHeight,
    bottomY,
    scored: false,
  };
}

export function updateObstacles(obstacles: ObstaclePair[], speed: number): ObstaclePair[] {
  return obstacles
    .map(obstacle => ({
      ...obstacle,
      x: obstacle.x - speed,
    }))
    .filter(obstacle => obstacle.x + obstacle.width > -50);
}

export function checkBoundaryCollision(plane: Plane, config: GameConfig): boolean {
  if (plane.y - plane.radius <= 0 || plane.y + plane.radius >= config.canvasHeight) {
    return true;
  }
  return false;
}

export function checkObstacleCollision(plane: Plane, obstacle: ObstaclePair): boolean {
  // Check if plane horizontal bounds intersect obstacle horizontal bounds
  const planeLeft = plane.x - plane.radius;
  const planeRight = plane.x + plane.radius;
  const planeTop = plane.y - plane.radius;
  const planeBottom = plane.y + plane.radius;

  const obsLeft = obstacle.x;
  const obsRight = obstacle.x + obstacle.width;

  if (planeRight >= obsLeft && planeLeft <= obsRight) {
    // Check if plane vertical position hits top stack or bottom stack
    if (planeTop <= obstacle.topHeight || planeBottom >= obstacle.bottomY) {
      return true;
    }
  }

  return false;
}

export function checkAnyObstacleCollision(plane: Plane, obstacles: ObstaclePair[]): boolean {
  for (const obstacle of obstacles) {
    if (checkObstacleCollision(plane, obstacle)) {
      return true;
    }
  }
  return false;
}

export function updateScore(
  plane: Plane,
  obstacles: ObstaclePair[],
  currentScore: number
): { newScore: number; updatedObstacles: ObstaclePair[] } {
  let newScore = currentScore;
  const updatedObstacles = obstacles.map(obstacle => {
    if (!obstacle.scored && plane.x > obstacle.x + obstacle.width) {
      newScore += 1;
      return {
        ...obstacle,
        scored: true,
      };
    }
    return obstacle;
  });

  return { newScore, updatedObstacles };
}