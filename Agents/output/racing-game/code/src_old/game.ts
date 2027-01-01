import { GameState, Car } from './types';
import {
  TOTAL_LAPS,
  COUNTDOWN_STEPS,
  SHAKE_MAGNITUDE
} from './constants';
import { updatePlayerPhysics } from './physics';
import { updateAiCars } from './ai';
import { getKeys } from './input';
import { saveBestTime } from './storage';

function createCar(id: number, position: number, offset: number, color: string, isPlayer: boolean): Car {
  return {
    id,
    position,
    offset,
    speed: 0,
    lap: 1,
    color,
    isPlayer,
    lean: 0,
    drifting: false
  };
}

export function createInitialState(bestTime: number | null): GameState {
  const player = createCar(0, 0, 0, '#ef4444', true);
  const aiCars: Car[] = [
    createCar(1, 10, -0.5, '#3b82f6', false),
    createCar(2, 20, 0.5, '#eab308', false),
    createCar(3, 30, 0, '#a855f7', false)
  ];

  return {
    phase: 'countdown',
    countdownValue: COUNTDOWN_STEPS - 1,
    raceTime: 0,
    lap: 1,
    player,
    aiCars,
    bestTime,
    shake: { x: 0, y: 0, remaining: 0 },
    boostActive: false
  };
}

let countdownTimer = 0;

export function updateGame(state: GameState, dt: number): void {
  if (state.phase === 'countdown') {
    countdownTimer += dt;
    if (countdownTimer >= 1.0) {
      countdownTimer -= 1.0;
      state.countdownValue--;
      if (state.countdownValue < 0) {
        state.phase = 'racing';
        state.countdownValue = 0;
      }
    }
    return;
  }

  if (state.phase === 'racing') {
    state.raceTime += dt;
    const keys = getKeys();
    updatePlayerPhysics(state, keys, dt);
    updateAiCars(state, dt);

    if (state.player.lap > TOTAL_LAPS) {
      state.phase = 'finished';
      if (state.bestTime === null || state.raceTime < state.bestTime) {
        state.bestTime = state.raceTime;
        saveBestTime(state.raceTime);
      }
    }
  }

  if (state.shake.remaining > 0) {
    state.shake.remaining -= dt * 1000;
    if (state.shake.remaining <= 0) {
      state.shake.remaining = 0;
      state.shake.x = 0;
      state.shake.y = 0;
    } else {
      state.shake.x = (Math.random() * 2 - 1) * SHAKE_MAGNITUDE;
      state.shake.y = (Math.random() * 2 - 1) * SHAKE_MAGNITUDE;
    }
  }
}

export function resetGame(state: GameState): void {
  state.player.position = 0;
  state.player.offset = 0;
  state.player.speed = 0;
  state.player.lap = 1;
  state.player.lean = 0;
  state.player.drifting = false;

  state.aiCars.forEach((car, i) => {
    car.position = (i + 1) * 10;
    car.offset = i % 2 === 0 ? 0.5 : -0.5;
    car.speed = 0;
    car.lap = 1;
    car.lean = 0;
    car.drifting = false;
  });

  state.phase = 'countdown';
  state.countdownValue = COUNTDOWN_STEPS - 1;
  state.raceTime = 0;
  state.lap = 1;
  state.shake = { x: 0, y: 0, remaining: 0 };
  state.boostActive = false;
  countdownTimer = 0;
}