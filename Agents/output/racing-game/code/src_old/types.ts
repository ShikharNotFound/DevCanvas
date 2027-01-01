// src/types.ts

export type Phase = 'countdown' | 'racing' | 'finished';

export interface Car {
  id: number;
  position: number;
  offset: number;
  speed: number;
  lap: number;
  color: string;
  isPlayer: boolean;
  lean: number;
  drifting: boolean;
}

export interface TrackSegment {
  index: number;
  curve: number;
  elevation: number;
  hasBoost: boolean;
  hasObstacle: boolean;
  obstacleSide: -1 | 1;
}

export interface GameState {
  phase: Phase;
  countdownValue: number;
  raceTime: number;
  lap: number;
  player: Car;
  aiCars: Car[];
  bestTime: number | null;
  shake: { x: number; y: number; remaining: number };
  boostActive: boolean;
}

export interface ProjectedSegment {
  segment: TrackSegment;
  p1: {
    x: number;
    y: number;
    w: number;
  };
  p2: {
    x: number;
    y: number;
    w: number;
  };
}