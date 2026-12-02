import type { GameStatus } from './game/types';

import { useMazeGame } from './game/useMazeGame';

import { ModePicker } from './components/ModePicker';
import { MazeBoard } from './components/MazeBoard';
import { GameControls } from './components/GameControls';
import { GameStats } from './components/GameStats';
import { GameResult } from './components/GameResult';

import './App.css';

// Traduce los estados internos del videojuego.
const STATUS_LABELS: Record<GameStatus, string> = {
  ready: 'Preparado',
  playing: 'En juego',
  paused: 'Pausado',
  won: 'Meta alcanzada',
  stuck: 'IA bloqueada',
};

function App() {

  const game = useMazeGame();

  const {
    maze,
    mode,
    status,
    position,
    facing,
    trail,
  } = game.state;

  return (
    <div className="app" data-status={status}>

      <header className="topbar">
        <div className="brand">
          <svg
            className="brand-mark"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="square"
            aria-hidden="true"
          >
            <rect x="2.5" y="2.5" width="19" height="19" />
            <path d="M2.5 8.5h6M14 8.5h7.5M2.5 15.5h10M16.5 15.5h5" />
            <path d="M8.5 8.5v7M15 2.5v6" />
            <circle cx="8.5" cy="15.5" r="1.6" fill="currentColor" stroke="none" />
          </svg>

          <div className="brand-copy">
            <h1>Laberinto</h1>
            <p>Jardín de seto · ESPE Grupo 4</p>
          </div>
        </div>

        <p
          className="status"
          aria-live="polite"
          data-testid="game-status"
        >
          <span className="status-dot" aria-hidden="true" />
          {STATUS_LABELS[status]}
        </p>
      </header>

      <main className="stage">
        <section className="board-stage" aria-label="Tablero del laberinto">
          <div className="board-frame">
            <MazeBoard
              maze={maze}
              position={position}
              facing={facing}
              trail={trail}
              explored={game.state.explored}
            />

            <GameResult
              state={game.state}
              elapsedMs={game.elapsedMs}
              onReset={game.reset}
            />
          </div>
        </section>

        <aside className="desk" aria-label="Controles del juego">
          <ModePicker
            mode={mode}
            onSelect={game.selectMode}
          />

          <GameStats
            state={game.state}
            elapsedMs={game.elapsedMs}
          />

          <GameControls game={game} />
        </aside>
      </main>

    </div>
  );
}

export default App;
