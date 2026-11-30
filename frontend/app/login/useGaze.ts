// app/login/useGaze.ts
'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { GAZE, GAZE_RANGE_PX, GAZE_ANCHOR_Y, type Mode } from './constants';

const clamp = (v: number) => Math.min(1, Math.max(-1, v));

/**
 * Drives the `--mx` / `--my` CSS variables on the stage element.
 * Written imperatively so a pointer move never triggers a React render.
 */
export function useGaze(stageRef: RefObject<HTMLDivElement | null>, mode: Mode, progress: number) {
  const mouse = useRef({ x: 0, y: 0 });

  const applyGaze = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const gaze = GAZE[mode];
    const [x, y] = gaze ? gaze(progress) : [mouse.current.x, mouse.current.y];
    el.style.setProperty('--mx', x.toFixed(3));
    el.style.setProperty('--my', y.toFixed(3));
  }, [mode, progress, stageRef]);

  useEffect(() => { applyGaze(); }, [applyGaze]);

  useEffect(() => {
    const onMove = (e: globalThis.PointerEvent) => {
      const el = stageRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      mouse.current = {
        x: clamp((e.clientX - (r.left + r.width / 2)) / GAZE_RANGE_PX.x),
        y: clamp((e.clientY - (r.top + r.height * GAZE_ANCHOR_Y)) / GAZE_RANGE_PX.y),
      };
      applyGaze();
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [applyGaze, stageRef]);
}