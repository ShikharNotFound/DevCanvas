import { describe, it, expect, vi } from 'vitest';
import { updatePlayerPhysics } from '../physics';
import { GameState, Car } from '../types';
import { MAX_SPEED, GRASS_SPEED_CAP, COLLISION_SPEED_PENALTY } from '../constants';

describe('physics.ts', () => {
  const createMockState = (): GameState => ({
    phase: 'racing',
    countdownValue: 0,
    raceTime: 0,
    lap: 1,
    player: {
      id: 0,
      position: 0,
      offset: 0,
      speed: 0,
      lap: 1,
      color: '#ef4444',
      isPlayer: true,
      lean: 0,
      drifting: false
    },
    aiCars: [],
    bestTime: null,
    shake: { x: 0, y: 0, remaining: 0 },
    boostActive: false
  });

  it('should accelerate the player when "w" or "ArrowUp" is pressed', () => {
    const state = createMockState();
    const keys = { w: true };
    updatePlayerPhysics(state, keys, 1);
    expect(state.player.speed).toBeGreaterThan(0);
  });

  it('should cap speed at MAX_SPEED', () => {
    const state = createMockState();
    state.player.speed = MAX_SPEED + 10;
    const keys = { w: true };
    updatePlayerPhysics(state, keys, 1);
    expect(state.player.speed).toBeLessThanOrEqual(MAX_SPEED);
  });

  it('should slow down significantly when off-road (offset > 1)', () => {
    const state = createMockState();
    state.player.offset = 2;
    state.player.speed = 50;
    const keys = { w: true };
    updatePlayerPhysics(state, keys, 1);
    expect(state.player.speed).toBeLessThan(50 * GRASS_SPEED_CAP);
  });

  it('should apply collision penalty when shaking', () => {
    const state = createMockState();
    state.player.speed = 50;
    state.shake = { x: 0, y: 0, remaining: 100 };
    const keys = { w: true };
    updatePlayerPhysics(state, keys, 1);
    expect(state.player.speed).toBeLessThan(50 * COLLISION_SPEED_PENALTY);
  });

  it('should steer the player car', () => {
    const state = createMockState();
    const keys = { d: true };
    updatePlayerPhysics(state, keys, 1);
    expect(state.player.offset).toBeGreaterThan(0);
  });

  it('should not update physics if phase is not racing', () => {
    const state = createMockState();
    state.phase = 'countdown';
    state.player.speed = 10;
    const keys = { w: true };
    updatePlayerPhysics(state, keys, 1);
    expect(state.player.speed).toBe(0);
  });
});