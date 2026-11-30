import type {
  Direction,
  SpeechLanguage,
} from './types';

import { parseVoiceCommands } from './voiceCommands';

// Configuración del reconocimiento.
const RESTART_DELAY = 250;
const MAX_EMPTY_SESSIONS = 3;

// Estados del reconocimiento de voz.
export type SpeechStatus =
  | 'idle'
  | 'starting'
  | 'listening';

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

// Contrato de comunicación con el navegador.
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

interface SpeechWindow {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export interface SpeechOptions {
  language: SpeechLanguage;
  debug?: boolean;

  onCommand: (direction: Direction) => void;

  onTranscript?: (text: string) => void;

  onStatus?: (status: SpeechStatus) => void;

  onError?: (message: string) => void;
}

export interface SpeechController {
  start(): boolean;
  stop(): void;
  dispose(): void;
}

// Detecta la implementación disponible en el navegador.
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

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

// Traduce los errores del navegador.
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

// Controlador de sesiones individuales de reconocimiento.
export function createSpeechController(
  options: SpeechOptions,
  Recognition = getSpeechRecognitionConstructor(),
): SpeechController | null {

  if (!Recognition) {
    return null;
  }

  let active: SpeechRecognitionPort | null = null;

  let requested = false;
  let disposed = false;
  let emptySessions = 0;

  let restartTimer:
    ReturnType<typeof setTimeout> | null = null;

  // Registra información temporal para el diagnóstico.
  function debug(
    event: string,
    details?: unknown,
  ): void {

    if (options.debug) {
      console.info(
        `[Speech ${options.language}] ${event}`,
        details ?? '',
      );
    }
  }

  // Cancela cualquier reactivación pendiente.
  function cancelRestart(): void {

    if (restartTimer !== null) {
      clearTimeout(restartTimer);
      restartTimer = null;
    }
  }

  // Detiene completamente el reconocimiento.
  function stop(): void {

    const wasRequested = requested;

    requested = false;

    cancelRestart();

    const current = active;

    active = null;

    if (current) {
      try {
        current.abort();
      } catch {
        // La sesión podría haber terminado.
      }
    }

    if (wasRequested || current) {
      options.onStatus?.('idle');
    }

    debug('Reconocimiento detenido');
  }

  // Programa una sesión nueva después de finalizar la anterior.
  function scheduleRestart(): void {

    if (!requested || disposed) {
      return;
    }

    cancelRestart();

    options.onStatus?.('starting');

    restartTimer = setTimeout(() => {

      restartTimer = null;

      if (
        requested &&
        !disposed &&
        active === null
      ) {
        beginSession();
      }

    }, RESTART_DELAY);
  }

  // Inicia una sesión individual.
  function beginSession(): boolean {

    if (
      !requested ||
      disposed ||
      active !== null
    ) {
      return false;
    }

    try {

      const recognition = new Recognition!();

      recognition.lang = options.language;

      // Reconoce una expresión por sesión.
      recognition.continuous = false;

      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      const processed = new Set<number>();

      let receivedResult = false;

      recognition.onstart = () => {

        if (active !== recognition) return;

        debug('Micrófono escuchando');

        options.onStatus?.('listening');
      };

      // Procesa únicamente resultados definitivos.
      recognition.onresult = event => {

        if (active !== recognition) return;

        debug('Evento recibido', {
          resultIndex: event.resultIndex,
          resultsLength: event.results.length,
        });

        for (
          let index = event.resultIndex;
          index < event.results.length;
          index++
        ) {

          if (active !== recognition) break;

          const result = event.results[index];

          if (
            !result.isFinal ||
            processed.has(index)
          ) {
            continue;
          }

          processed.add(index);

          const transcript = result[0]?.transcript;

          if (!transcript) continue;

          receivedResult = true;
          emptySessions = 0;

          debug('Texto reconocido', transcript);

          options.onTranscript?.(transcript);

          if (active !== recognition) break;

          const directions =
            parseVoiceCommands(transcript);

          debug('Direcciones interpretadas', directions);

          for (const direction of directions) {

            if (
              active !== recognition ||
              !requested
            ) {
              break;
            }

            options.onCommand(direction);
          }
        }
      };

      // Gestiona los errores del reconocimiento.
      recognition.onerror = event => {

        if (active !== recognition) return;

        debug('Error', {
          error: event.error,
          message: event.message,
        });

        // El silencio permite intentar una sesión nueva.
        if (event.error === 'no-speech') {
          return;
        }

        // Los demás errores detienen el micrófono.
        stop();

        options.onError?.(
          getSpeechErrorMessage(event.error),
        );
      };

      // Renueva la sesión cuando el navegador termina.
      recognition.onend = () => {

        if (active !== recognition) return;

        active = null;

        debug('Sesión finalizada', {
          receivedResult,
        });

        if (!requested || disposed) {
          return;
        }

        if (!receivedResult) {
          emptySessions++;
        }

        // Evita reintentos indefinidos sin resultados.
        if (emptySessions >= MAX_EMPTY_SESSIONS) {

          stop();

          options.onError?.(
            'No se detectó voz después de varios intentos.',
          );

          return;
        }

        scheduleRestart();
      };

      active = recognition;

      options.onStatus?.('starting');

      debug('Iniciando sesión', {
        language: recognition.lang,
        continuous: recognition.continuous,
      });

      recognition.start();

      return true;

    } catch (error) {

      debug('Error de inicio', error);

      stop();

      options.onError?.(
        'No fue posible iniciar el reconocimiento de voz.',
      );

      return false;
    }
  }

  // Activa el reconocimiento desde la interfaz.
  function start(): boolean {

    if (disposed || requested) {
      return false;
    }

    requested = true;
    emptySessions = 0;

    return beginSession();
  }

  // Libera definitivamente todos los recursos.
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