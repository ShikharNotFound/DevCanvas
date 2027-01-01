import React, { useCallback, useEffect, useRef, useState } from 'react';
import { applyMove, initialState, levels } from '@/engine/logic';
import type { Direction, GameState } from '@/engine/types';
import { getUnlockedLevel, setUnlockedLevel } from '@/utils/storage';
import './index.css';

const ANGLE: Record<Direction, number> = { right: 0, down: 90, left: 180, up: -90 };
const KEYS: Record<string, Direction> = {
  ArrowUp: 'up', ArrowRight: 'right', ArrowDown: 'down', ArrowLeft: 'left', w: 'up', d: 'right', s: 'down', a: 'left',
};
const MS = { drive: 200, turn: 150, bump: 250, load: 400, deliver: 700, refuel: 500, win: 900, lose: 900 };
type Anim = keyof typeof MS;
const at = (x: number, y: number) => ({ transform: `translate3d(calc(var(--t) * ${x}), calc(var(--t) * ${y}), 0)` });

function Box({ kind, children }: { kind: string; children?: React.ReactNode }) {
  return (
    <div className={`box ${kind}`}>
      <i className="sl" /><i className="sr" /><i className="front" /><i className="top">{children}</i>
    </div>
  );
}

export default function App() {
  const start = () => initialState(levels[Math.min(getUnlockedLevel(), levels.length) - 1]);
  const [state, setState] = useState<GameState>(start);
  const [anim, setAnim] = useState<Partial<Record<Anim, number>>>({});
  const [drop, setDrop] = useState({ x: 0, y: 0 });
  const live = useRef(state);          // current state, even between fast key presses
  const angle = useRef(0);
  const timers = useRef<Partial<Record<Anim, number>>>({});

  const fire = (name: Anim) => {
    window.clearTimeout(timers.current[name]);
    setAnim((a) => ({ ...a, [name]: (a[name] ?? 0) + 1 }));
    timers.current[name] = window.setTimeout(() => setAnim((a) => ({ ...a, [name]: undefined })), MS[name]);
  };

  const load = useCallback((id: number) => {
    Object.values(timers.current).forEach((t) => window.clearTimeout(t));
    live.current = initialState(levels[id - 1]);
    angle.current = 0;
    setAnim({});
    setState(live.current);
  }, []);

  const move = useCallback((dir: Direction) => {
    const prev = live.current;
    if (prev.status !== 'playing') return;
    const next = applyMove(prev, dir);
    live.current = next;
    setState(next);
    const turn = ((ANGLE[dir] - angle.current) % 360 + 540) % 360 - 180;
    if (turn) { angle.current += turn; fire('turn'); }
    if (next.lastAction === 'bump') fire('bump');
    else fire('drive');
    if (next.van.cargo.length > prev.van.cargo.length) fire('load');
    if (next.delivered.length > prev.delivered.length) { setDrop({ x: next.van.x, y: next.van.y }); fire('deliver'); }
    const depot = next.currentLevel.tiles.find((t) => t.x === next.van.x && t.y === next.van.y)?.type === 'depot';
    if (depot && next.lastAction !== 'bump') fire('refuel');
    if (next.status === 'win') { setUnlockedLevel(Math.max(getUnlockedLevel(), Math.min(next.currentLevel.id + 1, levels.length))); fire('win'); }
    if (next.status === 'lose') fire('lose');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === 'r') load(live.current.currentLevel.id);
      if (KEYS[k]) { e.preventDefault(); move(KEYS[k]); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move, load]);

  const { van, currentLevel: level, status, delivered } = state;
  const low = van.fuel <= 3;
  const lastLevel = level.id === levels.length;
  const stars = van.movesLeft >= level.maxMoves * 0.3 ? 3 : van.movesLeft >= level.maxMoves * 0.15 ? 2 : 1;

  return (
    <main className={`game ${status === 'lose' ? 'dim' : ''}`}>
      <header>
        <h1>Depot Run</h1>
        <nav>
          {levels.map((l) => (
            <button key={l.id} aria-pressed={l.id === level.id} disabled={l.id > getUnlockedLevel()} onClick={() => load(l.id)}>Level {l.id}</button>
          ))}
          <button onClick={() => load(level.id)}>Restart</button>
        </nav>
      </header>
      <section className="status">
        <div className="fuel">Fuel {van.fuel}
          <span className={`bar ${low ? 'low' : ''}`} data-anim={anim.refuel ? 'refuel' : low ? 'low-fuel' : undefined}>
            <b style={{ width: `${(van.fuel / level.maxFuel) * 100}%` }} />
          </span>
        </div>
        <div>Moves left {van.movesLeft}</div>
        <div>Delivered {delivered.length}/{level.parcels.length}</div>
        <div className="cargo">Cargo {van.cargo.map((p) => <span key={p.id} className={`parcel ${p.color}`}>{p.symbol}</span>)}{!van.cargo.length && 'empty'}</div>
      </section>

      <div className="stage">
        <div className="board">
          {level.tiles.map((t) => (
            <div key={`${t.x}-${t.y}`} className={`tile ${t.type}`} style={at(t.x, t.y)}>
              {t.type === 'obstacle' && <Box kind={`tower h${(t.x + t.y * 3) % 3}`} />}
              {t.type === 'depot' && <Box kind="depot-b">Depot</Box>}
              {t.type === 'house' && (
                <div className={anim.deliver && drop.x === t.x && drop.y === t.y ? 'hop' : ''}
                  data-anim={anim.deliver && drop.x === t.x && drop.y === t.y ? 'deliver' : undefined}>
                  <Box kind={`house ${t.payload ? t.payload.color : 'done'}`}>{t.payload?.symbol ?? '✓'}</Box>
                </div>
              )}
            </div>
          ))}
          <div className="van" style={at(van.x, van.y)} data-anim={anim.drive ? 'drive' : undefined}>
            <div className="spin" style={{ transform: `rotateZ(${angle.current}deg)` }} data-anim={anim.turn ? 'turn' : undefined}>
              <div key={anim.bump ?? 0} className={anim.bump ? 'shake' : ''} data-anim={anim.bump ? 'bump' : undefined}>
                <Box kind="body" /><Box kind="cab" />
                <span className={`wheel w1 ${anim.drive ? 'roll' : ''}`} /><span className={`wheel w2 ${anim.drive ? 'roll' : ''}`} />
              </div>
            </div>
            {anim.load && <div key={anim.load} className="arc" data-anim="load" />}
            {status === 'lose' && <div className="smoke" data-anim={anim.lose ? 'lose' : undefined}><i /><i /><i /></div>}
          </div>
          {anim.deliver && (
            <div key={anim.deliver} className="burst" style={at(drop.x, drop.y)} data-anim="deliver">
              <span className="falling" />
              {Array.from({ length: 14 }, (_, i) => (
                <i key={i} style={{ '--a': `${i * 26}deg`, '--d': `${30 + (i % 3) * 14}px` } as React.CSSProperties} />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="pad">
        {(['up', 'left', 'down', 'right'] as Direction[]).map((d) => (
          <button key={d} className={d} aria-label={`Move ${d}`} onClick={() => move(d)}>{{ up: '▲', left: '◀', down: '▼', right: '▶' }[d]}</button>
        ))}
      </div>
      <p>Load at the depot, then drive onto the house with the matching letter. Arrows or WASD to drive, R to restart.</p>

      {status !== 'playing' && (
        <div className="overlay">
          <div className="dialog" role="dialog" aria-label={status === 'win' ? 'Level complete' : 'Game over'} data-anim={anim[status] ? status : undefined}>
            <h2>{status === 'win' ? (lastLevel ? 'All parcels delivered' : 'Level complete') : van.fuel <= 0 ? 'Out of fuel' : 'Out of moves'}</h2>
            {status === 'win' && <div className="stars">{Array.from({ length: stars }, (_, i) => <span key={i} style={{ animationDelay: `${200 + i * 220}ms` }}>★</span>)}</div>}
            <button autoFocus onClick={() => load(status === 'win' ? (lastLevel ? 1 : level.id + 1) : level.id)}>
              {status === 'lose' ? 'Play again' : lastLevel ? 'Start over' : 'Next level'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
