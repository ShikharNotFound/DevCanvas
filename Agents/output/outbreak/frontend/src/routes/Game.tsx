import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { EventLog } from '@/components/EventLog';
import { Grid } from '@/components/Grid';
import { useGame } from '@/hooks/useGame';

const ACTIONS = [
  ['build_wall', 'Build wall', 1], ['drop_cure', 'Drop cure 3×3', 2], ['call_airstrike', 'Airstrike 3×3', 3],
] as const;

export function Game() {
  const { gameId } = useParams();
  const { game, replay, error, busy, showTurn, act, endTurn } = useGame(gameId);
  const [action, setAction] = useState<string>('build_wall');
  if (!game) return <main><p role="status">{error || 'Loading…'}</p></main>;

  const shown = replay ?? game;
  const over = game.status !== 'active';
  const cost = ACTIONS.find(([id]) => id === action)![2];
  const count = (type: string) => shown.grid.flat().filter((c) => c.type === type).length;

  return (
    <main className="game">
      <section>
        <Grid grid={shown.grid} disabled={busy || over || !!replay || cost > game.action_points}
          onCellClick={(r, c) => void act(action, r, c)} />
        <label>Replay: turn {shown.turn} of {game.turn}
          <input type="range" min={0} max={game.turn} value={shown.turn}
            onChange={(e) => void showTurn(Number(e.target.value))} />
        </label>
      </section>
      <aside>
        <h2>Turn {shown.turn}/50 · {replay ? 'replay' : game.status}</h2>
        {over && !replay && <p className="banner" role="status">
          {game.status === 'won' ? 'City survived. You win.' : 'No healthy humans left. You lose.'}</p>}
        <ul className="counts">
          {['human', 'infected', 'zombie', 'wall'].map((t) => <li key={t} className={t}>{t}: {count(t)}</li>)}
        </ul>
        <p>Action points: {game.action_points}</p>
        <div className="buttons">
          {ACTIONS.map(([id, label, price]) => (
            <button key={id} aria-pressed={action === id} disabled={over || !!replay || price > game.action_points}
              onClick={() => setAction(id)}>{label} ({price})</button>
          ))}
          <button className="primary" disabled={busy || over || !!replay} onClick={() => void endTurn()}>End turn</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <EventLog events={game.event_log} />
      </aside>
    </main>
  );
}
