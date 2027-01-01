import { useCallback, useEffect, useRef, useState } from 'react';
import type { CellData } from '@/components/Grid';
import { api, errorText } from '@/utils/api';

export interface Game {
  game_id: string; seed: number; turn: number; action_points: number;
  status: 'active' | 'won' | 'lost'; grid: CellData[][]; event_log: string[];
}
export interface Snapshot { turn: number; grid: CellData[][] }

export function useGame(id?: string) {
  const [game, setGame] = useState<Game | null>(null);
  const [replay, setReplay] = useState<Snapshot | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const wanted = useRef<number | null>(null);

  const run = useCallback(async (request: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await request(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }, []);

  useEffect(() => {
    setGame(null);
    setReplay(null);
    wanted.current = null;
    void run(async () => setGame((await api.get<Game>(`/games/${id}`)).data));
  }, [id, run]);

  const post = (path: string, body?: object) =>
    run(async () => setGame((await api.post<Game>(`/games/${id}/${path}`, body)).data));

  // Only the latest requested turn is shown, even if responses arrive out of order.
  const showTurn = async (turn: number) => {
    wanted.current = turn;
    if (turn === game?.turn) return setReplay(null);
    try {
      const { data } = await api.get<Snapshot>(`/games/${id}/turns/${turn}`);
      if (wanted.current === turn) setReplay(data);
    } catch (e) { setError(errorText(e)); }
  };

  return {
    game, replay, error, busy, showTurn,
    act: (type: string, row: number, col: number) => post('actions', { actions: [{ type, row, col }] }),
    endTurn: () => post('end-turn'),
  };
}
