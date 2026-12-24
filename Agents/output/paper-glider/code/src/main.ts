import { GameEngine } from './game';

export function initApp(): GameEngine | null {
  const canvas = (document.getElementById('game-canvas') || document.querySelector('canvas')) as HTMLCanvasElement | null;
  if (!canvas) {
    console.error('Failed to initialize game: canvas element not found.');
    return null;
  }

  const engine = new GameEngine(canvas);
  engine.init();
  engine.startLoop();
  return engine;
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initApp();
    });
  } else {
    initApp();
  }
}