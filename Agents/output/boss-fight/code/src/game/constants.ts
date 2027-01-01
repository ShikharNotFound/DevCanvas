export const WIDTH = 800;
export const HEIGHT = 600;
export const PLAYER_MAX_HP = 100;
export const BOSS_MAX_HP = 300;
export const PLAYER_SPEED = 200;
export const BOSS_SPEED = 100;
export const BOSS_STOP_DISTANCE = 34;
export const ATTACKS = {
  basic: { damage: 10, cooldown: 500 },
  special: { damage: 25, cooldown: 5000 },
};
export const BOSS_DAMAGE = { basic: 15, special: 30 };
export const DODGE_COOLDOWN_MS = 1000;
export const INVINCIBLE_MS = 300;
export const ATTACK_INTERVAL_MS = 3000;
export const WARNING_MS = 700;
export const TEXT_LIFETIME_MS = 1000;
export const clamp = (v: number, min: number, max: number): number => Math.min(Math.max(v, min), max);
export const GROUND = 500;
export const GRAVITY = 1800;
export const JUMP_SPEED = 650;
export const REACH = { basic: 100, special: 140 };
export const SLAM_RADIUS = 180;
export const CHARGE_SPEED = 520;
export const CHARGE_MS = 650;
