import { useMazeGame } from './game/useMazeGame';

import { ModePicker } from './components/ModePicker';
import { MazeBoard } from './components/MazeBoard';
import { GameControls } from './components/GameControls';
import { GameStats } from './components/GameStats';
import { GameResult } from './components/GameResult';

import './App.css';

function App() {

  const game = useMazeGame();

  const {
    maze,
    mode,
    position,
    facing,
    trail,
  } = game.state;

  return (
    <main className="app">

      <header className="app-header">
        <h1>Laberinto</h1>

        <p>
          Resolución manual, reconocimiento de voz
          e inteligencia artificial.
        </p>

        <span className="technology-label">
          React + TypeScript
        </span>
      </header>

      <ModePicker
        mode={mode}
        onSelect={game.selectMode}
      />

      <GameStats
        state={game.state}
        elapsedMs={game.elapsedMs}
      />

      <div className="game-layout">

        <MazeBoard
          maze={maze}
          position={position}
          facing={facing}
          trail={trail}
        />

        <div className="game-sidebar">

          <GameControls game={game} />

          <GameResult
            state={game.state}
            elapsedMs={game.elapsedMs}
            onReset={game.reset}
          />

        </div>

      </div>

      <footer className="app-footer">
        Desarrollo de Videojuegos · ESPE · Grupo 4
      </footer>

    </main>
  );
}

export default App;