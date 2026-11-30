import type {
  Maze,
  Position,
  Direction,
} from './types';

import { getWallFollowerMove } from './wallFollower';

// Selecciona un movimiento siguiendo la pared izquierda.
export function getLeftHandMove(
  maze: Maze,
  position: Position,
  facing: Direction,
): Direction | null {
  return getWallFollowerMove(
    maze,
    position,
    facing,
    'left',
  );
}