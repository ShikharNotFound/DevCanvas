// app/login/constants.ts

export type Tab = 'login' | 'signup';
export type Field = 'name' | 'email' | 'password' | null;
export type Status = 'idle' | 'loading' | 'error' | 'success';
export type Mode = 'idle' | 'email' | 'password' | 'peek' | 'error' | 'success';

export const EMAIL_RE = /^\S+@\S+\.\S+$/;
export const MIN_PASSWORD = 6;

/* Character rig tuning — see login.css header for the CSS variables these feed. */
export const GAZE_RANGE_PX = { x: 450, y: 350 } as const;
export const GAZE_ANCHOR_Y = 0.35;
export const PROGRESS_FULL_AT = 28;
export const ERROR_RECOVER_MS = 1600;
export const FAKE_LATENCY_MS = 700; // DEMO ONLY — remove with the real auth call.

export const DOT: Record<Mode, string> = {
  idle: '#9b6bff',
  email: '#9b6bff',
  password: '#7dd3fc',
  peek: '#fbbf24',
  error: '#ff8aa1',
  success: '#6ee7b7',
};

/** Where the characters should look for each mode. `null` means "follow the pointer". */
export const GAZE: Record<Mode, null | ((progress: number) => [x: number, y: number])> = {
  idle: null,
  email: (p) => [0.5 + 0.5 * p, 0.35],
  password: () => [-1, -0.15], // look away
  peek: () => [1, 0.4],        // sneak a look
  error: () => [0, 1],
  success: () => [0, -0.4],
};

export function getCharacterMode(status: Status, focus: Field, showPassword: boolean): Mode {
  if (status === 'success') return 'success';
  if (status === 'error') return 'error';
  if (focus === 'password') return showPassword ? 'peek' : 'password';
  if (focus === 'name' || focus === 'email') return 'email';
  return 'idle';
}

export function getCaption(mode: Mode, isSignup: boolean): string {
  switch (mode) {
    case 'email':    return 'Reading along';
    case 'password': return 'No peeking, promise';
    case 'peek':     return 'Okay, one tiny peek';
    case 'error':    return 'Check your details';
    case 'success':  return isSignup ? 'Account created' : 'Welcome back';
    case 'idle':
    default:         return isSignup ? 'Nice to meet you' : 'Hi there';
  }
}