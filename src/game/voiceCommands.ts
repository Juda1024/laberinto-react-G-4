import type { Direction } from './types';

// Comandos permitidos en español e inglés.
const COMMANDS = new Map<string, Direction>([
  ['arriba', 'up'],
  ['up', 'up'],
  ['hacia arriba', 'up'],
  ['move up', 'up'],

  ['derecha', 'right'],
  ['right', 'right'],
  ['hacia la derecha', 'right'],
  ['move right', 'right'],

  ['abajo', 'down'],
  ['down', 'down'],
  ['hacia abajo', 'down'],
  ['move down', 'down'],

  ['izquierda', 'left'],
  ['left', 'left'],
  ['hacia la izquierda', 'left'],
  ['move left', 'left'],
]);

// Normaliza el texto obtenido del reconocimiento de voz.
export function normalizeSpeech(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[.,!?;:¡¿]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Convierte un comando reconocido en una dirección válida.
export function parseVoiceCommand(
  transcript: string,
): Direction | null {
  const normalized = normalizeSpeech(transcript);

  return COMMANDS.get(normalized) ?? null;
}