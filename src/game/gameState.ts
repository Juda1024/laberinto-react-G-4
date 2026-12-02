import type {
  Maze,
  Position,
  Direction,
  GameMode,
  GameStatus,
} from './types';

import { MAZE_MAP } from './mazeMap';

import {
  getStartPosition,
  tryMove,
  isGoal,
} from './mazeLogic';

import {
  getInitialDirection,
  getAIStateKey,
} from './wallFollower';

import { getRightHandMove } from './rightHandAI';
import { getLeftHandMove } from './leftHandAI';

import { visibleKeys } from './visibility';

// Velocidades permitidas para las IA.
export const MIN_AI_DELAY = 50;
export const MAX_AI_DELAY = 1000;
export const DEFAULT_AI_DELAY = 150;

// Estado completo de una partida.
export interface GameState {
  readonly maze: Maze;
  readonly mode: GameMode;
  readonly status: GameStatus;
  readonly position: Position;
  readonly facing: Direction;

  readonly moves: number;
  readonly trail: readonly Position[];

  /** Casillas que el farol ya alumbró en algún momento. */
  readonly explored: ReadonlySet<string>;

  readonly speedMs: number;

  readonly elapsedMs: number;
  readonly startedAt: number | null;
  readonly clockMs: number;

  readonly visitedAIStates: readonly string[];
  readonly runId: number;
}

// Acciones permitidas sobre el estado.
export type GameAction =
  | { type: 'select-mode'; mode: GameMode }
  | { type: 'start'; now: number }
  | { type: 'pause'; now: number }
  | { type: 'reset' }
  | { type: 'set-speed'; speedMs: number }
  | {
      type: 'move';
      direction: Direction;
      source: 'manual' | 'voice';
      now: number;
      runId: number;
    }
  | {
      type: 'ai-step';
      now: number;
      runId: number;
    }
  | {
      type: 'tick';
      now: number;
      runId: number;
    };

// Determina si la modalidad utiliza inteligencia artificial.
export function isAutomaticMode(
  mode: GameMode,
): mode is 'right-hand' | 'left-hand' {
  return mode === 'right-hand' || mode === 'left-hand';
}

// Crea una partida en su estado inicial.
export function createGameState(
  mode: GameMode = 'manual',
  maze: Maze = MAZE_MAP,
  speedMs = DEFAULT_AI_DELAY,
  runId = 0,
): GameState {

  const position = getStartPosition(maze);

  return {
    maze,
    mode,
    status: 'ready',

    position,
    facing: getInitialDirection(maze, position) ?? 'down',

    moves: 0,
    trail: [position],

    explored: visibleKeys(maze, position),

    speedMs,

    elapsedMs: 0,
    startedAt: null,
    clockMs: 0,

    visitedAIStates: [],
    runId,
  };
}

// Calcula el tiempo acumulado sin incluir las pausas.
export function getElapsedMs(
  state: GameState,
  now = state.clockMs,
): number {

  if (state.startedAt === null) {
    return state.elapsedMs;
  }

  const currentTime = Math.max(now, state.clockMs);

  return state.elapsedMs +
    Math.max(0, currentTime - state.startedAt);
}

// Detiene el cronómetro y cancela la ejecución actual.
function stopRunning(
  state: GameState,
  status: 'paused' | 'won' | 'stuck',
  now: number,
): GameState {

  return {
    ...state,
    status,

    elapsedMs: getElapsedMs(state, now),
    startedAt: null,
    clockMs: Math.max(state.clockMs, now),

    runId: state.runId + 1,
  };
}

// Ejecuta un movimiento utilizando el motor del laberinto.
function applyMove(
  state: GameState,
  direction: Direction,
  now: number,
): GameState {

  const nextPosition = tryMove(
    state.maze,
    state.position,
    direction,
  );

  // Los movimientos inválidos no afectan al estado.
  if (!nextPosition) {
    return state;
  }

  const nextState: GameState = {
    ...state,

    position: nextPosition,
    facing: direction,

    moves: state.moves + 1,
    trail: [...state.trail, nextPosition],

    explored: new Set([
      ...state.explored,
      ...visibleKeys(state.maze, nextPosition),
    ]),

    clockMs: Math.max(state.clockMs, now),
  };

  // Finaliza inmediatamente al alcanzar la meta.
  if (isGoal(state.maze, nextPosition)) {
    return stopRunning(nextState, 'won', now);
  }

  return nextState;
}

// Ejecuta una decisión de la inteligencia artificial.
function executeAIStep(
  state: GameState,
  now: number,
): GameState {

  if (
    state.status !== 'playing' ||
    !isAutomaticMode(state.mode)
  ) {
    return state;
  }

  const key = getAIStateKey(
    state.position,
    state.facing,
  );

  // Repetir posición y orientación indica un ciclo.
  if (state.visitedAIStates.includes(key)) {
    return stopRunning(state, 'stuck', now);
  }

  const strategy = state.mode === 'right-hand'
    ? getRightHandMove
    : getLeftHandMove;

  const direction = strategy(
    state.maze,
    state.position,
    state.facing,
  );

  if (!direction) {
    return stopRunning(state, 'stuck', now);
  }

  const nextState = applyMove(
    state,
    direction,
    now,
  );

  if (nextState === state) {
    return stopRunning(state, 'stuck', now);
  }

  return {
    ...nextState,

    visitedAIStates: [
      ...state.visitedAIStates,
      key,
    ],
  };
}

// Procesa todas las transiciones del videojuego.
export function gameReducer(
  state: GameState,
  action: GameAction,
): GameState {

  switch (action.type) {

    case 'select-mode':

      if (state.mode === action.mode) {
        return state;
      }

      return createGameState(
        action.mode,
        state.maze,
        state.speedMs,
        state.runId + 1,
      );

    case 'start':

      if (
        state.status !== 'ready' &&
        state.status !== 'paused'
      ) {
        return state;
      }

      return {
        ...state,
        status: 'playing',

        startedAt: action.now,
        clockMs: action.now,

        runId: state.runId + 1,
      };

    case 'pause':

      if (state.status !== 'playing') {
        return state;
      }

      return stopRunning(
        state,
        'paused',
        action.now,
      );

    case 'reset':

      return createGameState(
        state.mode,
        state.maze,
        state.speedMs,
        state.runId + 1,
      );

    case 'set-speed':

      if (!Number.isFinite(action.speedMs)) {
        return state;
      }

      return {
        ...state,

        speedMs: Math.min(
          MAX_AI_DELAY,
          Math.max(
            MIN_AI_DELAY,
            Math.round(action.speedMs),
          ),
        ),
      };

    case 'move':

      if (
        action.runId !== state.runId ||
        state.status !== 'playing' ||
        state.mode !== action.source
      ) {
        return state;
      }

      return applyMove(
        state,
        action.direction,
        action.now,
      );

    case 'ai-step':

      if (action.runId !== state.runId) {
        return state;
      }

      return executeAIStep(
        state,
        action.now,
      );

    case 'tick':

      if (
        action.runId !== state.runId ||
        state.status !== 'playing'
      ) {
        return state;
      }

      return {
        ...state,
        clockMs: Math.max(
          state.clockMs,
          action.now,
        ),
      };

    default:
      return state;
  }
}