import { describe, expect, it } from 'vitest';

import {
  normalizeSpeech,
  parseVoiceCommand,
  parseVoiceCommands,
} from './voiceCommands';

// Comprueba la normalización del texto reconocido.
describe('Normalización de comandos de voz', () => {

  it('convierte el texto a minúsculas', () => {
    expect(normalizeSpeech('ARRIBA')).toBe('arriba');
  });

  it('elimina espacios innecesarios', () => {
    expect(normalizeSpeech('  hacia   arriba  '))
      .toBe('hacia arriba');
  });

  it('elimina signos de puntuación', () => {
    expect(normalizeSpeech('¡Derecha!'))
      .toBe('derecha');
  });

  it('elimina marcas de acentuación', () => {
    expect(normalizeSpeech('IZQUIÉRDA'))
      .toBe('izquierda');
  });

});

// Comprueba los comandos en español.
describe('Comandos de voz en español', () => {

  it.each([
    ['arriba', 'up'],
    ['derecha', 'right'],
    ['abajo', 'down'],
    ['izquierda', 'left'],
  ] as const)(
    'interpreta %s como %s',
    (command, expected) => {
      expect(parseVoiceCommand(command))
        .toBe(expected);
    },
  );

  it.each([
    ['hacia arriba', 'up'],
    ['hacia la derecha', 'right'],
    ['hacia abajo', 'down'],
    ['hacia la izquierda', 'left'],
  ] as const)(
    'interpreta la expresión %s',
    (command, expected) => {
      expect(parseVoiceCommand(command))
        .toBe(expected);
    },
  );

});

// Comprueba los comandos originales en inglés.
describe('Comandos de voz en inglés', () => {

  it.each([
    ['UP', 'up'],
    ['RIGHT', 'right'],
    ['DOWN', 'down'],
    ['LEFT', 'left'],
  ] as const)(
    'interpreta %s como %s',
    (command, expected) => {
      expect(parseVoiceCommand(command))
        .toBe(expected);
    },
  );

  it.each([
    ['move up', 'up'],
    ['move right', 'right'],
    ['move down', 'down'],
    ['move left', 'left'],
  ] as const)(
    'interpreta la expresión %s',
    (command, expected) => {
      expect(parseVoiceCommand(command))
        .toBe(expected);
    },
  );

});

// Evita movimientos provocados por comandos desconocidos.
describe('Validación de comandos incorrectos', () => {

  it.each([
    '',
    '   ',
    'hola mundo',
    'avanzar',
    'detener',
    'no vayas arriba',
    'arriba derecha',
    'left right',
    '123',
  ])(
    'rechaza el comando "%s"',
    command => {
      expect(parseVoiceCommand(command))
        .toBeNull();
    },
  );

  it('reconoce comandos con espacios y puntuación', () => {
    expect(parseVoiceCommand('  ¡ARRIBA!  '))
      .toBe('up');
  });

});

describe('Comandos de voz consecutivos', () => {

  it('interpreta tres comandos repetidos en español', () => {
    expect(
      parseVoiceCommands('derecha derecha derecha'),
    ).toEqual(['right', 'right', 'right']);
  });

  it('interpreta comandos repetidos en inglés', () => {
    expect(
      parseVoiceCommands('right right right'),
    ).toEqual(['right', 'right', 'right']);
  });

  it('interpreta repeticiones de expresiones completas', () => {
    expect(
      parseVoiceCommands('move down move down'),
    ).toEqual(['down', 'down']);
  });

  it('interpreta comandos separados por puntuación', () => {
    expect(
      parseVoiceCommands('¡Arriba! Arriba. Arriba.'),
    ).toEqual(['up', 'up', 'up']);
  });

  it('acepta expresiones adicionales en inglés', () => {
    expect(
      parseVoiceCommands('go right'),
    ).toEqual(['right']);
  });

  it('rechaza conversaciones comunes', () => {
    expect(
      parseVoiceCommands('no vayas arriba'),
    ).toEqual([]);
  });

  it('rechaza combinaciones ambiguas', () => {
    expect(
      parseVoiceCommands('arriba derecha'),
    ).toEqual([]);
  });

  it('rechaza textos vacíos', () => {
    expect(
      parseVoiceCommands(''),
    ).toEqual([]);
  });

});