import type {
  Maze,
  MazeCell,
  Position,
  Direction,
} from './types';

import { WALL, START, GOAL } from './mazeMap';

// Desplazamiento correspondiente a cada dirección.
const DIRECTION_OFFSETS: Record<Direction, Position> = {
  up: { row: -1, col: 0 },
  right: { row: 0, col: 1 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
};

// Comprueba si dos posiciones son iguales.
export function samePosition(
  first: Position,
  second: Position,
): boolean {
  return first.row === second.row &&
    first.col === second.col;
}

// Comprueba que las coordenadas estén dentro del laberinto.
export function isInsideMaze(
  maze: Maze,
  position: Position,
): boolean {
  const { row, col } = position;

  if (!Number.isInteger(row) || !Number.isInteger(col)) {
    return false;
  }

  return (
    row >= 0 &&
    row < maze.length &&
    col >= 0 &&
    col < maze[row].length
  );
}

// Obtiene el valor de una casilla válida.
export function getCell(
  maze: Maze,
  position: Position,
): MazeCell | undefined {
  if (!isInsideMaze(maze, position)) {
    return undefined;
  }

  return maze[position.row][position.col];
}

// Determina si una casilla permite el movimiento.
export function isWalkable(
  maze: Maze,
  position: Position,
): boolean {
  const cell = getCell(maze, position);

  return cell !== undefined && cell !== WALL;
}

// Busca una casilla específica dentro de la matriz.
export function findCell(
  maze: Maze,
  value: MazeCell,
): Position | null {
  for (let row = 0; row < maze.length; row++) {
    for (let col = 0; col < maze[row].length; col++) {
      if (maze[row][col] === value) {
        return { row, col };
      }
    }
  }

  return null;
}

// Localiza la posición inicial del personaje.
export function getStartPosition(maze: Maze): Position {
  const start = findCell(maze, START);

  if (!start) {
    throw new Error('El laberinto no contiene una posición inicial.');
  }

  return start;
}

// Localiza la meta del laberinto.
export function getGoalPosition(maze: Maze): Position {
  const goal = findCell(maze, GOAL);

  if (!goal) {
    throw new Error('El laberinto no contiene una meta.');
  }

  return goal;
}

// Calcula la siguiente posición según la dirección.
export function getNextPosition(
  position: Position,
  direction: Direction,
): Position {
  const offset = DIRECTION_OFFSETS[direction];

  return {
    row: position.row + offset.row,
    col: position.col + offset.col,
  };
}

// Comprueba si el personaje ha alcanzado la meta.
export function isGoal(
  maze: Maze,
  position: Position,
): boolean {
  return getCell(maze, position) === GOAL;
}

// Comprueba si es posible realizar un movimiento.
export function canMove(
  maze: Maze,
  position: Position,
  direction: Direction,
): boolean {
  if (!isWalkable(maze, position) || isGoal(maze, position)) {
    return false;
  }

  const nextPosition = getNextPosition(position, direction);

  return isWalkable(maze, nextPosition);
}

// Devuelve la nueva posición si el movimiento es válido.
export function tryMove(
  maze: Maze,
  position: Position,
  direction: Direction,
): Position | null {
  if (!canMove(maze, position, direction)) {
    return null;
  }

  return getNextPosition(position, direction);
}

// Obtiene las direcciones disponibles desde una posición.
export function getAvailableDirections(
  maze: Maze,
  position: Position,
): Direction[] {
  const directions: Direction[] = [
    'up',
    'right',
    'down',
    'left',
  ];

  return directions.filter(direction =>
    canMove(maze, position, direction),
  );
}

// Genera un identificador único para cada coordenada.
export function positionKey(position: Position): string {
  return `${position.row},${position.col}`;
}