import type { Direction } from './types';

// Comandos permitidos en español e inglés.
const COMMANDS = new Map<string, Direction>([
  ['arriba', 'up'],
  ['up', 'up'],
  ['hacia arriba', 'up'],
  ['move up', 'up'],
  ['go up', 'up'],

  ['derecha', 'right'],
  ['right', 'right'],
  ['hacia la derecha', 'right'],
  ['move right', 'right'],
  ['go right', 'right'],

  ['abajo', 'down'],
  ['down', 'down'],
  ['hacia abajo', 'down'],
  ['move down', 'down'],
  ['go down', 'down'],

  ['izquierda', 'left'],
  ['left', 'left'],
  ['hacia la izquierda', 'left'],
  ['move left', 'left'],
  ['go left', 'left'],
]);

// Normaliza el texto obtenido del micrófono.
export function normalizeSpeech(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?;:¡¿]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Interpreta un comando individual.
export function parseVoiceCommand(
  transcript: string,
): Direction | null {

  const normalized = normalizeSpeech(transcript);

  return COMMANDS.get(normalized) ?? null;
}

// Interpreta comandos individuales o repetidos.
export function parseVoiceCommands(
  transcript: string,
): Direction[] {

  const normalized = normalizeSpeech(transcript);

  if (!normalized) {
    return [];
  }

  const singleCommand = COMMANDS.get(normalized);

  if (singleCommand) {
    return [singleCommand];
  }

  const words = normalized.split(' ');

  // Detecta repeticiones del mismo comando.
  for (const [command, direction] of COMMANDS) {

    const commandWords = command.split(' ');

    if (words.length % commandWords.length !== 0) {
      continue;
    }

    const matches = words.every(
      (word, index) =>
        word === commandWords[index % commandWords.length],
    );

    if (matches) {
      const repetitions =
        words.length / commandWords.length;

      return Array<Direction>(repetitions)
        .fill(direction);
    }
  }

  // Rechaza conversaciones y comandos desconocidos.
  return [];
}