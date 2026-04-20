/**
 * Human-readable display labels for each music source.
 * Kept in its own file so both client and server modules can import it
 * without pulling in provider logic.
 */
export const SOURCE_LABELS: Record<string, string> = {
  youtube: 'YouTube',
  deezer: 'Deezer',
  jamendo: 'Jamendo',
};
