// @vitest-environment jsdom

import {
  afterEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';

import App from './App';

import { formatTime } from './utils/formatTime';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Interfaz del laberinto', () => {

  it('muestra el título del videojuego', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', {
        name: 'Laberinto',
        level: 1,
      }),
    ).toBeTruthy();
  });

  it('muestra las cuatro modalidades', () => {
    render(<App />);

    const modes = [
      /^Manual/,
      /^Control por voz/,
      /^IA mano derecha/,
      /^IA mano izquierda/,
    ];

    for (const name of modes) {
      expect(
        screen.getByRole('button', { name }),
      ).toBeTruthy();
    }
  });

  it('renderiza las 361 casillas del laberinto', () => {
    render(<App />);

    expect(
      screen.getAllByTestId(/^cell-/),
    ).toHaveLength(361);
  });

  it('muestra al personaje en la posición inicial', () => {
    render(<App />);

    const cell = screen.getByTestId('cell-1,2');

    expect(
      cell.classList.contains('player-cell'),
    ).toBe(true);
  });

  it('muestra las estadísticas iniciales', () => {
    render(<App />);

    expect(
      screen.getByTestId('move-count').textContent,
    ).toBe('0');

    expect(
      screen.getByTestId('elapsed-time').textContent,
    ).toBe('00:00');

    expect(
      screen.getByTestId('game-status').textContent,
    ).toBe('Preparado');
  });

});

describe('Interacción manual', () => {

  it('deshabilita los movimientos antes de iniciar', () => {
    render(<App />);

    const button = screen.getByRole(
      'button',
      { name: 'Abajo' },
    ) as HTMLButtonElement;

    expect(button.disabled).toBe(true);
  });

  it('permite iniciar la partida y mover al personaje', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Iniciar',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Abajo',
      }),
    );

    expect(
      screen.getByTestId('move-count').textContent,
    ).toBe('1');

    expect(
      screen.getByTestId('cell-2,2')
        .classList.contains('player-cell'),
    ).toBe(true);
  });

  it('no incrementa movimientos al intentar atravesar paredes', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Iniciar',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Arriba',
      }),
    );

    expect(
      screen.getByTestId('move-count').textContent,
    ).toBe('0');
  });

  it('actualiza visualmente el camino recorrido', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Iniciar',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Abajo',
      }),
    );

    expect(
      screen.getByTestId('cell-2,2')
        .classList.contains('visited'),
    ).toBe(true);
  });

  it('bloquea los controles al pausar', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Iniciar',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Pausar',
      }),
    );

    const button = screen.getByRole(
      'button',
      { name: 'Abajo' },
    ) as HTMLButtonElement;

    expect(button.disabled).toBe(true);

    expect(
      screen.getByTestId('game-status').textContent,
    ).toBe('Pausado');
  });

  it('permite continuar una partida pausada', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Iniciar',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Pausar',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Continuar',
      }),
    );

    expect(
      screen.getByTestId('game-status').textContent,
    ).toBe('En juego');
  });

  it('reinicia correctamente la interfaz', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Iniciar',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Abajo',
      }),
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Reiniciar',
      }),
    );

    expect(
      screen.getByTestId('move-count').textContent,
    ).toBe('0');

    expect(
      screen.getByTestId('cell-1,2')
        .classList.contains('player-cell'),
    ).toBe(true);

    expect(
      screen.getByTestId('game-status').textContent,
    ).toBe('Preparado');
  });

});

describe('Cambio de modalidades', () => {

  it('muestra los controles de reconocimiento de voz', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: /^Control por voz/,
      }),
    );

    expect(
      screen.getByRole('button', {
        name: 'Activar micrófono',
      }),
    ).toBeTruthy();

    expect(
      screen.getByLabelText('Idioma'),
    ).toBeTruthy();

    expect(
      screen.queryByRole('button', {
        name: 'Abajo',
      }),
    ).toBeNull();
  });

  it('informa cuando el navegador no admite voz', () => {
    vi.stubGlobal('SpeechRecognition', undefined);

    vi.stubGlobal(
      'webkitSpeechRecognition',
      undefined,
    );

    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: /^Control por voz/,
      }),
    );

    expect(
      screen.getByRole('alert').textContent,
    ).toContain('Este navegador no admite');

    const microphone = screen.getByRole(
      'button',
      { name: 'Activar micrófono' },
    ) as HTMLButtonElement;

    expect(microphone.disabled).toBe(true);
  });

  it.each([
    /^IA mano derecha/,
    /^IA mano izquierda/,
  ])(
    'muestra los controles automáticos para %s',
    name => {

      render(<App />);

      fireEvent.click(
        screen.getByRole('button', { name }),
      );

      expect(
        screen.getByRole('slider'),
      ).toBeTruthy();

      expect(
        screen.queryByRole('button', {
          name: 'Abajo',
        }),
      ).toBeNull();
    },
  );

  it('permite modificar la velocidad de la IA', () => {
    render(<App />);

    fireEvent.click(
      screen.getByRole('button', {
        name: /^IA mano derecha/,
      }),
    );

    fireEvent.change(
      screen.getByRole('slider'),
      {
        target: { value: '300' },
      },
    );

    expect(
      screen.getByLabelText(
        'Intervalo entre movimientos: 300 ms',
      ),
    ).toBeTruthy();
  });

});

describe('Resolución automática desde la interfaz', () => {

  it.each([
    {
      name: /^IA mano derecha/,
      expectedMoves: 190,
    },
    {
      name: /^IA mano izquierda/,
      expectedMoves: 66,
    },
  ])(
    'completa el laberinto mediante $name',
    ({ name, expectedMoves }) => {

      vi.useFakeTimers();

      render(<App />);

      fireEvent.click(
        screen.getByRole('button', { name }),
      );

      fireEvent.click(
        screen.getByRole('button', {
          name: 'Iniciar',
        }),
      );

      // Ejecuta cada paso y permite actualizar React.
      for (
        let step = 0;
        step < expectedMoves;
        step++
      ) {

        act(() => {
          vi.advanceTimersByTime(150);
        });

      }

      expect(
        screen.getByRole('heading', {
          name: '¡Laberinto completado!',
        }),
      ).toBeTruthy();

      expect(
        screen.getByTestId('move-count').textContent,
      ).toBe(String(expectedMoves));

      expect(
        screen.getByTestId('cell-17,16')
          .classList.contains('player-cell'),
      ).toBe(true);

      fireEvent.click(
        screen.getByRole('button', {
          name: 'Nueva partida',
        }),
      );

      expect(
        screen.getByTestId('move-count').textContent,
      ).toBe('0');
    },
  );

});

describe('Formato del cronómetro', () => {

  it.each([
    [0, '00:00'],
    [999, '00:00'],
    [1000, '00:01'],
    [65000, '01:05'],
    [3600000, '60:00'],
  ] as const)(
    'convierte %i milisegundos a %s',
    (milliseconds, expected) => {

      expect(
        formatTime(milliseconds),
      ).toBe(expected);

    },
  );

});