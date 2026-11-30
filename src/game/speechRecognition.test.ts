import {
  beforeEach,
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
  FakeRecognition.instances = [];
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

    expect(recognition.continuous).toBe(true);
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

  it('actualiza el estado cuando termina una sesión', () => {
    const options = createOptions();

    const controller = createSpeechController(
      options,
      FakeRecognition,
    )!;

    controller.start();

    getRecognition().onend?.();

    expect(options.onStatus)
      .toHaveBeenLastCalledWith('idle');

    expect(controller.start()).toBe(true);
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