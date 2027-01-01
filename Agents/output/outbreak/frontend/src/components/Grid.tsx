import { useState, type KeyboardEvent } from 'react';

export interface CellData { type: 'empty' | 'human' | 'infected' | 'zombie' | 'wall'; turns_infected?: number | null }

interface Props { grid: CellData[][]; disabled?: boolean; onCellClick: (r: number, c: number) => void }

// Shapes differ as well as colors, so types stay distinguishable without color.
function Shape({ type }: { type: CellData['type'] }) {
  if (type === 'wall') return <rect x="1" y="1" width="8" height="8" />;
  if (type === 'zombie') return <path d="M2 2 8 8M8 2 2 8" />;
  if (type === 'infected') return <path d="M5 1 9 9H1Z" />;
  return <circle cx="5" cy="5" r="3" />;
}

export function Grid({ grid, disabled, onCellClick }: Props) {
  const [[row, col], setCursor] = useState([0, 0]);
  const clamp = (n: number) => Math.min(19, Math.max(0, n));
  const fire = (r: number, c: number) => { setCursor([r, c]); if (!disabled) onCellClick(r, c); };
  const onKey = (e: KeyboardEvent) => {
    const moves: Record<string, number[]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const m = moves[e.key];
    if (m) setCursor([clamp(row + m[0]), clamp(col + m[1])]);
    else if (e.key === 'Enter' || e.key === ' ') fire(row, col);
    else return;
    e.preventDefault();
  };
  const here = grid[row][col].type;
  return (
    <div className="radar">
      <svg viewBox="0 0 200 200" tabIndex={0} onKeyDown={onKey} role="application"
        aria-label={`City grid. Arrows move, Enter acts. Row ${row}, column ${col}: ${here}`}>
        {grid.map((line, r) => line.map((cell, c) => (
          <g key={`${r}-${c}`} transform={`translate(${c * 10} ${r * 10})`} onClick={() => fire(r, c)}>
            <rect className="tile" width="10" height="10" />
            {cell.type !== 'empty' && <g key={cell.type} className={`unit ${cell.type}`}><Shape type={cell.type} /></g>}
            <title>{`(${r},${c}) ${cell.type}`}</title>
          </g>
        )))}
        <rect className="cursor" x={col * 10} y={row * 10} width="10" height="10" />
      </svg>
      <p aria-live="polite">Cursor ({row},{col}): {here}</p>
    </div>
  );
}
