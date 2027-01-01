import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { api, errorText } from '@/utils/api';

type CreateGameResponse = {
  game_id?: string;
  id?: string;
};

type CreateGamePayload = {
  num_humans: number;
  num_zombies: number;
  num_walls: number;
  seed: number;
};

export function Home() {
  const navigate = useNavigate();
  const [numHumans, setNumHumans] = useState(30);
  const [numZombies, setNumZombies] = useState(10);
  const [numWalls, setNumWalls] = useState(20);
  const [seed, setSeed] = useState(123456);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [games, setGames] = useState<{ game_id: string; seed: number; turn: number; status: string }[]>([]);
  useEffect(() => {
    api.get('/games').then((r) => setGames(r.data)).catch((e) => setError(errorText(e)));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const payload: CreateGamePayload = {
        num_humans: numHumans,
        num_zombies: numZombies,
        num_walls: numWalls,
        seed,
      };

      const response = await api.post<CreateGameResponse>('/games', payload);
      const gameId = response.data?.game_id ?? response.data?.id;

      if (!gameId) {
        setError('Could not create game.');
        return;
      }

      navigate(`/game/${gameId}`);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="home">
      <section className="hero">
        <p className="eyebrow">Zombie Outbreak Simulator</p>
        <h1>Contain the outbreak.</h1>
        <p className="lede">
          Set the initial outbreak, spend your action points, and keep someone alive for 50 turns.
        </p>

        <form onSubmit={handleSubmit} className="create-game">
          <div className="field">
            <label htmlFor="num-humans">Humans</label>
            <input
              id="num-humans"
              name="num_humans"
              type="number" min={1} max={100} required
              value={numHumans}
              onChange={(event) => setNumHumans(Number(event.target.value))}
            />
          </div>

          <div className="field">
            <label htmlFor="num-zombies">Zombies</label>
            <input
              id="num-zombies"
              name="num_zombies"
              type="number" min={1} max={100} required
              value={numZombies}
              onChange={(event) => setNumZombies(Number(event.target.value))}
            />
          </div>

          <div className="field">
            <label htmlFor="num-walls">Walls</label>
            <input
              id="num-walls"
              name="num_walls"
              type="number" min={0} max={100} required
              value={numWalls}
              onChange={(event) => setNumWalls(Number(event.target.value))}
            />
          </div>

          <div className="field">
            <label htmlFor="seed">Seed</label>
            <input
              id="seed"
              name="seed"
              type="number" min={1} max={999999} required
              value={seed}
              onChange={(event) => setSeed(Number(event.target.value))}
            />
          </div>

          <div className="actions">
            <button type="submit" disabled={submitting}>
              {submitting ? 'Starting...' : 'Start game'}
            </button>
          </div>

          {error ? <p className="error" role="alert">{error}</p> : null}
        </form>
      </section>
      <section>
        <h2>Saved games</h2>
        {games.length === 0 && <p>No saved games.</p>}
        <ul className="saved">
          {games.map((g) => (
            <li key={g.game_id}>
              <Link to={`/game/${g.game_id}`}>
                Seed {g.seed} · turn {g.turn} · {g.status} · {g.status === 'active' ? 'Resume' : 'Replay'}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}