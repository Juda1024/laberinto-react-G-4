import type { Maze, Position } from './types';

import { WALL } from './mazeMap';

import { positionKey } from './mazeLogic';

// Radio del farol, en casillas.
export const LIGHT_RADIUS = 7;

// Distancia a partir de la cual la luz ya cae.
export const LIGHT_EDGE = LIGHT_RADIUS - 1.5;

export interface LightCell {
  readonly key: string;
  readonly distance: number;
}

const NEIGHBOURS: readonly (readonly [number, number])[] = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

/**
 * Lo que alumbra el farol desde una casilla. La luz recorre el pasillo hasta
 * el radio del farol y se corta en las paredes, que se dibujan iluminadas por
 * la cara que da al jugador.
 */
export function lightFrom(
  maze: Maze,
  origin: Position,
  radius = LIGHT_RADIUS,
): LightCell[] {
  const cells = new Map<string, number>();

  cells.set(positionKey(origin), 0);

  const queue: { row: number; col: number }[] = [
    { row: origin.row, col: origin.col },
  ];

  while (queue.length > 0) {

    const current = queue.shift();

    if (!current) {
      break;
    }

    for (const [rowOffset, colOffset] of NEIGHBOURS) {

      const row = current.row + rowOffset;
      const col = current.col + colOffset;

      if (!isInside(maze, row, col)) {
        continue;
      }

      const distance = Math.hypot(
        row - origin.row,
        col - origin.col,
      );

      if (distance > radius) {
        continue;
      }

      const key = positionKey({ row, col });

      if (cells.has(key)) {
        continue;
      }

      cells.set(key, distance);

      // Las paredes se alumbran pero no dejan pasar la luz.
      if (!isWall(maze, row, col)) {
        queue.push({ row, col });
      }
    }
  }

  return [...cells].map(([key, distance]) => ({
    key,
    distance,
  }));
}

/** Claves de las casillas que el farol alumbra ahora mismo. */
export function visibleKeys(
  maze: Maze,
  origin: Position,
  radius = LIGHT_RADIUS,
): Set<string> {
  return new Set(
    lightFrom(maze, origin, radius).map(cell => cell.key),
  );
}

function isInside(
  maze: Maze,
  row: number,
  col: number,
): boolean {
  return (
    row >= 0 &&
    col >= 0 &&
    row < maze.length &&
    col < (maze[row]?.length ?? 0)
  );
}

function isWall(
  maze: Maze,
  row: number,
  col: number,
): boolean {
  return maze[row]?.[col] === WALL;
}
