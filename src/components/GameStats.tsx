import type { GameStatus } from '../game/types';
import type { GameState } from '../game/gameState';

import { formatTime } from '../utils/formatTime';

interface GameStatsProps {
  state: GameState;
  elapsedMs: number;
}

// Traduce los estados internos del videojuego.
const STATUS_LABELS: Record<GameStatus, string> = {
  ready: 'Preparado',
  playing: 'En juego',
  paused: 'Pausado',
  won: 'Meta alcanzada',
  stuck: 'IA bloqueada',
};

export function GameStats({
  state,
  elapsedMs,
}: GameStatsProps) {

  return (
    <section
      className="stats-grid"
      aria-label="Estadísticas de la partida"
    >
      <div className="stat-card">
        <span>Movimientos</span>
        <strong data-testid="move-count">
          {state.moves}
        </strong>
      </div>

      <div className="stat-card">
        <span>Tiempo</span>
        <strong data-testid="elapsed-time">
          {formatTime(elapsedMs)}
        </strong>
      </div>

      <div className="stat-card">
        <span>Estado</span>
        <strong
          className={`status-${state.status}`}
          data-testid="game-status"
          aria-live="polite"
        >
          {STATUS_LABELS[state.status]}
        </strong>
      </div>

      <div className="stat-card">
        <span>Posición (fila, columna)</span>
        <strong>
          ({state.position.row + 1},{' '}
          {state.position.col + 1})
        </strong>
      </div>
    </section>
  );
}