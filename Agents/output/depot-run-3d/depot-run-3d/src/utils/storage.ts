export function getUnlockedLevel(): number {
  try {
    const val = localStorage.getItem("depot_run_unlocked_level");
    if (val !== null) {
      const parsed = parseInt(val, 10);
      if (!isNaN(parsed) && parsed > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors (e.g. private mode or disabled localStorage)
  }
  return 1;
}

export function setUnlockedLevel(level: number): void {
  try {
    localStorage.setItem("depot_run_unlocked_level", String(level));
  } catch {
    // Ignore storage errors
  }
}