import { memo, useMemo } from 'react';

import type { CSSProperties } from 'react';

import type {
  Maze,
  Position,
  Direction,
} from '../game/types';

import {
  WALL,
  START,
  GOAL,
} from '../game/mazeMap';

import {
  samePosition,
  positionKey,
} from '../game/mazeLogic';

import {
  LIGHT_EDGE,
  lightFrom,
} from '../game/visibility';

interface MazeBoardProps {
  maze: Maze;
  position: Position;
  facing: Direction;
  trail: readonly Position[];
  explored: ReadonlySet<string>;
}

// Representación de la orientación del personaje.
const PLAYER_SYMBOLS: Record<Direction, string> = {
  up: '▲',
  right: '▶',
  down: '▼',
  left: '◀',
};

// Memoriza el tablero para evitar renderizados por el cronómetro.
export const MazeBoard = memo(function MazeBoard({
  maze,
  position,
  facing,
  trail,
  explored,
}: MazeBoardProps) {

  // Facilita la consulta de las posiciones visitadas.
  const visited = useMemo(
    () => new Set(trail.map(positionKey)),
    [trail],
  );

  // Luz del farol: lo que alumbra ahora y la orilla del círculo.
  const { lit, edge } = useMemo(() => {

    const lit = new Set<string>();
    const edge = new Set<string>();

    for (const cell of lightFrom(maze, position)) {
      lit.add(cell.key);

      if (cell.distance > LIGHT_EDGE) {
        edge.add(cell.key);
      }
    }

    return { lit, edge };
  }, [maze, position]);

  const columns = Math.max(
    1,
    ...maze.map(row => row.length),
  );

  const boardStyle: CSSProperties = {
    gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
    gridTemplateRows: `repeat(${maze.length}, minmax(0, 1fr))`,
  };

  return (
    <div
      className="board-grid"
      style={boardStyle}
      role="img"
      aria-label={
        `Laberinto. Personaje en fila ${position.row + 1}, ` +
        `columna ${position.col + 1}, orientado hacia ${facing}.`
      }
    >
      {maze.map((row, rowIndex) =>
        row.map((cell, colIndex) => {

          const current = {
            row: rowIndex,
            col: colIndex,
          };

          const key = positionKey(current);

          const isPlayer = samePosition(
            position,
            current,
          );

          const classes = ['cell'];

          const isLit = lit.has(key);

          const isKnown = isLit || explored.has(key);

          if (!isKnown) {
            // Fuera de la luz y nunca visto: no se revela nada.
            classes.push('unknown');
          } else {
            classes.push(
              isLit
                ? (edge.has(key) ? 'lit-edge' : 'lit')
                : 'dim',
            );

            if (cell === WALL) {
              classes.push('wall');

              const variant = (rowIndex * 7 + colIndex) % 11;

              if (variant === 0) {
                classes.push('wall-flower');
              } else if (variant === 4) {
                classes.push('wall-plain');
              }
            } else {
              classes.push('path');
            }

            if (
              cell !== WALL &&
              visited.has(key)
            ) {
              classes.push('visited');
            }

            if (cell === START) {
              classes.push('start');
            }

            if (cell === GOAL) {
              classes.push('goal');
            }

            if (isPlayer) {
              classes.push('player-cell');
            }
          }

          return (
            <div
              key={key}
              className={classes.join(' ')}
              data-testid={`cell-${key}`}
              aria-hidden="true"
            >
              {isPlayer && (
                <span className={`player player--${facing}`}>
                  <i
                    className="player-facing"
                    aria-hidden="true"
                  >
                    {PLAYER_SYMBOLS[facing]}
                  </i>
                </span>
              )}
            </div>
          );
        }),
      )}
    </div>
  );
});
