import { describe, it, expect, vi } from 'vitest';
import { createInitialState, updateGame, resetGame } from '../game';
import { GameState } from '../types';

describe('game logic', () => {
  it('should initialize with correct default state', () => {
    const state = createInitialState(100);
    expect(state.phase).toBe('countdown');
    expect(state.countdownValue).toBe(3);
    expect(state.bestTime).toBe(100);
    expect(state.lap).toBe(1);
  });

  it('should transition from countdown to racing', () => {
    const state = createInitialState(null);
    state.countdownValue = 0.1;
    
    // Update with enough time to pass countdown
    updateGame(state, 0.2);
    
    expect(state.phase).toBe('racing');
    expect(state.raceTime).toBeGreaterThan(0);
  });

  it('should increment lap when crossing finish line', () => {
    const state = createInitialState(null);
    state.phase = 'racing';
    state.player.position = 10000; // Assuming track length is less than this
    
    // Simulate crossing finish line
    updateGame(state, 0.1);
    
    expect(state.lap).toBe(2);
    expect(state.player.position).toBeLessThan(10000);
  });

  it('should finish race after 3 laps', () => {
    const state = createInitialState(null);
    state.phase = 'racing';
    state.lap = 3;
    state.player.position = 9999;
    
    updateGame(state, 0.1);
    
    expect(state.phase).toBe('finished');
  });

  it('should reset game state correctly', () => {
    const state = createInitialState(100);
    state.phase = 'finished';
    state.lap = 3;
    state.raceTime = 50;
    
    resetGame(state);
    
    expect(state.phase).toBe('countdown');
    expect(state.lap).toBe(1);
    expect(state.raceTime).toBe(0);
    expect(state.countdownValue).toBe(3);
  });

  it('should update shake duration', () => {
    const state = createInitialState(null);
    state.shake = { x: 0, y: 0, remaining: 100 };
    
    updateGame(state, 50);
    
    expect(state.shake.remaining).toBe(50);
    
    updateGame(state, 60);
    expect(state.shake.remaining).toBe(0);
  });
});