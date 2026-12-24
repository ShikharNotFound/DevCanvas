const HIGH_SCORE_KEY = 'paper_plane_highscore';

let memoryHighScore = 0;

export function getHighScore(): number {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const storedValue = window.localStorage.getItem(HIGH_SCORE_KEY);
      if (storedValue !== null) {
        const parsed = parseInt(storedValue, 10);
        if (!isNaN(parsed) && parsed >= 0) {
          memoryHighScore = Math.max(memoryHighScore, parsed);
          return memoryHighScore;
        }
      }
    }
  } catch (_err) {
    // localStorage access denied or restricted; fallback to in-memory score
  }

  return memoryHighScore;
}

export function saveHighScore(score: number): number {
  const currentHighScore = getHighScore();
  const newHighScore = Math.max(currentHighScore, score);

  memoryHighScore = newHighScore;

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(HIGH_SCORE_KEY, newHighScore.toString());
    }
  } catch (_err) {
    // localStorage save failed; fallback memory value updated
  }

  return memoryHighScore;
}