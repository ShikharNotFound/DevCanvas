import type { Direction, GameState, Level, Parcel, ParcelColor, Tile } from './types';

const STEP: Record<Direction, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const COLORS: ParcelColor[] = ['cyan', 'magenta', 'amber'];

// '#' building, 'D' depot, A-E houses, '.' road
function makeLevel(id: number, maxFuel: number, maxMoves: number, rows: string[]): Level {
  const parcels: Parcel[] = [];
  const tiles: Tile[] = rows.flatMap((row, y) => [...row].map((c, x): Tile => {
    if (c === '#') return { x, y, type: 'obstacle' };
    if (c === 'D') return { x, y, type: 'depot' };
    if (c === '.') return { x, y, type: 'empty' };
    const payload = { id: `${id}${c}`, symbol: c, color: COLORS['ABCDE'.indexOf(c) % 3] };
    parcels.push(payload);
    return { x, y, type: 'house', payload };
  }));
  return { id, tiles, maxFuel, maxMoves, parcels };
}

export const levels: Level[] = [
  makeLevel(1, 18, 40, ['........', '.##..A..', '.##.....', '....##..', '.D..##..', '........', '.##...B.', '........']),
  makeLevel(2, 16, 50, ['A......#', '.##.##..', '.#....#.', '...D....', '.#.##.#.', '.#....#.', '...##...', 'B.#....C']),
  makeLevel(3, 15, 76, ['A..#...B', '.#...#..', '...#....', '##...##.', '...D....', '.##..#.#', '....#...', 'C.#...#E']),
];

export function checkWin(state: GameState): boolean {
  return state.delivered.length === state.currentLevel.parcels.length;
}

export function initialState(level: Level): GameState {
  const depot = level.tiles.find((t) => t.type === 'depot')!;
  return {
    currentLevel: level,
    van: { x: depot.x, y: depot.y, direction: 'right', fuel: level.maxFuel, movesLeft: level.maxMoves, cargo: [] },
    delivered: [], unlockedLevel: level.id, status: 'playing',
  };
}

export function applyMove(state: GameState, direction: Direction): GameState {
  if (state.status !== 'playing') return state;
  const { van, currentLevel } = state;
  const x = van.x + STEP[direction][0];
  const y = van.y + STEP[direction][1];
  const tile = currentLevel.tiles.find((t) => t.x === x && t.y === y);
  if (!tile || tile.type === 'obstacle') {
    return { ...state, van: { ...van, direction }, lastAction: 'bump' };
  }
  let { fuel, cargo } = van;
  let { delivered } = state;
  let tiles = currentLevel.tiles;
  fuel -= 1;
  let lastAction: GameState['lastAction'] = 'move';
  if (tile.type === 'depot') {
    fuel = currentLevel.maxFuel;
    lastAction = 'refuel';
    const waiting = currentLevel.parcels.filter((p) => ![...cargo, ...delivered].some((q) => q.id === p.id));
    if (waiting.length && cargo.length < 3) {
      cargo = [...cargo, ...waiting].slice(0, 3);
      lastAction = 'load';
    }
  } else if (tile.payload && cargo.some((p) => p.id === tile.payload!.id)) {
    delivered = [...delivered, tile.payload];
    cargo = cargo.filter((p) => p.id !== tile.payload!.id);
    tiles = tiles.map((t) => (t === tile ? { ...t, payload: undefined } : t));
    lastAction = 'deliver';
  }
  const next: GameState = {
    ...state, delivered, lastAction, currentLevel: { ...currentLevel, tiles },
    van: { x, y, direction, fuel, cargo, movesLeft: van.movesLeft - 1 },
  };
  if (checkWin(next)) return { ...next, status: 'win' };
  if (fuel <= 0 || next.van.movesLeft <= 0) return { ...next, status: 'lose' };
  return next;
}
