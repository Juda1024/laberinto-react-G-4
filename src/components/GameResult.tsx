import type { GameState } from '../game/gameState';

import { formatTime } from '../utils/formatTime';

interface GameResultProps {
  state: GameState;
  elapsedMs: number;
  onReset: () => void;
}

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
    <section
      className={`game-result ${
        hasWon ? 'result-won' : 'result-stuck'
      }`}
      role="status"
    >
      <h2>
        {hasWon
          ? '¡Laberinto completado!'
          : 'La IA no pudo continuar'}
      </h2>

      <p>
        {hasWon
          ? 'El personaje ha alcanzado la meta.'
          : 'Se detectó un ciclo o no existen movimientos disponibles.'}
      </p>

      <p>
        Movimientos: <strong>{moves}</strong>
      </p>

      <p>
        Tiempo:{' '}
        <strong>{formatTime(elapsedMs)}</strong>
      </p>

      <button
        type="button"
        onClick={onReset}
      >
        Nueva partida
      </button>
    </section>
  );
}