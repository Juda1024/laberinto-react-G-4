import {
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  createSpeechController,
  getSpeechErrorMessage,
} from './speechRecognition';

import type {
  SpeechRecognitionPort,
  SpeechResult,
  SpeechOptions,
} from './speechRecognition';

// Simula la API de reconocimiento del navegador.
class FakeRecognition implements SpeechRecognitionPort {

  static instances: FakeRecognition[] = [];

  lang = '';
  continuous = false;
  interimResults = true;
  maxAlternatives = 0;

  onstart: SpeechRecognitionPort['onstart'] = null;
  onend: SpeechRecognitionPort['onend'] = null;
  onresult: SpeechRecognitionPort['onresult'] = null;
  onerror: SpeechRecognitionPort['onerror'] = null;

  start = vi.fn();
  abort = vi.fn();

  constructor() {
    FakeRecognition.instances.push(this);
  }
}

// Simula un resultado recibido desde el micrófono.
function createResult(
  transcript: string,
  isFinal = true,
): SpeechResult {
  return Object.assign(
    [{ transcript }],
    { isFinal },
  );
}

// Obtiene la última sesión creada.
function getRecognition(): FakeRecognition {
  const recognition = FakeRecognition.instances.at(-1);

  if (!recognition) {
    throw new Error('No existe una sesión de reconocimiento.');
  }

  return recognition;
}

// Genera los eventos simulados para cada prueba.
function createOptions() {
  return {
    language: 'es-EC',
    onCommand: vi.fn(),
    onTranscript: vi.fn(),
    onStatus: vi.fn(),
    onError: vi.fn(),
  } satisfies SpeechOptions;
}

beforeEach(() => {
  vi.useFakeTimers();

  FakeRecognition.instances = [];
});

afterEach(() => {
  vi.clearAllTimers();
  vi.useRealTimers();
});

// Comprueba la creación y configuración del servicio.
describe('Configuración de Speech Recognition', () => {

  it('devuelve null si el navegador no es compatible', () => {
    const controller = createSpeechController(
      createOptions(),
      null,
    );

    expect(controller).toBeNull();
  });

  it('crea el controlador sin activar el micrófono', () => {
    const controller = createSpeechController(
      createOptions(),
      FakeRecognition,
    );

    expect(controller).not.toBeNull();
    expect(FakeRecognition.instances).toHaveLength(0);
  });

  it('configura correctamente el idioma español', () => {
    const controller = createSpeechController(
      createOptions(),
      FakeRecognition,
    )!;

    controller.start();

    expect(getRecognition().lang).toBe('es-EC');
  });

  it('permite configurar el idioma inglés', () => {
    const controller = createSpeechController(
      {
        ...createOptions(),
        language: 'en-US',
      },
      FakeRecognition,
    )!;

    controller.start();

    expect(getRecognition().lang).toBe('en-US');
  });

  it('activa resultados continuos y definitivos', () => {
    const controller = createSpeechController(
      createOptions(),
      FakeRecognition,
    )!;

    controller.start();

    const recognition = getRecognition();

    expect(recognition.continuous).toBe(false);
    expect(recognition.interimResults).toBe(false);
    expect(recognition.maxAlternatives).toBe(1);
  });

});

// Comprueba el ciclo de vida del reconocimiento.
describe('Control del micrófono', () => {

  it('inicia una sesión de reconocimiento', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    expect(controller.start()).toBe(true);

    expect(getRecognition().start)
      .toHaveBeenCalledOnce();

    expect(options.onStatus)
      .toHaveBeenCalledWith('starting');
  });

  it('actualiza el estado cuando comienza a escuchar', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onstart?.();

    expect(options.onStatus)
      .toHaveBeenLastCalledWith('listening');
  });

  it('impide iniciar dos sesiones simultáneamente', () => {
    const controller = createSpeechController(
      createOptions(),
      FakeRecognition,
    )!;

    expect(controller.start()).toBe(true);
    expect(controller.start()).toBe(false);

    expect(FakeRecognition.instances).toHaveLength(1);
  });

  it('cancela correctamente el reconocimiento', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    const recognition = getRecognition();

    controller.stop();

    expect(recognition.abort).toHaveBeenCalledOnce();

    expect(options.onStatus)
      .toHaveBeenLastCalledWith('idle');
  });

  it('permite iniciar nuevamente después de detenerse', () => {
    const controller = createSpeechController(
      createOptions(),
      FakeRecognition,
    )!;

    controller.start();
    controller.stop();

    expect(controller.start()).toBe(true);
    expect(FakeRecognition.instances).toHaveLength(2);
  });

  it('renueva automáticamente una sesión finalizada', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    const previous = getRecognition();

    previous.onend?.();

    expect(options.onStatus)
      .toHaveBeenLastCalledWith('starting');

    vi.advanceTimersByTime(250);

    expect(FakeRecognition.instances)
      .toHaveLength(2);

    expect(getRecognition()).not.toBe(previous);

    expect(getRecognition().start)
      .toHaveBeenCalledOnce();

    controller.stop();
  });

  it('no permite iniciar un controlador liberado', () => {
    const controller = createSpeechController(
      createOptions(),
      FakeRecognition,
    )!;

    controller.start();

    const recognition = getRecognition();

    controller.dispose();

    expect(recognition.abort).toHaveBeenCalledOnce();
    expect(controller.start()).toBe(false);
  });

});

// Comprueba el procesamiento de comandos reconocidos.
describe('Procesamiento de comandos del micrófono', () => {

  it('procesa un comando válido en español', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onresult?.({
      resultIndex: 0,
      results: [createResult('arriba')],
    });

    expect(options.onTranscript)
      .toHaveBeenCalledWith('arriba');

    expect(options.onCommand)
      .toHaveBeenCalledWith('up');
  });

  it('procesa un comando válido en inglés', () => {
    const options = createOptions();

    const controller = createSpeechController(
      {
        ...options,
        language: 'en-US',
      },
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onresult?.({
      resultIndex: 0,
      results: [createResult('right')],
    });

    expect(options.onCommand)
      .toHaveBeenCalledWith('right');
  });

  it('ignora comandos desconocidos', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onresult?.({
      resultIndex: 0,
      results: [createResult('hola mundo')],
    });

    expect(options.onCommand).not.toHaveBeenCalled();
  });

  it('ignora resultados provisionales', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onresult?.({
      resultIndex: 0,
      results: [createResult('arriba', false)],
    });

    expect(options.onCommand).not.toHaveBeenCalled();
  });

  it('evita procesar dos veces el mismo resultado', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    const recognition = getRecognition();

    const event = {
      resultIndex: 0,
      results: [createResult('abajo')],
    };

    recognition.onresult?.(event);
    recognition.onresult?.(event);

    expect(options.onCommand).toHaveBeenCalledOnce();
  });

  it('procesa nuevos resultados consecutivos', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    const recognition = getRecognition();

    const results = [
      createResult('abajo'),
      createResult('derecha'),
    ];

    recognition.onresult?.({
      resultIndex: 0,
      results: results.slice(0, 1),
    });

    recognition.onresult?.({
      resultIndex: 1,
      results,
    });

    expect(options.onCommand)
      .toHaveBeenNthCalledWith(1, 'down');

    expect(options.onCommand)
      .toHaveBeenNthCalledWith(2, 'right');

    expect(options.onCommand).toHaveBeenCalledTimes(2);
  });

  it('ignora resultados después de cancelar el micrófono', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    const recognition = getRecognition();

    controller.stop();

    recognition.onresult?.({
      resultIndex: 0,
      results: [createResult('izquierda')],
    });

    expect(options.onCommand).not.toHaveBeenCalled();
  });

  it('ignora resultados de una sesión anterior', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    const previous = getRecognition();

    controller.stop();
    controller.start();

    previous.onresult?.({
      resultIndex: 0,
      results: [createResult('abajo')],
    });

    expect(options.onCommand).not.toHaveBeenCalled();
  });

});

// Comprueba el tratamiento de errores del navegador.
describe('Errores del reconocimiento de voz', () => {

  it('gestiona el permiso de micrófono denegado', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onerror?.({
      error: 'not-allowed',
    });

    expect(options.onError).toHaveBeenCalledWith(
      'Permiso del micrófono denegado.',
    );

    expect(options.onStatus)
      .toHaveBeenLastCalledWith('idle');
  });

  it('identifica errores de captura de audio', () => {
    expect(getSpeechErrorMessage('audio-capture'))
      .toBe('No se encontró un micrófono disponible.');
  });

  it('identifica errores de conexión', () => {
    expect(getSpeechErrorMessage('network'))
      .toBe('Error de conexión del reconocimiento de voz.');
  });

  it('identifica la ausencia de comandos de voz', () => {
    expect(getSpeechErrorMessage('no-speech'))
      .toBe('No se detectó ningún comando de voz.');
  });

  it('proporciona un mensaje para errores desconocidos', () => {
    expect(getSpeechErrorMessage('unknown'))
      .toBe('Ocurrió un error en el reconocimiento de voz.');
  });

  it('gestiona un fallo al iniciar el reconocimiento', () => {

    class FailingRecognition extends FakeRecognition {
      override start = vi.fn(() => {
        throw new Error('Error de inicio');
      });
    }

    const options = createOptions();

    const controller = createSpeechController(
      options,
      FailingRecognition,
    )!;

    expect(controller.start()).toBe(false);

    expect(options.onError).toHaveBeenCalledWith(
      'No fue posible iniciar el reconocimiento de voz.',
    );
  });

});

describe('Reconocimiento de comandos repetidos', () => {

  it('procesa tres comandos agrupados en un resultado', () => {

    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onresult?.({
      resultIndex: 0,
      results: [
        createResult('derecha derecha derecha'),
      ],
    });

    expect(options.onCommand)
      .toHaveBeenCalledTimes(3);

    expect(options.onCommand.mock.calls).toEqual([
      ['right'],
      ['right'],
      ['right'],
    ]);
  });

  it('permite repetir el mismo comando en resultados distintos', () => {

    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    const recognition = getRecognition();

    const results = [
      createResult('derecha'),
      createResult('derecha'),
      createResult('derecha'),
    ];

    for (let index = 0; index < results.length; index++) {

      recognition.onresult?.({
        resultIndex: index,
        results: results.slice(0, index + 1),
      });
    }

    expect(options.onCommand)
      .toHaveBeenCalledTimes(3);
  });

  it('procesa comandos repetidos en inglés', () => {

    const options = createOptions();

    const controller = createSpeechController(
      {
        ...options,
        language: 'en-US',
      },
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onresult?.({
      resultIndex: 0,
      results: [
        createResult('right right right'),
      ],
    });

    expect(getRecognition().lang).toBe('en-US');

    expect(options.onCommand)
      .toHaveBeenCalledTimes(3);
  });

});
describe('Renovación de sesiones de voz', () => {

  it.each([
    ['derecha', 'es-EC', 'right'],
    ['right', 'en-US', 'right'],
  ] as const)(
    'permite repetir diez veces el comando %s',
    (command, language, expected) => {

      const options = createOptions();

      const controller = createSpeechController(
        {
          ...options,
          language,
        },
        FakeRecognition,
      )!;

      controller.start();

      for (let index = 0; index < 10; index++) {

        const recognition = getRecognition();

        recognition.onresult?.({
          resultIndex: 0,
          results: [
            createResult(command),
          ],
        });

        recognition.onend?.();

        vi.advanceTimersByTime(250);
      }

      expect(options.onCommand)
        .toHaveBeenCalledTimes(10);

      expect(
        options.onCommand.mock.calls.every(
          call => call[0] === expected,
        ),
      ).toBe(true);

      controller.stop();
    },
  );

  it('conserva el idioma inglés al renovar sesiones', () => {

    const controller = createSpeechController(
      {
        ...createOptions(),
        language: 'en-US',
      },
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onend?.();

    vi.advanceTimersByTime(250);

    expect(getRecognition().lang)
      .toBe('en-US');

    controller.stop();
  });

  it('cancela una reactivación pendiente al detenerse', () => {

    const controller = createSpeechController(
      createOptions(),
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onend?.();

    controller.stop();

    vi.advanceTimersByTime(5000);

    expect(FakeRecognition.instances)
      .toHaveLength(1);
  });

  it('cancela las reactivaciones al liberar el controlador', () => {

    const controller = createSpeechController(
      createOptions(),
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onend?.();

    controller.dispose();

    vi.advanceTimersByTime(5000);

    expect(FakeRecognition.instances)
      .toHaveLength(1);

    expect(controller.start()).toBe(false);
  });

  it('no reactiva el micrófono si se deniega el permiso', () => {

    const controller = createSpeechController(
      createOptions(),
      FakeRecognition,
    )!;

    controller.start();

    const recognition = getRecognition();

    recognition.onerror?.({
      error: 'not-allowed',
    });

    recognition.onend?.();

    vi.advanceTimersByTime(5000);

    expect(FakeRecognition.instances)
      .toHaveLength(1);
  });

  it('limita los intentos consecutivos sin voz', () => {

    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    for (let index = 0; index < 3; index++) {

      const recognition = getRecognition();

      recognition.onerror?.({
        error: 'no-speech',
      });

      recognition.onend?.();

      vi.advanceTimersByTime(250);
    }

    expect(FakeRecognition.instances)
      .toHaveLength(3);

    expect(options.onStatus)
      .toHaveBeenLastCalledWith('idle');

    expect(options.onError)
      .toHaveBeenCalledOnce();
  });

});