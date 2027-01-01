import { Routes, Route, Link } from "react-router-dom";
import { Home } from "./routes/Home";
import { Game } from "./routes/Game";
import { Leaderboard } from "./routes/Leaderboard";

export function App() {
  return (
    <div>
      <nav>
        <Link to="/">
          Home
        </Link>
        <Link to="/leaderboard">Leaderboard</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/game/:gameId" element={<Game />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
      </Routes>
    </div>
  );
}