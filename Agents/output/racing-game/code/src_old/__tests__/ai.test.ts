import { describe, it, expect, vi } from 'vitest';
import { updateAiCars } from '../ai';
import { createInitialState } from '../game';

describe('ai.ts', () => {
  it('should update AI car positions based on dt', () => {
    const state = createInitialState(null);
    const initialPositions = state.aiCars.map(car => car.position);
    
    updateAiCars(state, 0.1);
    
    state.aiCars.forEach((car, i) => {
      expect(car.position).toBeGreaterThan(initialPositions[i]);
    });
  });

  it('should keep AI cars within lateral bounds', () => {
    const state = createInitialState(null);
    // Force AI to an extreme offset
    state.aiCars[0].offset = 2.0;
    
    updateAiCars(state, 0.1);
    
    // AI logic should steer back towards center (0)
    expect(state.aiCars[0].offset).toBeLessThan(2.0);
  });

  it('should maintain target speed for AI cars', () => {
    const state = createInitialState(null);
    state.aiCars[0].speed = 10;
    
    updateAiCars(state, 1.0);
    
    // AI should accelerate towards AI_MAX_SPEED (70)
    expect(state.aiCars[0].speed).toBeGreaterThan(10);
  });

  it('should implement basic overtake logic', () => {
    const state = createInitialState(null);
    // Place AI 1 behind AI 2
    state.aiCars[0].position = 100;
    state.aiCars[1].position = 150;
    
    // Run update
    updateAiCars(state, 0.1);
    
    // AI 1 should be moving faster than AI 2 to catch up
    expect(state.aiCars[0].speed).toBeGreaterThanOrEqual(state.aiCars[1].speed);
  });

  it('should not update AI cars if game is in countdown or finished phase', () => {
    const state = createInitialState(null);
    state.phase = 'countdown';
    const initialPositions = state.aiCars.map(car => car.position);
    
    updateAiCars(state, 0.1);
    
    state.aiCars.forEach((car, i) => {
      expect(car.position).toBe(initialPositions[i]);
    });
  });
});