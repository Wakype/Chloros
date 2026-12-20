/**
 * DaunSehat palette — "Modern Minimalis".
 * Pure constants (no react-native imports) so Node tests can use them.
 */
export const Palette = {
  /** App background: warm light grey */
  bg: '#F3F4EF',
  /** Cards, sheets, tab bar */
  surface: '#FFFFFF',
  /** Fields, idle chips, tracks, icon circles */
  surfaceMuted: '#ECEDE7',
  /** Primary text, primary buttons, active tab */
  ink: '#121512',
  inkSoft: '#4A4F49',
  muted: '#8A8F88',
  line: '#E4E5DF',
  /** The single accent */
  lime: '#D4F36B',
  limeSoft: '#F1F9D2',
  /** Dark moments: splash, scanning */
  night: '#121512',
  white: '#FFFFFF',

  healthy: '#2E8B57',
  healthySoft: '#E3F1E8',
  danger: '#D64F45',
  dangerSoft: '#FBE9E7',
  warning: '#C98318',
  warningSoft: '#FBF0DC',
} as const;

export type PaletteColor = keyof typeof Palette;
