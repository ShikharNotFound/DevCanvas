import { describe, it, expect } from 'vitest';
import { applyMove, checkWin, initialState, levels } from '@/engine/logic';

describe('logic engine', () => {
  it('initializes game state correctly from level', () => {
    const level = levels[0];
    const state = initialState(level);
    expect(state.currentLevel.id).toBe(level.id);
    expect(state.van.x).toBe(level.tiles.find(t => t.type === 'depot')?.x ?? 0);
    expect(state.van.fuel).toBe(level.maxFuel);
    expect(state.van.movesLeft).toBe(level.maxMoves);
    expect(state.status).toBe('playing');
  });

  it('applies rotation and movement correctly', () => {
    const level = levels[0];
    let state = initialState(level);
    const initialDir = state.van.direction;
    
    // Moving into an empty tile or turning
    state = applyMove(state, 'right');
    expect(state.lastAction).toBeDefined();
  });

  it('checks win condition correctly', () => {
    const level = levels[0];
    const state = initialState(level);
    expect(checkWin(state)).toBe(false);
  });
});