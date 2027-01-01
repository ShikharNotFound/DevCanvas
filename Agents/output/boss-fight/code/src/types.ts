export type Phase = 'menu' | 'playing' | 'victory' | 'defeat';
export type AttackType = 'basic' | 'special';

export interface PlayerState {
  hp: number;
  x: number;
  y: number;
  cooldowns: { basic: number; dodge: number; special: number };
  invincibleUntil: number;
  vy: number; facing: number; moving: boolean; swingAt: number; heavy: boolean; hurtAt: number;
}

export interface BossState {
  hp: number;
  x: number;
  y: number;
  nextAttackInMs: number;
  warningActive: boolean;
  warningUntil: number;
  pendingAttack: AttackType;
  facing: number; chargeUntil: number; chargeHit: boolean; hurtAt: number;
}

export interface FloatingText {
  text: string;
  x: number;
  y: number;
  createdAt: number;
  color: string;
}

export interface GameState {
  phase: Phase;
  player: PlayerState;
  boss: BossState;
  floatingTexts: FloatingText[];
}
