import { useEffect, useState } from 'react';
import { api } from '@/utils/api';

interface LeaderboardEntry {
  game_id: string;
  seed: number;
  survivors: number;
}

export function Leaderboard() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/leaderboard');
      const data = response.data as LeaderboardEntry[];
      setEntries(Array.isArray(data) ? data.slice(0, 10) : []);
    } catch {
      setEntries([]);
      setError('Unable to load leaderboard. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLeaderboard();
  }, []);

  return (
    <main>
      <h1>Leaderboard</h1>

      <button type="button" onClick={() => void loadLeaderboard()} disabled={loading}>
        {loading ? 'Loading…' : 'Refresh'}
      </button>

      {loading && <p>Loading leaderboard…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && entries.length === 0 && <p>No finished games yet.</p>}

      {!loading && !error && entries.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Seed</th>
              <th>Survivors</th>
              <th>Game ID</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, index) => (
              <tr key={entry.game_id}>
                <td>{index + 1}</td>
                <td>{entry.seed}</td>
                <td>{entry.survivors}</td>
                <td>{entry.game_id}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}