import {
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react';

import type {
  Maze,
  Direction,
  GameMode,
  SpeechLanguage,
} from './types';

import { MAZE_MAP } from './mazeMap';

import {
  createGameState,
  gameReducer,
  getElapsedMs,
  isAutomaticMode,
} from './gameState';

import {
  createSpeechController,
  isSpeechRecognitionSupported,
} from './speechRecognition';

import type {
  SpeechController,
  SpeechStatus,
} from './speechRecognition';

// Información que mostrará la interfaz del micrófono.
interface VoiceFeedback {
  status: SpeechStatus;
  transcript: string;
  error: string | null;
}

// Referencia a la sesión de reconocimiento actual.
interface ActiveSpeechSession {
  controller: SpeechController;
  active: boolean;
}

const INITIAL_VOICE: VoiceFeedback = {
  status: 'idle',
  transcript: '',
  error: null,
};

// Convierte las teclas en direcciones de movimiento.
function directionFromKey(
  key: string,
): Direction | null {

  switch (key.toLowerCase()) {

    case 'arrowup':
    case 'w':
      return 'up';

    case 'arrowright':
    case 'd':
      return 'right';

    case 'arrowdown':
    case 's':
      return 'down';

    case 'arrowleft':
    case 'a':
      return 'left';

    default:
      return null;
  }
}

// Controlador principal del videojuego.
export function useMazeGame(maze: Maze = MAZE_MAP) {

  const [state, dispatch] = useReducer(
    gameReducer,
    maze,
    initialMaze => createGameState('manual', initialMaze),
  );

  const [language, setSpeechLanguage] =
    useState<SpeechLanguage>('es-EC');

  const [voice, setVoice] =
    useState<VoiceFeedback>(INITIAL_VOICE);

  const speechRef =
    useRef<ActiveSpeechSession | null>(null);

  const {
    mode,
    status,
    runId,
    speedMs,
    moves,
  } = state;

  // Libera la sesión y descarta sus eventos pendientes.
  const releaseVoice = useCallback(() => {

    const current = speechRef.current;

    speechRef.current = null;

    current?.controller.dispose();

  }, []);

  // Cancela el micrófono y limpia sus mensajes.
  const stopVoice = useCallback(() => {

    releaseVoice();

    setVoice(INITIAL_VOICE);

  }, [releaseVoice]);

  // Libera el micrófono al terminar o cambiar la ejecución.
  useEffect(() => {

    return releaseVoice;

  }, [releaseVoice, runId]);

  // Actualiza el cronómetro mientras la partida está activa.
  useEffect(() => {

    if (status !== 'playing') return;

    const timer = window.setInterval(() => {

      dispatch({
        type: 'tick',
        now: Date.now(),
        runId,
      });

    }, 100);

    return () => window.clearInterval(timer);

  }, [status, runId]);

  // Programa un único movimiento automático por ciclo.
  useEffect(() => {

    if (
      status !== 'playing' ||
      !isAutomaticMode(mode)
    ) {
      return;
    }

    const timer = window.setTimeout(() => {

      dispatch({
        type: 'ai-step',
        now: Date.now(),
        runId,
      });

    }, speedMs);

    return () => window.clearTimeout(timer);

  }, [mode, status, runId, speedMs, moves]);

  // Controla el modo manual mediante teclado.
  useEffect(() => {

    if (
      mode !== 'manual' ||
      status !== 'playing'
    ) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent): void {

      if (
        event.ctrlKey ||
        event.altKey ||
        event.metaKey
      ) {
        return;
      }

      // Evita interceptar teclas de campos editables.
      if (
        event.target instanceof HTMLElement &&
        event.target.closest(
          'input, textarea, select, [contenteditable="true"]',
        )
      ) {
        return;
      }

      const direction = directionFromKey(event.key);

      if (!direction) return;

      event.preventDefault();

      dispatch({
        type: 'move',
        source: 'manual',
        direction,
        now: Date.now(),
        runId,
      });
    }

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener(
        'keydown',
        handleKeyDown,
      );
    };

  }, [mode, status, runId]);

  // Cambia de modalidad y reinicia la partida.
  function selectMode(nextMode: GameMode): void {

    if (nextMode === mode) return;

    stopVoice();

    dispatch({
      type: 'select-mode',
      mode: nextMode,
    });
  }

  // Inicia o continúa la partida.
  function start(): void {

    dispatch({
      type: 'start',
      now: Date.now(),
    });
  }

  // Pausa la partida y cancela el micrófono.
  function pause(): void {

    stopVoice();

    dispatch({
      type: 'pause',
      now: Date.now(),
    });
  }

  // Reinicia todos los datos de la partida.
  function reset(): void {

    stopVoice();

    dispatch({
      type: 'reset',
    });
  }

  // Configura la velocidad de desplazamiento automático.
  function setSpeed(nextSpeedMs: number): void {

    dispatch({
      type: 'set-speed',
      speedMs: nextSpeedMs,
    });
  }

  // Permite movimientos desde botones direccionales.
  function move(direction: Direction): void {

    dispatch({
      type: 'move',
      direction,
      source: 'manual',
      now: Date.now(),
      runId,
    });
  }

  // Cambia el idioma y cancela cualquier sesión anterior.
  function setLanguage(nextLanguage: SpeechLanguage): void {

    stopVoice();

    setSpeechLanguage(nextLanguage);
  }

  // Activa el micrófono mediante una acción explícita.
  function startVoice(): boolean {

    if (
      mode !== 'voice' ||
      status !== 'playing'
    ) {
      return false;
    }

    if (speechRef.current?.active) {
      return false;
    }

    releaseVoice();

    setVoice(INITIAL_VOICE);

    const controller: SpeechController | null =
      createSpeechController({

        language,

        onCommand: direction => {

          if (
            speechRef.current?.controller !== controller
          ) {
            return;
          }

          dispatch({
            type: 'move',
            direction,
            source: 'voice',
            now: Date.now(),
            runId,
          });
        },

        onTranscript: transcript => {

          if (
            speechRef.current?.controller !== controller
          ) {
            return;
          }

          setVoice(previous => ({
            ...previous,
            transcript,
          }));
        },

        onStatus: nextStatus => {

          const session = speechRef.current;

          if (
            !session ||
            session.controller !== controller
          ) {
            return;
          }

          session.active = nextStatus !== 'idle';

          setVoice(previous => ({
            ...previous,
            status: nextStatus,
          }));
        },

        onError: error => {

          const session = speechRef.current;

          if (
            !session ||
            session.controller !== controller
          ) {
            return;
          }

          session.active = false;

          setVoice(previous => ({
            ...previous,
            status: 'idle',
            error,
          }));
        },

      });

    if (!controller) {

      setVoice({
        status: 'idle',
        transcript: '',
        error: 'Este navegador no admite reconocimiento de voz.',
      });

      return false;
    }

    speechRef.current = {
      controller,
      active: true,
    };

    const started = controller.start();

    if (!started && speechRef.current) {
      speechRef.current.active = false;
    }

    return started;
  }

  // Expone el estado y las acciones para los componentes.
  return {
    state,

    elapsedMs: getElapsedMs(state),

    language,

    voice: {
      ...voice,
      status: mode === 'voice' && status === 'playing'
        ? voice.status
        : 'idle' as const,
    },

    speechSupported: isSpeechRecognitionSupported(),

    selectMode,
    start,
    pause,
    reset,
    setSpeed,
    move,

    setLanguage,
    startVoice,
    stopVoice,
  };
}