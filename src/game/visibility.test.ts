import { describe, expect, it } from 'vitest';

import type { Maze } from './types';

import { positionKey } from './mazeLogic';

import {
  LIGHT_RADIUS,
  lightFrom,
  visibleKeys,
} from './visibility';

// 0 = pared, 1 = camino, 2 = inicio.
// La sala de (1,4)-(2,4) está sellada: la luz no puede entrar.
const MAZE: Maze = [
  [0, 0, 0, 0, 0, 0, 0],
  [0, 2, 1, 0, 1, 0, 0],
  [0, 1, 1, 0, 1, 0, 0],
  [0, 0, 0, 0, 0, 0, 0],
];

const key = (row: number, col: number) => positionKey({ row, col });

const START = { row: 1, col: 1 };

describe('Luz del farol', () => {

  it('alumbra siempre la casilla del personaje', () => {
    const visible = visibleKeys(MAZE, START);

    expect(visible.has(key(START.row, START.col))).toBe(true);
  });

  it('recorre el pasillo que sale del origen', () => {
    const visible = visibleKeys(MAZE, START);

    expect(visible.has(key(2, 2))).toBe(true);
    expect(visible.has(key(1, 2))).toBe(true);
  });

  it('ilumina la cara de las paredes que dan al pasillo', () => {
    const visible = visibleKeys(MAZE, START);

    expect(visible.has(key(1, 3))).toBe(true);
    expect(visible.has(key(0, 1))).toBe(true);
  });

  it('no atraviesa una pared hacia una sala sellada', () => {
    const visible = visibleKeys(MAZE, START);

    expect(visible.has(key(1, 4))).toBe(false);
    expect(visible.has(key(2, 4))).toBe(false);
  });

  it('respeta el radio de alcance', () => {
    const near = visibleKeys(MAZE, START, 1);

    expect(near.has(key(1, 2))).toBe(true);
    expect(near.has(key(2, 2))).toBe(false);
  });

  it('devuelve la distancia de cada casilla alumbrada', () => {
    const light = lightFrom(MAZE, START);

    const origin = light.find(cell => cell.key === key(1, 1));
    const diagonal = light.find(cell => cell.key === key(2, 2));

    expect(origin?.distance).toBe(0);
    expect(diagonal?.distance).toBeCloseTo(Math.SQRT2);
  });

  it('nunca alumbra fuera del tablero', () => {
    const visible = visibleKeys(MAZE, { row: 0, col: 0 });

    expect(visible.size).toBeGreaterThan(0);

    for (const cellKey of visible) {
      const [row, col] = cellKey.split(',').map(Number);

      expect(row).toBeGreaterThanOrEqual(0);
      expect(row).toBeLessThan(MAZE.length);
      expect(col).toBeGreaterThanOrEqual(0);
      expect(col).toBeLessThan(MAZE[0].length);
    }
  });

  it('alcanza más casillas con un radio mayor', () => {
    const near = visibleKeys(MAZE, START, 2);
    const far = visibleKeys(MAZE, START, LIGHT_RADIUS);

    expect(far.size).toBeGreaterThan(near.size);
  });

});
