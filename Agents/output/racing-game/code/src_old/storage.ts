import { BEST_TIME_KEY } from './constants';

export function loadBestTime(): number | null {
  try {
    const value = localStorage.getItem(BEST_TIME_KEY);
    if (value === null) {
      return null;
    }
    const parsed = parseFloat(value);
    return isNaN(parsed) ? null : parsed;
  } catch (e) {
    return null;
  }
}

export function saveBestTime(time: number): void {
  try {
    localStorage.setItem(BEST_TIME_KEY, time.toString());
  } catch (e) {
    // Fail-safe if localStorage is disabled or throws an exception
  }
}