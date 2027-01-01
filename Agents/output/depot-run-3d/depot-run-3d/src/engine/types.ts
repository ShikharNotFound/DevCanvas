export type Direction = 'up' | 'right' | 'down' | 'left';

export type ActionType = 'move' | 'turn' | 'bump' | 'load' | 'deliver' | 'refuel' | 'win' | 'lose';

export type ParcelColor = 'cyan' | 'magenta' | 'amber';

export interface Parcel {
  id: string;
  color: ParcelColor;
  symbol: string;
}

export type TileType = 'empty' | 'depot' | 'house' | 'obstacle';

export interface Tile {
  x: number;
  y: number;
  type: TileType;
  payload?: Parcel;
}

export interface VanState {
  x: number;
  y: number;
  direction: Direction;
  fuel: number;
  movesLeft: number;
  cargo: Parcel[];
}

export interface Level {
  id: number;
  tiles: Tile[];
  maxFuel: number;
  maxMoves: number;
  parcels: Parcel[];
}

export interface GameState {
  currentLevel: Level;
  van: VanState;
  delivered: Parcel[];
  unlockedLevel: number;
  status: 'playing' | 'win' | 'lose';
  lastAction?: ActionType;
}