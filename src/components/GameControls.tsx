import type { Direction, SpeechLanguage } from '../game/types';

import type { useMazeGame } from '../game/useMazeGame';

import { isAutomaticMode, MIN_AI_DELAY, MAX_AI_DELAY } from '../game/gameState';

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
    direction: 'up',
    label: 'Arriba',
    symbol: '↑',
  },
  {
    direction: 'left',
    label: 'Izquierda',
    symbol: '←',
  },
  {
    direction: 'down',
    label: 'Abajo',
    symbol: '↓',
  },
  {
    direction: 'right',
    label: 'Derecha',
    symbol: '→',
  },
];

const VOICE_LABELS = {
  starting: 'Iniciando...',
  listening: 'Escuchando',
  idle: 'Desactivado',
} as const;

export function GameControls({ game }: GameControlsProps) {
  const { mode, status, speedMs } = game.state;

  const isPlaying = status === 'playing';

  const canStart = status === 'ready' || status === 'paused';

  const voiceActive = game.voice.status !== 'idle';

  const listening = game.voice.status === 'listening';

  return (
    <>
      {/* Transporte de la partida. */}
      <div className="desk-block desk-transport">
        <button
          type="button"
          className="btn btn--primary"
          disabled={!canStart}
          onClick={game.start}
        >
          {status === 'paused' ? 'Continuar' : 'Iniciar'}
        </button>

        <button
          type="button"
          className="btn"
          disabled={!isPlaying}
          onClick={game.pause}
        >
          Pausar
        </button>

        <button type="button" className="btn" onClick={game.reset}>
          Reiniciar
        </button>
      </div>

      {/* Controles exclusivos de la modalidad manual. */}
      {mode === 'manual' && (
        <section className="desk-block mode-panel">
          <div className="dpad" role="group" aria-label="Controles de dirección">
            {DIRECTIONS.map(item => (
              <button
                key={item.direction}
                type="button"
                className={`key key--${item.direction}`}
                aria-label={item.label}
                disabled={!isPlaying}
                onClick={() => game.move(item.direction)}
              >
                {item.symbol}
              </button>
            ))}
          </div>

          <p className="desk-hint">También con flechas o WASD.</p>
        </section>
      )}

      {/* Controles exclusivos del reconocimiento de voz. */}
      {mode === 'voice' && (
        <section className="desk-block mode-panel">
          <h2 className="field">Reconocimiento de voz</h2>

          {!game.speechSupported && (
            <p role="alert" className="error-message">
              Este navegador no admite reconocimiento de voz. Utiliza Microsoft
              Edge.
            </p>
          )}

          <label className="field" htmlFor="speech-language">
            Idioma
          </label>

          <select
            id="speech-language"
            className="select"
            value={game.language}
            onChange={(event) =>
              game.setLanguage(event.target.value as SpeechLanguage)
            }
          >
            <option value="es-EC">Español · es-EC</option>

            <option value="en-US">English · en-US</option>
          </select>

          <p className="desk-hint">
            Comandos:{' '}
            {game.language === 'es-EC'
              ? 'arriba, derecha, abajo, izquierda.'
              : 'up, right, down, left.'}
          </p>

          <div className="voice-actions">
            <button
              type="button"
              className="btn btn--primary"
              disabled={!isPlaying || !game.speechSupported || voiceActive}
              onClick={game.startVoice}
            >
              Activar micrófono
            </button>

            <button
              type="button"
              className="btn"
              disabled={!voiceActive}
              onClick={game.stopVoice}
            >
              Desactivar micrófono
            </button>
          </div>

          <p className="voice-status" aria-live="polite">
            <span
              className={`status-dot ${
                listening ? 'status-dot--listening' : ''
              }`}
              aria-hidden="true"
            />
            Micrófono: <strong>{VOICE_LABELS[game.voice.status]}</strong>
          </p>

          <div className="transcript">
            <span className="eyebrow">Último comando</span>
            <strong className="transcript-value">
              {game.voice.transcript || '—'}
            </strong>
          </div>

          <p className="desk-note">
            Requiere Microsoft Edge y permisos de micrófono.
          </p>

          {game.voice.error && (
            <p role="alert" className="error-message">
              {game.voice.error}
            </p>
          )}
        </section>
      )}

      {/* Controles compartidos por las dos IA. */}
      {isAutomaticMode(mode) && (
        <section className="desk-block mode-panel">
          <h2 className="field">Resolución automática</h2>

          <p className="desk-hint">
            {mode === 'right-hand'
              ? 'Sigue la pared derecha.'
              : 'Sigue la pared izquierda.'}
          </p>

          <div className="slider-block">
            <label className="slider-label" htmlFor="ai-speed">
              Intervalo entre movimientos: <strong>{speedMs} ms</strong>
            </label>

            <input
              id="ai-speed"
              className="range"
              type="range"
              min={MIN_AI_DELAY}
              max={MAX_AI_DELAY}
              step={50}
              value={speedMs}
              onChange={(event) => game.setSpeed(Number(event.target.value))}
            />

            <div className="slider-ends">
              <span>Más rápido</span>
              <span>Más lento</span>
            </div>
          </div>

          <p className="rate">
            Velocidad <strong>{(1000 / speedMs).toFixed(1)} pasos/s</strong>
          </p>
        </section>
      )}
    </>
  );
}
