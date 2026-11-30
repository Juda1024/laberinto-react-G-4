import type { Direction, SpeechLanguage } from "../game/types";

import type { useMazeGame } from "../game/useMazeGame";

import { isAutomaticMode, MIN_AI_DELAY, MAX_AI_DELAY } from "../game/gameState";

interface GameControlsProps {
  game: ReturnType<typeof useMazeGame>;
}

// Botones disponibles para el movimiento manual.
const DIRECTIONS: {
  direction: Direction;
  label: string;
  symbol: string;
}[] = [
  {
    direction: "up",
    label: "Arriba",
    symbol: "↑",
  },
  {
    direction: "left",
    label: "Izquierda",
    symbol: "←",
  },
  {
    direction: "down",
    label: "Abajo",
    symbol: "↓",
  },
  {
    direction: "right",
    label: "Derecha",
    symbol: "→",
  },
];

export function GameControls({ game }: GameControlsProps) {
  const { mode, status, speedMs } = game.state;

  const isPlaying = status === "playing";

  const canStart = status === "ready" || status === "paused";

  const voiceActive = game.voice.status !== "idle";

  return (
    <section className="control-panel" aria-label="Controles del juego">
      <h2>Controles</h2>

      {/* Controles generales de la partida. */}
      <div className="button-group">
        <button
          type="button"
          className="primary-button"
          disabled={!canStart}
          onClick={game.start}
        >
          {status === "paused" ? "Continuar" : "Iniciar"}
        </button>

        <button type="button" disabled={!isPlaying} onClick={game.pause}>
          Pausar
        </button>

        <button type="button" onClick={game.reset}>
          Reiniciar
        </button>
      </div>

      {/* Controles exclusivos de la modalidad manual. */}
      {mode === "manual" && (
        <div className="mode-controls">
          <h3>Movimiento manual</h3>

          <p>
            Utiliza las flechas del teclado, las teclas WASD o estos botones.
          </p>

          <div className="direction-pad">
            {DIRECTIONS.map((item) => (
              <button
                key={item.direction}
                type="button"
                className={`direction-${item.direction}`}
                aria-label={item.label}
                disabled={!isPlaying}
                onClick={() => game.move(item.direction)}
              >
                {item.symbol}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Controles exclusivos del reconocimiento de voz. */}
      {mode === "voice" && (
        <div className="mode-controls">
          <h3>Reconocimiento de voz</h3>

          {!game.speechSupported && (
            <p role="alert" className="error-message">
              Este navegador no admite reconocimiento de voz. Utiliza Microsoft
              Edge.
            </p>
          )}

          <label htmlFor="speech-language">Idioma</label>

          <select
            id="speech-language"
            value={game.language}
            onChange={(event) =>
              game.setLanguage(event.target.value as SpeechLanguage)
            }
          >
            <option value="es-EC">Español</option>

            <option value="en-US">English</option>
          </select>

          <p>
            Comandos:{" "}
            {game.language === "es-EC"
              ? "Arriba, derecha, abajo, izquierda."
              : "Up, right, down, left."}
          </p>

          <div className="button-group">
            <button
              type="button"
              className="primary-button"
              disabled={!isPlaying || !game.speechSupported || voiceActive}
              onClick={game.startVoice}
            >
              Activar micrófono
            </button>

            <button
              type="button"
              disabled={!voiceActive}
              onClick={game.stopVoice}
            >
              Desactivar micrófono
            </button>
          </div>

          <p aria-live="polite">
            Micrófono:{" "}
            <strong>
              {game.voice.status === "starting"
                ? "Iniciando..."
                : game.voice.status === "listening"
                  ? "Escuchando"
                  : "Desactivado"}
            </strong>
          </p>

          <p>
            Último texto reconocido:{" "}
            <strong>{game.voice.transcript || "—"}</strong>
          </p>

          {game.voice.error && (
            <p role="alert" className="error-message">
              {game.voice.error}
            </p>
          )}
        </div>
      )}

      {/* Controles compartidos por las dos IA. */}
      {isAutomaticMode(mode) && (
        <div className="mode-controls">
          <h3>Resolución automática</h3>

          <p>
            {mode === "right-hand"
              ? "Estrategia de seguimiento de la pared derecha."
              : "Estrategia de seguimiento de la pared izquierda."}
          </p>

          <label htmlFor="ai-speed">
            Intervalo entre movimientos: {speedMs} ms
          </label>

          <input
            id="ai-speed"
            type="range"
            min={MIN_AI_DELAY}
            max={MAX_AI_DELAY}
            step={50}
            value={speedMs}
            onChange={(event) => game.setSpeed(Number(event.target.value))}
          />

          <div className="range-labels">
            <span>Más rápido</span>
            <span>Más lento</span>
          </div>

          <p>
            Velocidad: <strong>{(1000 / speedMs).toFixed(1)} pasos/s</strong>
          </p>
        </div>
      )}
    </section>
  );
}
