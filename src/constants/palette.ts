/**
 * DaunSehat brand palette — "Terang & Organik".
 * Pure constants (no react-native imports) so Node tests can use them.
 */
export const Palette = {
  bg: '#F7F5EE',
  surface: '#FFFFFF',
  surfaceMuted: '#EFEDE3',
  forest: '#123D2A',
  forestDeep: '#0B2A1C',
  green: '#1F6B45',
  greenSoft: '#E3F0E6',
  lime: '#B8E04A',
  limeSoft: '#F1F8DC',
  ink: '#14231B',
  inkSoft: '#3F5147',
  muted: '#7C8A81',
  line: '#E4E1D5',
  healthy: '#1F8A4C',
  healthySoft: '#E1F3E6',
  danger: '#D64545',
  dangerSoft: '#FBE7E4',
  warning: '#C27C0E',
  warningSoft: '#FCF0D9',
  white: '#FFFFFF',
} as const;

export type PaletteColor = keyof typeof Palette;
