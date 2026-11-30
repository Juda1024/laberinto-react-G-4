// Valores permitidos dentro de la matriz.
export type MazeCell = 0 | 1 | 2 | 3;

// Matriz de solo lectura para proteger el laberinto.
export type Maze = readonly (readonly MazeCell[])[];

// Coordenadas del personaje.
export interface Position {
  readonly row: number;
  readonly col: number;
}

// Direcciones de movimiento.
export type Direction = 'up' | 'right' | 'down' | 'left';

// Modalidades del videojuego.
export type GameMode =
  | 'manual'
  | 'voice'
  | 'right-hand'
  | 'left-hand';

// Estados posibles de una partida.
export type GameStatus =
  | 'ready'
  | 'playing'
  | 'paused'
  | 'won'
  | 'stuck';

// Idiomas disponibles para el reconocimiento de voz.
export type SpeechLanguage = 'es-EC' | 'en-US';