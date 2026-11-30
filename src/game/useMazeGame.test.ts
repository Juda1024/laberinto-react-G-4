// @vitest-environment jsdom

import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  act,
  cleanup,
  renderHook,
} from '@testing-library/react';

import { useMazeGame } from './useMazeGame';

import type { Maze } from './types';

import type {
  SpeechRecognitionPort,
  SpeechResult,
} from './speechRecognition';

// Simula el reconocimiento de voz del navegador.
class FakeRecognition implements SpeechRecognitionPort {

  static instances: FakeRecognition[] = [];

  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 1;

  onstart: SpeechRecognitionPort['onstart'] = null;
  onend: SpeechRecognitionPort['onend'] = null;
  onresult: SpeechRecognitionPort['onresult'] = null;
  onerror: SpeechRecognitionPort['onerror'] = null;

  start = vi.fn();
  abort = vi.fn();

  constructor() {
    FakeRecognition.instances.push(this);
  }
}

// Obtiene la sesión simulada más reciente.
function getRecognition(): FakeRecognition {

  const recognition = FakeRecognition.instances.at(-1);

  if (!recognition) {
    throw new Error('No existe una sesión de voz.');
  }

  return recognition;
}

// Simula un comando reconocido por el micrófono.
function emitCommand(
  recognition: FakeRecognition,
  transcript: string,
): void {

  const result: SpeechResult = Object.assign(
    [{ transcript }],
    { isFinal: true },
  );

  recognition.onresult?.({
    resultIndex: 0,
    results: [result],
  });
}

// Avanza los temporizadores de forma controlada.
function advanceTime(milliseconds: number): void {

  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}

beforeEach(() => {

  vi.useFakeTimers();
  vi.setSystemTime(0);

  FakeRecognition.instances = [];

  vi.stubGlobal(
    'SpeechRecognition',
    FakeRecognition,
  );
});

afterEach(() => {

  cleanup();

  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Controlador general del videojuego', () => {

  it('inicia con la modalidad manual preparada', () => {
    const { result } = renderHook(() => useMazeGame());

    expect(result.current.state.mode).toBe('manual');
    expect(result.current.state.status).toBe('ready');
    expect(result.current.state.moves).toBe(0);
  });

  it('permite iniciar una partida', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.start();
    });

    expect(result.current.state.status).toBe('playing');
  });

  it('procesa movimientos desde los controles', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.move('down');
    });

    expect(result.current.state.moves).toBe(1);

    expect(result.current.state.position).toEqual({
      row: 2,
      col: 2,
    });
  });

  it('procesa movimientos mediante las flechas del teclado', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.start();
    });

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
        }),
      );
    });

    expect(result.current.state.moves).toBe(1);
  });

  it('permite utilizar las teclas WASD', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.start();
    });

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 's',
        }),
      );
    });

    expect(result.current.state.moves).toBe(1);
  });

  it('bloquea los movimientos contra paredes', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.move('up');
    });

    expect(result.current.state.moves).toBe(0);
  });

  it('ignora el teclado en modalidad de voz', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
        }),
      );
    });

    expect(result.current.state.moves).toBe(0);
  });

});

describe('Temporizadores y modalidades automáticas', () => {

  it.each([
    'right-hand',
    'left-hand',
  ] as const)(
    'ejecuta automáticamente la modalidad %s',
    mode => {

      const { result } = renderHook(
        () => useMazeGame(),
      );

      act(() => {
        result.current.selectMode(mode);
      });

      act(() => {
        result.current.start();
      });

      advanceTime(150);

      expect(result.current.state.moves).toBe(1);
    },
  );

  it('detiene los movimientos automáticos al pausar', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('right-hand');
    });

    act(() => {
      result.current.start();
    });

    advanceTime(150);

    act(() => {
      result.current.pause();
    });

    const moves = result.current.state.moves;

    advanceTime(5000);

    expect(result.current.state.moves).toBe(moves);
    expect(result.current.state.status).toBe('paused');
  });

  it('continúa los movimientos después de una pausa', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('left-hand');
    });

    act(() => {
      result.current.start();
    });

    advanceTime(150);

    act(() => {
      result.current.pause();
    });

    act(() => {
      result.current.start();
    });

    advanceTime(150);

    expect(result.current.state.moves).toBe(2);
  });

  it('cancela los movimientos pendientes al reiniciar', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('right-hand');
    });

    act(() => {
      result.current.start();
    });

    advanceTime(50);

    act(() => {
      result.current.reset();
    });

    advanceTime(5000);

    expect(result.current.state.moves).toBe(0);
    expect(result.current.state.status).toBe('ready');

    expect(result.current.state.position).toEqual({
      row: 1,
      col: 2,
    });
  });

  it('cancela la IA al cambiar de modalidad', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('left-hand');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.selectMode('manual');
    });

    advanceTime(5000);

    expect(result.current.state.mode).toBe('manual');
    expect(result.current.state.moves).toBe(0);
  });

  it('respeta los cambios de velocidad', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('right-hand');
    });

    act(() => {
      result.current.start();
    });

    advanceTime(50);

    act(() => {
      result.current.setSpeed(300);
    });

    advanceTime(299);

    expect(result.current.state.moves).toBe(0);

    advanceTime(1);

    expect(result.current.state.moves).toBe(1);
  });

  it('finaliza los movimientos automáticos al alcanzar la meta', () => {
    const maze: Maze = [[2, 3]];

    const { result } = renderHook(
      () => useMazeGame(maze),
    );

    act(() => {
      result.current.selectMode('right-hand');
    });

    act(() => {
      result.current.start();
    });

    advanceTime(150);

    expect(result.current.state.status).toBe('won');

    advanceTime(5000);

    expect(result.current.state.moves).toBe(1);
  });

});

describe('Integración del cronómetro', () => {

  it('actualiza el tiempo mientras la partida está activa', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.start();
    });

    advanceTime(1000);

    expect(result.current.elapsedMs).toBe(1000);
  });

  it('no contabiliza el tiempo de pausa', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.start();
    });

    advanceTime(1000);

    act(() => {
      result.current.pause();
    });

    advanceTime(5000);

    expect(result.current.elapsedMs).toBe(1000);

    act(() => {
      result.current.start();
    });

    advanceTime(1000);

    expect(result.current.elapsedMs).toBe(2000);
  });

  it('reinicia correctamente el cronómetro', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.start();
    });

    advanceTime(1000);

    act(() => {
      result.current.reset();
    });

    expect(result.current.elapsedMs).toBe(0);
  });

});

describe('Integración del reconocimiento de voz', () => {

  it('no permite activar el micrófono en modo manual', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.start();
    });

    act(() => {
      expect(result.current.startVoice()).toBe(false);
    });

    expect(FakeRecognition.instances).toHaveLength(0);
  });

  it('no permite activar el micrófono antes de iniciar', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      expect(result.current.startVoice()).toBe(false);
    });

    expect(FakeRecognition.instances).toHaveLength(0);
  });

  it('procesa un movimiento mediante voz', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      expect(result.current.startVoice()).toBe(true);
    });

    act(() => {
      getRecognition().onstart?.();
    });

    expect(result.current.voice.status).toBe('listening');

    act(() => {
      emitCommand(getRecognition(), 'abajo');
    });

    expect(result.current.state.moves).toBe(1);

    expect(result.current.voice.transcript).toBe('abajo');
  });

  it('bloquea comandos de voz contra paredes', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.startVoice();
    });

    act(() => {
      emitCommand(getRecognition(), 'arriba');
    });

    expect(result.current.state.moves).toBe(0);
  });

  it('libera el micrófono al pausar', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.startVoice();
    });

    const recognition = getRecognition();

    act(() => {
      result.current.pause();
    });

    expect(recognition.abort).toHaveBeenCalledOnce();

    expect(result.current.voice.status).toBe('idle');
  });

  it('libera el micrófono al cambiar de modalidad', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.startVoice();
    });

    const recognition = getRecognition();

    act(() => {
      result.current.selectMode('manual');
    });

    expect(recognition.abort).toHaveBeenCalledOnce();

    act(() => {
      emitCommand(recognition, 'abajo');
    });

    expect(result.current.state.moves).toBe(0);
  });

  it('libera el micrófono al reiniciar', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.startVoice();
    });

    const recognition = getRecognition();

    act(() => {
      result.current.reset();
    });

    expect(recognition.abort).toHaveBeenCalledOnce();

    expect(result.current.state.status).toBe('ready');
  });

  it('permite cambiar el idioma a inglés', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
      result.current.setLanguage('en-US');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.startVoice();
    });

    expect(getRecognition().lang).toBe('en-US');

    act(() => {
      emitCommand(getRecognition(), 'down');
    });

    expect(result.current.state.moves).toBe(1);
  });

  it('informa cuando se deniega el permiso del micrófono', () => {
    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.startVoice();
    });

    act(() => {
      getRecognition().onerror?.({
        error: 'not-allowed',
      });
    });

    expect(result.current.voice.error)
      .toBe('Permiso del micrófono denegado.');

    expect(result.current.voice.status).toBe('idle');
  });

  it('gestiona navegadores sin reconocimiento de voz', () => {
    vi.stubGlobal('SpeechRecognition', undefined);
    vi.stubGlobal('webkitSpeechRecognition', undefined);

    const { result } = renderHook(() => useMazeGame());

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      expect(result.current.startVoice()).toBe(false);
    });

    expect(result.current.speechSupported).toBe(false);
    expect(result.current.voice.error).not.toBeNull();
  });

  it('libera el micrófono al alcanzar la meta', () => {
    const maze: Maze = [[2, 3]];

    const { result } = renderHook(
      () => useMazeGame(maze),
    );

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.startVoice();
    });

    const recognition = getRecognition();

    act(() => {
      emitCommand(recognition, 'derecha');
    });

    expect(result.current.state.status).toBe('won');

    expect(recognition.abort).toHaveBeenCalledOnce();

    expect(result.current.voice.status).toBe('idle');
  });

  it('libera el micrófono al desmontar el controlador', () => {
    const { result, unmount } = renderHook(
      () => useMazeGame(),
    );

    act(() => {
      result.current.selectMode('voice');
    });

    act(() => {
      result.current.start();
    });

    act(() => {
      result.current.startVoice();
    });

    const recognition = getRecognition();

    unmount();

    expect(recognition.abort).toHaveBeenCalledOnce();
  });

});