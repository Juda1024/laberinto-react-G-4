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

interface MazeBoardProps {
  maze: Maze;
  position: Position;
  facing: Direction;
  trail: readonly Position[];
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
}: MazeBoardProps) {

  // Facilita la consulta de las posiciones visitadas.
  const visited = useMemo(
    () => new Set(trail.map(positionKey)),
    [trail],
  );

  const columns = Math.max(
    1,
    ...maze.map(row => row.length),
  );

  const boardStyle: CSSProperties = {
    gridTemplateColumns: `repeat(${columns}, 1fr)`,
  };

  return (
    <section
      className="board-section"
      aria-label="Tablero del laberinto"
    >
      <div
        className="maze-board"
        style={boardStyle}
        role="img"
        aria-label={
          `Laberinto. Personaje en fila ${position.row + 1}, ` +
          `columna ${position.col + 1}.`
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

            const classes = ['maze-cell'];

            if (cell === WALL) {
              classes.push('wall');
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

            return (
              <div
                key={key}
                className={classes.join(' ')}
                data-testid={`cell-${key}`}
                aria-hidden="true"
              >
                {isPlayer
                  ? (
                    <span className="player">
                      {PLAYER_SYMBOLS[facing]}
                    </span>
                  )
                  : cell === GOAL
                    ? 'M'
                    : cell === START
                      ? 'I'
                      : null}
              </div>
            );
          }),
        )}
      </div>

      <div className="maze-legend">
        <span>
          <i className="legend-color wall" />
          Pared
        </span>

        <span>
          <i className="legend-color path" />
          Camino
        </span>

        <span>
          <i className="legend-color visited" />
          Recorrido
        </span>

        <span>
          <i className="legend-color start" />
          Inicio
        </span>

        <span>
          <i className="legend-color goal" />
          Meta
        </span>

        <span>
          <i className="legend-color player-color" />
          Personaje
        </span>
      </div>
    </section>
  );
});