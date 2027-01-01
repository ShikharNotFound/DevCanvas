// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render } from '@testing-library/react';
import App from '@/App';
import { applyMove, initialState, levels } from '@/engine/logic';
import type { Direction, GameState, Level } from '@/engine/types';

const DIRS: Direction[] = ['up', 'right', 'down', 'left'];

// Breadth-first search using only the game's own rules.
function solvable(level: Level): boolean {
  const bestFuel = new Map<string, number>();
  const queue: GameState[] = [initialState(level)];
  for (let i = 0; i < queue.length && i < 200000; i++) {
    for (const dir of DIRS) {
      const next = applyMove(queue[i], dir);
      if (next.status === 'win') return true;
      if (next.status !== 'playing') continue;
      const key = JSON.stringify([next.van.x, next.van.y, next.van.direction,
        next.van.cargo.map((p) => p.id).sort(), next.delivered.map((p) => p.id).sort()]);
      if ((bestFuel.get(key) ?? -1) >= next.van.fuel) continue;
      bestFuel.set(key, next.van.fuel);
      queue.push(next);
    }
  }
  return false;
}

afterEach(cleanup);

describe('the game can actually be played', () => {
  it('has 3 levels', () => {
    expect(levels.length).toBe(3);
  });

  it.each(levels.map((l) => [l.id, l] as const))('level %i can be won', (_id, level) => {
    expect(solvable(level)).toBe(true);
  }, 60000);

  it('never lets the van onto an obstacle, and a bump costs no fuel', () => {
    for (const level of levels) {
      for (const block of level.tiles.filter((t) => t.type === 'obstacle')) {
        const start = initialState(level);
        const facing: GameState = { ...start, van: { ...start.van, x: block.x - 1, y: block.y, direction: 'right' } };
        const after = applyMove(facing, 'right');
        expect([after.van.x, after.van.y]).toEqual([block.x - 1, block.y]);
        expect(after.van.fuel).toBe(facing.van.fuel);
      }
    }
  });

  it.each(['ArrowRight', 'd'])('responds to the %s key', (key) => {
    const { container } = render(<App />);
    const before = container.innerHTML;
    fireEvent.keyDown(window, { key });
    expect(container.innerHTML).not.toBe(before);
  });
});
