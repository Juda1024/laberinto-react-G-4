import type { GameMode } from '../game/types';

interface ModePickerProps {
  mode: GameMode;
  onSelect: (mode: GameMode) => void;
}

// Información de las modalidades disponibles.
const MODES: {
  id: GameMode;
  name: string;
}[] = [
  {
    id: 'manual',
    name: 'Manual',
  },
  {
    id: 'voice',
    name: 'Control por voz',
  },
  {
    id: 'right-hand',
    name: 'IA mano derecha',
  },
  {
    id: 'left-hand',
    name: 'IA mano izquierda',
  },
];

function ModeIcon({ mode }: { mode: GameMode }) {

  switch (mode) {

    case 'manual':
      return (
        <svg
          className="tab-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <rect x="2.5" y="7" width="19" height="10" rx="2" />
          <path d="M7 10.5h.01M10.5 10.5h.01M14 10.5h.01M17.5 10.5h.01M8 14h8" />
        </svg>
      );

    case 'voice':
      return (
        <svg
          className="tab-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <rect x="9" y="2.5" width="6" height="10" rx="3" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
        </svg>
      );

    case 'right-hand':
      return (
        <svg
          className="tab-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 21V5h16" />
          <path d="M16 2.5 19 5l-3 2.5" />
        </svg>
      );

    case 'left-hand':
      return (
        <svg
          className="tab-icon"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 21V5H4" />
          <path d="M8 2.5 5 5l3 2.5" />
        </svg>
      );
  }
}

export function ModePicker({
  mode,
  onSelect,
}: ModePickerProps) {

  return (
    <nav
      className="desk-block mode-tabs"
      aria-label="Modalidades del juego"
    >
      {MODES.map(item => (
        <button
          key={item.id}
          type="button"
          className={`tab ${
            mode === item.id ? 'is-active' : ''
          }`}
          aria-pressed={mode === item.id}
          onClick={() => onSelect(item.id)}
        >
          <ModeIcon mode={item.id} />
          <span>{item.name}</span>
        </button>
      ))}
    </nav>
  );
}
