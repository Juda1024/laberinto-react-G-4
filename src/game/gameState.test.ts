import { describe, expect, it } from 'vitest';

import type {
  Maze,
  GameMode,
  Direction,
} from './types';

import {
  createGameState,
  gameReducer,
  getElapsedMs,
  isAutomaticMode,
  DEFAULT_AI_DELAY,
  MIN_AI_DELAY,
  MAX_AI_DELAY,
} from './gameState';

import type { GameState } from './gameState';

// Crea una partida en ejecución para las pruebas.
function running(
  mode: GameMode = 'manual',
  maze?: Maze,
): GameState {

  return gameReducer(
    createGameState(mode, maze),
    {
      type: 'start',
      now: 0,
    },
  );
}

// Simula un movimiento del jugador.
function move(
  state: GameState,
  direction: Direction,
  source: 'manual' | 'voice' = 'manual',
): GameState {

  return gameReducer(state, {
    type: 'move',
    direction,
    source,
    now: 100,
    runId: state.runId,
  });
}

// Simula una decisión automática.
function aiStep(state: GameState): GameState {

  return gameReducer(state, {
    type: 'ai-step',
    now: (state.moves + 1) * 150,
    runId: state.runId,
  });
}

describe('Estado inicial de la partida', () => {

  it('inicia en modalidad manual', () => {
    expect(createGameState().mode).toBe('manual');
  });

  it('inicia en estado ready', () => {
    expect(createGameState().status).toBe('ready');
  });

  it('localiza correctamente al personaje', () => {
    expect(createGameState().position)
      .toEqual({ row: 1, col: 2 });
  });

  it('determina la orientación inicial', () => {
    expect(createGameState().facing).toBe('down');
  });

  it('inicia sin movimientos', () => {
    expect(createGameState().moves).toBe(0);
  });

  it('incluye el inicio en el recorrido', () => {
    const state = createGameState();

    expect(state.trail).toEqual([state.position]);
  });

  it('inicia con la velocidad predeterminada', () => {
    expect(createGameState().speedMs)
      .toBe(DEFAULT_AI_DELAY);
  });

  it('identifica correctamente las modalidades automáticas', () => {
    expect(isAutomaticMode('right-hand')).toBe(true);
    expect(isAutomaticMode('left-hand')).toBe(true);
    expect(isAutomaticMode('manual')).toBe(false);
    expect(isAutomaticMode('voice')).toBe(false);
  });

});

describe('Transiciones de la partida', () => {

  it('permite iniciar una partida', () => {
    expect(running().status).toBe('playing');
  });

  it('permite pausar una partida', () => {
    const state = gameReducer(running(), {
      type: 'pause',
      now: 500,
    });

    expect(state.status).toBe('paused');
  });

  it('permite continuar una partida pausada', () => {
    const paused = gameReducer(running(), {
      type: 'pause',
      now: 500,
    });

    const resumed = gameReducer(paused, {
      type: 'start',
      now: 1000,
    });

    expect(resumed.status).toBe('playing');
  });

  it('no permite iniciar nuevamente una partida activa', () => {
    const state = running();

    expect(gameReducer(state, {
      type: 'start',
      now: 500,
    })).toBe(state);
  });

  it('reinicia los movimientos y la posición', () => {
    const state = move(running(), 'down');

    const reset = gameReducer(state, {
      type: 'reset',
    });

    expect(reset.status).toBe('ready');
    expect(reset.moves).toBe(0);
    expect(reset.position).toEqual({
      row: 1,
      col: 2,
    });
    expect(reset.trail).toHaveLength(1);
  });

  it('conserva la modalidad al reiniciar', () => {
    const state = gameReducer(
      running('left-hand'),
      { type: 'reset' },
    );

    expect(state.mode).toBe('left-hand');
  });

  it('reinicia la partida al cambiar de modalidad', () => {
    const state = move(running(), 'down');

    const changed = gameReducer(state, {
      type: 'select-mode',
      mode: 'voice',
    });

    expect(changed.mode).toBe('voice');
    expect(changed.moves).toBe(0);
    expect(changed.status).toBe('ready');
  });

  it('no reinicia al seleccionar la modalidad actual', () => {
    const state = running();

    expect(gameReducer(state, {
      type: 'select-mode',
      mode: 'manual',
    })).toBe(state);
  });

});

describe('Movimientos y recorrido', () => {

  it('actualiza la posición al realizar un movimiento válido', () => {
    const state = move(running(), 'down');

    expect(state.position).toEqual({
      row: 2,
      col: 2,
    });

    expect(state.moves).toBe(1);
  });

  it('actualiza la orientación del personaje', () => {
    const state = move(
      move(running(), 'down'),
      'right',
    );

    expect(state.facing).toBe('right');
  });

  it('registra las posiciones recorridas', () => {
    const state = move(running(), 'down');

    expect(state.trail).toEqual([
      { row: 1, col: 2 },
      { row: 2, col: 2 },
    ]);
  });

  it('no cuenta movimientos contra paredes', () => {
    const state = running();

    expect(move(state, 'up')).toBe(state);
    expect(state.moves).toBe(0);
  });

  it('no permite movimientos antes de iniciar', () => {
    const state = createGameState();

    expect(move(state, 'down')).toBe(state);
  });

  it('no permite movimientos durante una pausa', () => {
    const state = gameReducer(running(), {
      type: 'pause',
      now: 500,
    });

    expect(move(state, 'down')).toBe(state);
  });

  it('acepta comandos de voz en la modalidad correspondiente', () => {
    const state = move(
      running('voice'),
      'down',
      'voice',
    );

    expect(state.moves).toBe(1);
  });

  it('rechaza comandos de voz en modo manual', () => {
    const state = running();

    expect(move(state, 'down', 'voice')).toBe(state);
  });

  it('rechaza movimientos manuales en modo automático', () => {
    const state = running('right-hand');

    expect(move(state, 'down')).toBe(state);
  });

  it('rechaza movimientos manuales en modo voz', () => {
    const state = running('voice');

    expect(move(state, 'down')).toBe(state);
  });

  it('no modifica el estado anterior', () => {
    const state = running();
    const next = move(state, 'down');

    expect(state.moves).toBe(0);
    expect(state.trail).toHaveLength(1);
    expect(next).not.toBe(state);
  });

});

describe('Cronómetro', () => {

  it('inicia con cero milisegundos', () => {
    expect(getElapsedMs(createGameState())).toBe(0);
  });

  it('actualiza el tiempo transcurrido', () => {
    const state = running();

    const updated = gameReducer(state, {
      type: 'tick',
      now: 1000,
      runId: state.runId,
    });

    expect(getElapsedMs(updated)).toBe(1000);
  });

  it('detiene el tiempo al pausar', () => {
    const state = gameReducer(running(), {
      type: 'pause',
      now: 1500,
    });

    expect(getElapsedMs(state, 5000)).toBe(1500);
  });

  it('no contabiliza el tiempo de pausa', () => {
    const paused = gameReducer(running(), {
      type: 'pause',
      now: 1000,
    });

    const resumed = gameReducer(paused, {
      type: 'start',
      now: 5000,
    });

    const updated = gameReducer(resumed, {
      type: 'tick',
      now: 6000,
      runId: resumed.runId,
    });

    expect(getElapsedMs(updated)).toBe(2000);
  });

  it('reinicia el tiempo correctamente', () => {
    const state = gameReducer(running(), {
      type: 'pause',
      now: 1500,
    });

    const reset = gameReducer(state, {
      type: 'reset',
    });

    expect(getElapsedMs(reset)).toBe(0);
  });

});

describe('Velocidad de las IA', () => {

  it('permite modificar la velocidad', () => {
    const state = gameReducer(createGameState(), {
      type: 'set-speed',
      speedMs: 300,
    });

    expect(state.speedMs).toBe(300);
  });

  it('respeta el intervalo mínimo', () => {
    const state = gameReducer(createGameState(), {
      type: 'set-speed',
      speedMs: 1,
    });

    expect(state.speedMs).toBe(MIN_AI_DELAY);
  });

  it('respeta el intervalo máximo', () => {
    const state = gameReducer(createGameState(), {
      type: 'set-speed',
      speedMs: 5000,
    });

    expect(state.speedMs).toBe(MAX_AI_DELAY);
  });

  it('rechaza valores no numéricos válidos', () => {
    const state = createGameState();

    expect(gameReducer(state, {
      type: 'set-speed',
      speedMs: NaN,
    })).toBe(state);
  });

  it('conserva la velocidad al reiniciar', () => {
    const state = gameReducer(createGameState(), {
      type: 'set-speed',
      speedMs: 200,
    });

    const reset = gameReducer(state, {
      type: 'reset',
    });

    expect(reset.speedMs).toBe(200);
  });

});

describe('Ejecución automática', () => {

  it.each([
    'right-hand',
    'left-hand',
  ] as const)(
    'ejecuta correctamente la modalidad %s',
    mode => {

      const state = aiStep(running(mode));

      expect(state.moves).toBe(1);
      expect(state.position).toEqual({
        row: 2,
        col: 2,
      });
    },
  );

  it('no ejecuta movimientos automáticos en modo manual', () => {
    const state = running('manual');

    expect(aiStep(state)).toBe(state);
  });

  it('no ejecuta movimientos automáticos durante una pausa', () => {
    const state = gameReducer(
      running('right-hand'),
      {
        type: 'pause',
        now: 100,
      },
    );

    expect(aiStep(state)).toBe(state);
  });

  it('detecta una IA sin movimientos disponibles', () => {
    const maze: Maze = [
      [2, 0, 3],
    ];

    const state = aiStep(
      running('right-hand', maze),
    );

    expect(state.status).toBe('stuck');
  });

  it('detiene la IA cuando detecta un ciclo', () => {
    const maze: Maze = [
      [2, 1, 0],
      [0, 0, 3],
    ];

    let state = running('right-hand', maze);

    for (
      let index = 0;
      index < 20 && state.status === 'playing';
      index++
    ) {
      state = aiStep(state);
    }

    expect(state.status).toBe('stuck');
  });

  it.each([
    'right-hand',
    'left-hand',
  ] as const)(
    'completa el laberinto original mediante %s',
    mode => {

      let state = running(mode);

      for (
        let index = 0;
        index < 1444 && state.status === 'playing';
        index++
      ) {
        state = aiStep(state);
      }

      expect(state.status).toBe('won');

      expect(state.position).toEqual({
        row: 17,
        col: 16,
      });

      expect(state.trail.length)
        .toBe(state.moves + 1);
    },
  );

});

describe('Finalización de la partida', () => {

  const maze: Maze = [[2, 3]];

  it('declara la victoria al alcanzar la meta', () => {
    const state = move(
      running('manual', maze),
      'right',
    );

    expect(state.status).toBe('won');
    expect(state.moves).toBe(1);
  });

  it('detiene el cronómetro al ganar', () => {
    const state = move(
      running('manual', maze),
      'right',
    );

    expect(getElapsedMs(state, 5000)).toBe(100);
  });

  it('impide movimientos después de ganar', () => {
    const state = move(
      running('manual', maze),
      'right',
    );

    expect(move(state, 'left')).toBe(state);
  });

  it('no permite continuar una partida finalizada', () => {
    const state = move(
      running('manual', maze),
      'right',
    );

    expect(gameReducer(state, {
      type: 'start',
      now: 1000,
    })).toBe(state);
  });

});

describe('Protección frente a eventos antiguos', () => {

  it('descarta movimientos de una ejecución anterior', () => {
    const previous = running();

    const reset = gameReducer(previous, {
      type: 'reset',
    });

    const current = gameReducer(reset, {
      type: 'start',
      now: 1000,
    });

    const next = gameReducer(current, {
      type: 'move',
      source: 'manual',
      direction: 'down',
      now: 1100,
      runId: previous.runId,
    });

    expect(next).toBe(current);
  });

  it('descarta temporizadores antiguos de la IA', () => {
    const previous = running('right-hand');

    const reset = gameReducer(previous, {
      type: 'reset',
    });

    const current = gameReducer(reset, {
      type: 'start',
      now: 1000,
    });

    expect(gameReducer(current, {
      type: 'ai-step',
      now: 1100,
      runId: previous.runId,
    })).toBe(current);
  });

  it('descarta eventos antiguos del cronómetro', () => {
    const state = running();

    expect(gameReducer(state, {
      type: 'tick',
      now: 5000,
      runId: state.runId - 1,
    })).toBe(state);
  });

});
describe('Luz del farol en el estado', () => {

  it('empieza alumbrando el entorno del inicio', () => {
    const state = createGameState();

    expect(state.explored.size).toBeGreaterThan(0);

    expect(
      state.explored.has(
        `${state.position.row},${state.position.col}`,
      ),
    ).toBe(true);
  });

  it('recuerda lo visto al moverse', () => {
    const before = move(running(), 'down');

    const after = move(before, 'right');

    for (const cellKey of before.explored) {
      expect(after.explored.has(cellKey)).toBe(true);
    }

    expect(after.explored.size)
      .toBeGreaterThan(before.explored.size);
  });

  it('olvida lo explorado al reiniciar', () => {
    const explored = move(move(running(), 'down'), 'right');

    const reset = gameReducer(explored, { type: 'reset' });

    expect(reset.trail).toHaveLength(1);
    expect(reset.explored.size)
      .toBeLessThan(explored.explored.size);
  });

});
