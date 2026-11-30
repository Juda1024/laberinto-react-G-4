import type { GameMode } from '../game/types';

interface ModePickerProps {
  mode: GameMode;
  onSelect: (mode: GameMode) => void;
}

// Información de las modalidades disponibles.
const MODES: {
  id: GameMode;
  name: string;
  description: string;
}[] = [
  {
    id: 'manual',
    name: 'Manual',
    description: 'Control mediante teclado y botones.',
  },
  {
    id: 'voice',
    name: 'Control por voz',
    description: 'Reconocimiento en español e inglés.',
  },
  {
    id: 'right-hand',
    name: 'IA mano derecha',
    description: 'Sigue la pared derecha.',
  },
  {
    id: 'left-hand',
    name: 'IA mano izquierda',
    description: 'Sigue la pared izquierda.',
  },
];

export function ModePicker({
  mode,
  onSelect,
}: ModePickerProps) {

  return (
    <section aria-label="Modalidades del juego">
      <h2>Modalidades</h2>

      <div className="mode-grid">
        {MODES.map(item => (
          <button
            key={item.id}
            type="button"
            className={`mode-card ${
              mode === item.id ? 'selected' : ''
            }`}
            aria-pressed={mode === item.id}
            onClick={() => onSelect(item.id)}
          >
            <strong>{item.name}</strong>
            <span>{item.description}</span>
          </button>
        ))}
      </div>
    </section>
  );
}