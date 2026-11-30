import type {
  Direction,
  SpeechLanguage,
} from './types';

import { parseVoiceCommand } from './voiceCommands';

// Estados del reconocimiento de voz.
export type SpeechStatus =
  | 'idle'
  | 'starting'
  | 'listening';

// Tipos mínimos de los eventos del navegador.
export interface SpeechAlternative {
  readonly transcript: string;
}

export interface SpeechResult
  extends ArrayLike<SpeechAlternative> {
  readonly isFinal: boolean;
}

export interface SpeechResultEvent {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechResult>;
}

export interface SpeechErrorEvent {
  readonly error: string;
  readonly message?: string;
}

// Contrato utilizado para comunicarse con el navegador.
export interface SpeechRecognitionPort {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;

  onstart: (() => void) | null;
  onend: (() => void) | null;

  onresult:
    | ((event: SpeechResultEvent) => void)
    | null;

  onerror:
    | ((event: SpeechErrorEvent) => void)
    | null;

  start(): void;
  abort(): void;
}

export type SpeechRecognitionConstructor =
  new () => SpeechRecognitionPort;

// Compatibilidad con implementaciones estándar y prefijadas.
interface SpeechWindow {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

// Configuración y eventos del reconocimiento.
export interface SpeechOptions {
  language: SpeechLanguage;

  onCommand: (direction: Direction) => void;

  onTranscript?: (text: string) => void;

  onStatus?: (status: SpeechStatus) => void;

  onError?: (message: string) => void;
}

// Operaciones disponibles para el controlador del juego.
export interface SpeechController {
  start(): boolean;
  stop(): void;
  dispose(): void;
}

// Localiza la implementación disponible en el navegador.
export function getSpeechRecognitionConstructor():
  SpeechRecognitionConstructor | null {

  if (typeof window === 'undefined') {
    return null;
  }

  const browser = window as unknown as SpeechWindow;

  return browser.SpeechRecognition
    ?? browser.webkitSpeechRecognition
    ?? null;
}

// Comprueba si el navegador soporta reconocimiento de voz.
export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

// Traduce los errores del navegador a mensajes comprensibles.
export function getSpeechErrorMessage(
  error: string,
): string {

  switch (error) {

    case 'not-allowed':
    case 'service-not-allowed':
      return 'Permiso del micrófono denegado.';

    case 'audio-capture':
      return 'No se encontró un micrófono disponible.';

    case 'no-speech':
      return 'No se detectó ningún comando de voz.';

    case 'network':
      return 'Error de conexión del reconocimiento de voz.';

    case 'language-not-supported':
      return 'El idioma seleccionado no está disponible.';

    case 'aborted':
      return 'El reconocimiento de voz fue cancelado.';

    default:
      return 'Ocurrió un error en el reconocimiento de voz.';
  }
}

// Crea un controlador independiente de React.
export function createSpeechController(
  options: SpeechOptions,
  Recognition = getSpeechRecognitionConstructor(),
): SpeechController | null {

  if (!Recognition) {
    return null;
  }

  let active: SpeechRecognitionPort | null = null;
  let disposed = false;

  // Finaliza la sesión sin aceptar resultados pendientes.
  function stop(): void {
    const current = active;

    if (!current) return;

    active = null;

    try {
      current.abort();
    } catch {
      // La sesión podría haber terminado previamente.
    }

    options.onStatus?.('idle');
  }

  // Inicia una nueva sesión de reconocimiento.
  function start(): boolean {

    if (disposed || active !== null) {
      return false;
    }

    try {
      const recognition = new Recognition!();

      // Configura el idioma y los resultados definitivos.
      recognition.lang = options.language;
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      const processed = new Set<number>();

      // Informa que el micrófono está escuchando.
      recognition.onstart = () => {
        if (active !== recognition) return;

        options.onStatus?.('listening');
      };

      // Procesa únicamente comandos nuevos y definitivos.
      recognition.onresult = event => {

        if (active !== recognition) return;

        for (
          let index = event.resultIndex;
          index < event.results.length;
          index++
        ) {

          if (active !== recognition) break;

          const result = event.results[index];

          if (!result.isFinal || processed.has(index)) {
            continue;
          }

          processed.add(index);

          const transcript = result[0]?.transcript;

          if (!transcript) continue;

          options.onTranscript?.(transcript);

          if (active !== recognition) break;

          const direction = parseVoiceCommand(transcript);

          if (direction !== null) {
            options.onCommand(direction);
          }
        }
      };

      // Gestiona errores de permisos, audio y conexión.
      recognition.onerror = event => {

        if (active !== recognition) return;

        stop();

        options.onError?.(
          getSpeechErrorMessage(event.error),
        );
      };

      // Actualiza el estado cuando termina el reconocimiento.
      recognition.onend = () => {

        if (active !== recognition) return;

        active = null;

        options.onStatus?.('idle');
      };

      active = recognition;

      options.onStatus?.('starting');

      recognition.start();

      return true;

    } catch {
      stop();

      options.onError?.(
        'No fue posible iniciar el reconocimiento de voz.',
      );

      return false;
    }
  }

  // Libera los recursos definitivamente.
  function dispose(): void {
    disposed = true;
    stop();
  }

  return {
    start,
    stop,
    dispose,
  };
}