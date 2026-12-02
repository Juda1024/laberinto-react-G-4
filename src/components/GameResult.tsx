import type { GameState } from '../game/gameState';

import { formatTime } from '../utils/formatTime';

interface GameResultProps {
  state: GameState;
  elapsedMs: number;
  onReset: () => void;
}

// Resultado de la partida, superpuesto sobre el tablero.
export function GameResult({
  state,
  elapsedMs,
  onReset,
}: GameResultProps) {

  const { status, moves } = state;

  // Solo muestra resultados en estados terminales.
  if (
    status !== 'won' &&
    status !== 'stuck'
  ) {
    return null;
  }

  const hasWon = status === 'won';

  return (
    <div className="board-result" role="status">
      <div
        className={`result-card ${
          hasWon ? 'result-card--won' : 'result-card--stuck'
        }`}
      >
        <span
          className={`eyebrow ${
            hasWon ? 'result-eyebrow' : 'result-eyebrow--stuck'
          }`}
        >
          {hasWon ? 'Recorrido completado' : 'Sin salida'}
        </span>

        <h2>
          {hasWon
            ? '¡Laberinto completado!'
            : 'La IA no pudo continuar'}
        </h2>

        {!hasWon && (
          <p>
            Se detectó un ciclo o no existen movimientos disponibles.
          </p>
        )}

        <dl className="result-stats">
          <div>
            <dt>Movimientos</dt>
            <dd>{moves}</dd>
          </div>

          <div>
            <dt>Tiempo</dt>
            <dd>{formatTime(elapsedMs)}</dd>
          </div>
        </dl>

        <button type="button" className="btn btn--primary" onClick={onReset}>
          Nueva partida
        </button>
      </div>
    </div>
  );
}
