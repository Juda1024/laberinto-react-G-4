import type {
  Maze,
  Position,
  Direction,
} from './types';

import {
  canMove,
  getAvailableDirections,
  positionKey,
} from './mazeLogic';

// Direcciones ordenadas en sentido horario.
const DIRECTIONS: readonly Direction[] = [
  'up',
  'right',
  'down',
  'left',
];

// Estrategias de seguimiento de paredes.
export type WallSide = 'right' | 'left';

// Determina la orientación inicial según los caminos disponibles.
export function getInitialDirection(
  maze: Maze,
  position: Position,
): Direction | null {
  return getAvailableDirections(maze, position)[0] ?? null;
}

// Genera una clave para detectar ciclos de la IA.
export function getAIStateKey(
  position: Position,
  facing: Direction,
): string {
  return `${positionKey(position)}:${facing}`;
}

// Calcula el siguiente movimiento según la pared elegida.
export function getWallFollowerMove(
  maze: Maze,
  position: Position,
  facing: Direction,
  side: WallSide,
): Direction | null {

  const facingIndex = DIRECTIONS.indexOf(facing);

  // Prioridades relativas a la orientación actual.
  const offsets = side === 'right'
    ? [1, 0, -1, 2]
    : [-1, 0, 1, 2];

  // Selecciona la primera dirección transitable.
  for (const offset of offsets) {
    const index = (
      facingIndex + offset + DIRECTIONS.length
    ) % DIRECTIONS.length;

    const direction = DIRECTIONS[index];

    if (canMove(maze, position, direction)) {
      return direction;
    }
  }

  // No existen movimientos disponibles.
  return null;
}