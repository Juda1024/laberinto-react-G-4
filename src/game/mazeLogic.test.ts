import { describe, expect, it } from 'vitest';

import type { Maze, Direction, Position } from './types';

import {
  MAZE_MAP,
  MAZE_ROWS,
  MAZE_COLS,
  WALL,
  PATH,
  START,
  GOAL,
} from './mazeMap';

import {
  samePosition,
  isInsideMaze,
  getCell,
  isWalkable,
  findCell,
  getStartPosition,
  getGoalPosition,
  getNextPosition,
  isGoal,
  canMove,
  tryMove,
  getAvailableDirections,
  positionKey,
} from './mazeLogic';

// Verifica la integridad de la matriz original.
describe('Matriz del laberinto', () => {
  it('contiene exactamente 19 filas', () => {
    expect(MAZE_ROWS).toBe(19);
  });

  it('contiene exactamente 19 columnas por fila', () => {
    expect(MAZE_COLS).toBe(19);

    expect(
      MAZE_MAP.every(row => row.length === 19),
    ).toBe(true);
  });

  it('contiene 361 casillas', () => {
    expect(MAZE_MAP.flat()).toHaveLength(361);
  });

  it('conserva los valores de la matriz original', () => {
    const cells = MAZE_MAP.flat();

    expect(cells.filter(cell => cell === WALL)).toHaveLength(232);
    expect(cells.filter(cell => cell === PATH)).toHaveLength(127);
    expect(cells.filter(cell => cell === START)).toHaveLength(1);
    expect(cells.filter(cell => cell === GOAL)).toHaveLength(1);
  });

  it('localiza correctamente la posición inicial', () => {
    expect(getStartPosition(MAZE_MAP)).toEqual({
      row: 1,
      col: 2,
    });
  });

  it('localiza correctamente la meta', () => {
    expect(getGoalPosition(MAZE_MAP)).toEqual({
      row: 17,
      col: 16,
    });
  });

  it('devuelve null cuando no encuentra una casilla', () => {
    const maze: Maze = [[0, 1]];

    expect(findCell(maze, START)).toBeNull();
  });

  it('detecta una matriz sin posición inicial', () => {
    const maze: Maze = [[0, 1, 3]];

    expect(() => getStartPosition(maze)).toThrow();
  });

  it('detecta una matriz sin meta', () => {
    const maze: Maze = [[0, 2, 1]];

    expect(() => getGoalPosition(maze)).toThrow();
  });
});

// Comprueba coordenadas, límites y paredes.
describe('Validación de posiciones', () => {
  it('acepta posiciones dentro de la matriz', () => {
    expect(
      isInsideMaze(MAZE_MAP, { row: 1, col: 2 }),
    ).toBe(true);
  });

  it.each([
    { row: -1, col: 2 },
    { row: 2, col: -1 },
    { row: 19, col: 2 },
    { row: 2, col: 19 },
    { row: 1.5, col: 2 },
    { row: 1, col: 2.5 },
    { row: NaN, col: 2 },
    { row: 1, col: Infinity },
  ])('rechaza la posición inválida %j', position => {
    expect(
      isInsideMaze(MAZE_MAP, position),
    ).toBe(false);
  });

  it('obtiene el valor correcto de una casilla', () => {
    expect(
      getCell(MAZE_MAP, { row: 1, col: 2 }),
    ).toBe(START);
  });

  it('devuelve undefined fuera del laberinto', () => {
    expect(
      getCell(MAZE_MAP, { row: -1, col: 0 }),
    ).toBeUndefined();
  });

  it('impide atravesar una pared', () => {
    expect(
      isWalkable(MAZE_MAP, { row: 0, col: 0 }),
    ).toBe(false);
  });

  it('permite acceder a un camino', () => {
    expect(
      isWalkable(MAZE_MAP, { row: 2, col: 2 }),
    ).toBe(true);
  });

  it('considera transitable la posición inicial', () => {
    expect(
      isWalkable(MAZE_MAP, getStartPosition(MAZE_MAP)),
    ).toBe(true);
  });

  it('considera transitable la meta', () => {
    expect(
      isWalkable(MAZE_MAP, getGoalPosition(MAZE_MAP)),
    ).toBe(true);
  });

  it('compara posiciones correctamente', () => {
    expect(
      samePosition(
        { row: 1, col: 2 },
        { row: 1, col: 2 },
      ),
    ).toBe(true);

    expect(
      samePosition(
        { row: 1, col: 2 },
        { row: 2, col: 1 },
      ),
    ).toBe(false);
  });

  it('genera una clave para las coordenadas', () => {
    expect(
      positionKey({ row: 1, col: 2 }),
    ).toBe('1,2');
  });
});

// Comprueba las reglas de desplazamiento.
describe('Movimiento del personaje', () => {
  const start = getStartPosition(MAZE_MAP);

  it.each([
    ['up', { row: 4, col: 5 }],
    ['right', { row: 5, col: 6 }],
    ['down', { row: 6, col: 5 }],
    ['left', { row: 5, col: 4 }],
  ] as const)(
    'calcula correctamente la dirección %s',
    (direction, expected) => {
      expect(
        getNextPosition({ row: 5, col: 5 }, direction),
      ).toEqual(expected);
    },
  );

  it('permite el movimiento inicial hacia abajo', () => {
    expect(
      canMove(MAZE_MAP, start, 'down'),
    ).toBe(true);
  });

  it.each([
    'up',
    'left',
    'right',
  ] as const)(
    'bloquea el movimiento inicial hacia %s',
    direction => {
      expect(
        tryMove(MAZE_MAP, start, direction),
      ).toBeNull();
    },
  );

  it('registra un movimiento válido', () => {
    expect(
      tryMove(MAZE_MAP, start, 'down'),
    ).toEqual({ row: 2, col: 2 });
  });

  it('no modifica la posición anterior', () => {
    const position: Position = { row: 1, col: 2 };

    const next = tryMove(MAZE_MAP, position, 'down');

    expect(position).toEqual({ row: 1, col: 2 });
    expect(next).not.toBe(position);
  });

  it('no modifica la matriz original', () => {
    const snapshot = JSON.stringify(MAZE_MAP);

    tryMove(MAZE_MAP, start, 'down');

    expect(JSON.stringify(MAZE_MAP)).toBe(snapshot);
  });

  it('rechaza movimientos desde una posición inválida', () => {
    expect(
      tryMove(
        MAZE_MAP,
        { row: -1, col: 2 },
        'down',
      ),
    ).toBeNull();
  });

  it('rechaza movimientos desde una pared', () => {
    expect(
      tryMove(
        MAZE_MAP,
        { row: 1, col: 1 },
        'right',
      ),
    ).toBeNull();
  });

  it('impide salir de los límites de un mapa abierto', () => {
    const maze: Maze = [
      [2, 1],
      [1, 3],
    ];

    expect(
      tryMove(maze, { row: 0, col: 0 }, 'up'),
    ).toBeNull();

    expect(
      tryMove(maze, { row: 0, col: 0 }, 'left'),
    ).toBeNull();
  });

  it('detecta las direcciones disponibles al comenzar', () => {
    expect(
      getAvailableDirections(MAZE_MAP, start),
    ).toEqual(['down']);
  });
});

// Comprueba la finalización del videojuego.
describe('Meta del laberinto', () => {
  const goal = getGoalPosition(MAZE_MAP);

  it('identifica correctamente la meta', () => {
    expect(isGoal(MAZE_MAP, goal)).toBe(true);
  });

  it('no confunde el inicio con la meta', () => {
    expect(
      isGoal(MAZE_MAP, getStartPosition(MAZE_MAP)),
    ).toBe(false);
  });

  it('permite realizar el movimiento final', () => {
    const next = tryMove(
      MAZE_MAP,
      { row: 16, col: 16 },
      'down',
    );

    expect(next).toEqual(goal);
  });

  it('impide seguir moviéndose después de alcanzar la meta', () => {
    const directions: Direction[] = [
      'up',
      'right',
      'down',
      'left',
    ];

    for (const direction of directions) {
      expect(
        tryMove(MAZE_MAP, goal, direction),
      ).toBeNull();
    }
  });
});

// Verifica que existe una solución para el mapa original.
describe('Conectividad del laberinto', () => {
  it('alcanza la meta con una ruta mínima de 54 movimientos', () => {
    const start = getStartPosition(MAZE_MAP);

    const queue: {
      position: Position;
      distance: number;
    }[] = [
      { position: start, distance: 0 },
    ];

    const visited = new Set<string>([
      positionKey(start),
    ]);

    let shortestDistance: number | null = null;

    // BFS utilizado únicamente para verificar la conectividad.
    for (let index = 0; index < queue.length; index++) {
      const current = queue[index];

      if (isGoal(MAZE_MAP, current.position)) {
        shortestDistance = current.distance;
        break;
      }

      const directions = getAvailableDirections(
        MAZE_MAP,
        current.position,
      );

      for (const direction of directions) {
        const next = tryMove(
          MAZE_MAP,
          current.position,
          direction,
        );

        if (!next) continue;

        const key = positionKey(next);

        if (visited.has(key)) continue;

        visited.add(key);

        queue.push({
          position: next,
          distance: current.distance + 1,
        });
      }
    }

    expect(shortestDistance).toBe(54);
  });
});