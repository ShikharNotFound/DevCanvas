import { GameState, Car } from './types';
import { MAX_SPEED, BOOST_MULTIPLIER, GRASS_SPEED_CAP, COLLISION_SPEED_PENALTY, SHAKE_DURATION, SHAKE_MAGNITUDE } from './constants';
import { buildTrack, getSegmentAt } from './track';

export function updatePlayerPhysics(state: GameState, keys: Record<string, boolean>, dt: number): void {
  const { player, aiCars } = state;
  const track = buildTrack();
  const segment = getSegmentAt(track, player.position);

  // 1. Acceleration / Braking
  if (keys['ArrowUp'] || keys['w']) {
    player.speed += 40 * dt;
  } else if (keys['ArrowDown'] || keys['s']) {
    player.speed -= 60 * dt;
  } else {
    player.speed -= 20 * dt;
  }

  // 2. Terrain / Boost logic
  let speedLimit = MAX_SPEED;
  if (state.boostActive) {
    speedLimit *= BOOST_MULTIPLIER;
  }
  if (Math.abs(player.offset) > 1) {
    speedLimit *= GRASS_SPEED_CAP;
  }

  player.speed = Math.max(0, Math.min(player.speed, speedLimit));

  // 3. Steering / Drifting
  const steer = (keys['ArrowLeft'] || keys['a'] ? -1 : 0) + (keys['ArrowRight'] || keys['d'] ? 1 : 0);
  player.drifting = keys[' '];
  
  const steerFactor = player.drifting ? 0.02 : 0.04;
  player.offset += steer * steerFactor * (player.speed / MAX_SPEED);
  player.lean = steer;

  // 4. Centrifugal force
  if (segment.curve !== 0) {
    player.offset -= segment.curve * 0.01 * (player.speed / MAX_SPEED);
  }

  // 5. Position update
  player.position += player.speed * dt;

  // 6. Collision Detection
  for (const ai of aiCars) {
    if (Math.abs(player.position - ai.position) < 50 && Math.abs(player.offset - ai.offset) < 0.5) {
      triggerCollision(player, state);
    }
  }

  if (segment.hasObstacle && Math.abs(player.offset - segment.obstacleSide) < 0.4) {
    triggerCollision(player, state);
  }

  // 7. Lap logic
  const trackLength = track.length * 200;
  if (player.position >= trackLength) {
    player.position %= trackLength;
    player.lap += 1;
  }
}

function triggerCollision(player: Car, state: GameState): void {
  player.speed *= COLLISION_SPEED_PENALTY;
  state.shake = {
    x: (Math.random() - 0.5) * SHAKE_MAGNITUDE,
    y: (Math.random() - 0.5) * SHAKE_MAGNITUDE,
    remaining: SHAKE_DURATION
  };
}