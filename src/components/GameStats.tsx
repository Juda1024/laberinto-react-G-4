import type { GameState } from '../game/gameState';

import { formatTime } from '../utils/formatTime';

interface GameStatsProps {
  state: GameState;
  elapsedMs: number;
}

// Lecturas de la partida: movimientos, tiempo y posición.
export function GameStats({
  state,
  elapsedMs,
}: GameStatsProps) {

  const row = String(state.position.row + 1).padStart(2, '0');
  const col = String(state.position.col + 1).padStart(2, '0');

  return (
    <section
      className="desk-block desk-stats"
      aria-label="Estadísticas de la partida"
    >
      <div className="stat">
        <span className="eyebrow">Movimientos</span>
        <strong className="stat-value" data-testid="move-count">
          {state.moves}
        </strong>
      </div>

      <div className="stat">
        <span className="eyebrow">Tiempo</span>
        <strong className="stat-value" data-testid="elapsed-time">
          {formatTime(elapsedMs)}
        </strong>
      </div>

      <div className="stat">
        <span className="eyebrow">Posición</span>
        <strong className="stat-value">
          ({row}, {col})
        </strong>
      </div>
    </section>
  );
}
