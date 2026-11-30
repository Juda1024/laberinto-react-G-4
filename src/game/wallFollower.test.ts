import { describe, expect, it } from 'vitest';

import type {
  Maze,
  Position,
  Direction,
} from './types';

import { MAZE_MAP } from './mazeMap';

import {
  getStartPosition,
  getGoalPosition,
  tryMove,
  isGoal,
} from './mazeLogic';

import {
  getInitialDirection,
  getAIStateKey,
} from './wallFollower';

import { getRightHandMove } from './rightHandAI';
import { getLeftHandMove } from './leftHandAI';

// Mapa abierto para verificar las direcciones relativas.
const OPEN_MAZE: Maze = [
  [1, 1, 1],
  [1, 1, 1],
  [1, 1, 1],
];

const CENTER: Position = {
  row: 1,
  col: 1,
};

// Comprueba las prioridades de la mano derecha.
describe('IA mano derecha', () => {
  it.each([
    ['up', 'right'],
    ['right', 'down'],
    ['down', 'left'],
    ['left', 'up'],
  ] as const)(
    'orientada hacia %s debe avanzar hacia %s',
    (facing, expected) => {
      expect(
        getRightHandMove(OPEN_MAZE, CENTER, facing),
      ).toBe(expected);
    },
  );
});

// Comprueba las prioridades de la mano izquierda.
describe('IA mano izquierda', () => {
  it.each([
    ['up', 'left'],
    ['left', 'down'],
    ['down', 'right'],
    ['right', 'up'],
  ] as const)(
    'orientada hacia %s debe avanzar hacia %s',
    (facing, expected) => {
      expect(
        getLeftHandMove(OPEN_MAZE, CENTER, facing),
      ).toBe(expected);
    },
  );
});

// Configuración de las estrategias que se evaluarán.
const strategies = [
  {
    name: 'Mano derecha',
    select: getRightHandMove,
    primary: 'right',
    secondary: 'left',
    expectedMoves: 190,
  },
  {
    name: 'Mano izquierda',
    select: getLeftHandMove,
    primary: 'left',
    secondary: 'right',
    expectedMoves: 66,
  },
] as const;

// Comprueba el comportamiento común de ambas estrategias.
describe.each(strategies)('$name', strategy => {

  it('avanza cuando su dirección prioritaria está bloqueada', () => {
    const maze: Maze = [
      [0, 1, 0],
      [0, 1, 0],
      [0, 1, 0],
    ];

    expect(
      strategy.select(maze, CENTER, 'up'),
    ).toBe('up');
  });

  it('gira hacia el lado contrario si no puede avanzar', () => {
    const maze: Maze = strategy.secondary === 'left'
      ? [
          [0, 0, 0],
          [1, 1, 0],
          [0, 1, 0],
        ]
      : [
          [0, 0, 0],
          [0, 1, 1],
          [0, 1, 0],
        ];

    expect(
      strategy.select(maze, CENTER, 'up'),
    ).toBe(strategy.secondary);
  });

  it('retrocede cuando llega a un callejón sin salida', () => {
    const maze: Maze = [
      [0, 0, 0],
      [0, 1, 0],
      [0, 1, 0],
    ];

    expect(
      strategy.select(maze, CENTER, 'up'),
    ).toBe('down');
  });

  it('devuelve null cuando no existen caminos disponibles', () => {
    const maze: Maze = [
      [0, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ];

    expect(
      strategy.select(maze, CENTER, 'up'),
    ).toBeNull();
  });

  it('no permite movimientos después de alcanzar la meta', () => {
    const goal = getGoalPosition(MAZE_MAP);

    expect(
      strategy.select(MAZE_MAP, goal, 'down'),
    ).toBeNull();
  });

  it('rechaza una posición fuera del laberinto', () => {
    expect(
      strategy.select(
        MAZE_MAP,
        { row: -1, col: 0 },
        'down',
      ),
    ).toBeNull();
  });

  it('no modifica la matriz original', () => {
    const snapshot = JSON.stringify(MAZE_MAP);

    strategy.select(
      MAZE_MAP,
      getStartPosition(MAZE_MAP),
      'down',
    );

    expect(JSON.stringify(MAZE_MAP)).toBe(snapshot);
  });

  it('resuelve completamente el laberinto original', () => {
    let position = getStartPosition(MAZE_MAP);

    const initialDirection = getInitialDirection(
      MAZE_MAP,
      position,
    );

    if (!initialDirection) {
      throw new Error('No existe una dirección inicial.');
    }

    let facing: Direction = initialDirection;
    let movements = 0;

    const visited = new Set<string>();

    // Límite máximo de estados de posición y orientación.
    const maxSteps = MAZE_MAP.flat().length * 4;

    while (
      !isGoal(MAZE_MAP, position) &&
      movements < maxSteps
    ) {

      const key = getAIStateKey(position, facing);

      // Un estado repetido indica un ciclo.
      if (visited.has(key)) {
        throw new Error(
          `Ciclo detectado en ${key}`,
        );
      }

      visited.add(key);

      const direction = strategy.select(
        MAZE_MAP,
        position,
        facing,
      );

      if (!direction) {
        throw new Error('La IA quedó sin movimientos.');
      }

      const nextPosition = tryMove(
        MAZE_MAP,
        position,
        direction,
      );

      if (!nextPosition) {
        throw new Error('La IA realizó un movimiento inválido.');
      }

      position = nextPosition;
      facing = direction;
      movements++;
    }

    expect(isGoal(MAZE_MAP, position)).toBe(true);

    expect(position).toEqual(
      getGoalPosition(MAZE_MAP),
    );

    expect(movements).toBe(strategy.expectedMoves);

    console.info(
      `${strategy.name}: meta alcanzada en ${movements} movimientos.`,
    );
  });
});

// Comprueba orientación inicial y detección de estados.
describe('Utilidades de seguimiento de paredes', () => {

  it('determina correctamente la orientación inicial', () => {
    expect(
      getInitialDirection(
        MAZE_MAP,
        getStartPosition(MAZE_MAP),
      ),
    ).toBe('down');
  });

  it('devuelve null cuando el inicio está aislado', () => {
    const maze: Maze = [[2]];

    expect(
      getInitialDirection(maze, { row: 0, col: 0 }),
    ).toBeNull();
  });

  it('genera una clave con posición y orientación', () => {
    expect(
      getAIStateKey({ row: 1, col: 2 }, 'down'),
    ).toBe('1,2:down');
  });

  it('distingue orientaciones en una misma casilla', () => {
    const position = { row: 5, col: 6 };

    expect(
      getAIStateKey(position, 'up'),
    ).not.toBe(
      getAIStateKey(position, 'right'),
    );
  });

});