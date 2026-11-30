// Convierte milisegundos al formato MM:SS.
export function formatTime(
  milliseconds: number,
): string {

  const totalSeconds = Math.floor(
    Math.max(0, milliseconds) / 1000,
  );

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return (
    `${String(minutes).padStart(2, '0')}:` +
    `${String(seconds).padStart(2, '0')}`
  );
}