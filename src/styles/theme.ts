// Shared OwnOS brand palettes, spacing, radius, and typography tokens.
// Visual system: Warm Alabaster Paper + Obsidian Carbon + Signal Vermilion.

export type ThemeMode = 'light' | 'dark';
export type AccentPreset =
  | 'signal'
  | 'jade'
  | 'cobalt'
  | 'amber'
  | 'obsidian'
  | 'crimson';

export const ACCENT_PRESETS: {
  id: AccentPreset;
  label: string;
  lightPrimary: string;
  lightSoft: string;
  lightText: string;
  darkPrimary: string;
  darkSoft: string;
  darkText: string;
}[] = [
  {
    id: 'signal',
    label: 'Signal',
    lightPrimary: '#D13E1E',
    lightSoft: '#FCEBE6',
    lightText: '#FFFFFF',
    darkPrimary: '#FF6B4A',
    darkSoft: '#331A14',
    darkText: '#0E1014',
  },
  {
    id: 'jade',
    label: 'Jade',
    lightPrimary: '#0E7A5F',
    lightSoft: '#E3F4EE',
    lightText: '#FFFFFF',
    darkPrimary: '#34D399',
    darkSoft: '#122F26',
    darkText: '#0B1410',
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    lightPrimary: '#1D5ED8',
    lightSoft: '#E6EFFD',
    lightText: '#FFFFFF',
    darkPrimary: '#60A5FA',
    darkSoft: '#142642',
    darkText: '#0B1220',
  },
  {
    id: 'amber',
    label: 'Amber',
    lightPrimary: '#B45309',
    lightSoft: '#FDF1DE',
    lightText: '#FFFFFF',
    darkPrimary: '#FBBF24',
    darkSoft: '#332610',
    darkText: '#141008',
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    lightPrimary: '#181B22',
    lightSoft: '#EAEAE6',
    lightText: '#FFFFFF',
    darkPrimary: '#E5E7EB',
    darkSoft: '#252A34',
    darkText: '#0E1014',
  },
  {
    id: 'crimson',
    label: 'Crimson',
    lightPrimary: '#BE123C',
    lightSoft: '#FDE8EE',
    lightText: '#FFFFFF',
    darkPrimary: '#FB7185',
    darkSoft: '#351520',
    darkText: '#14090D',
  },
];

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceSoft: string;
  heroBg: string;
  heroBorder: string;
  heroText: string;
  heroMuted: string;
  heroSurface: string;
  dockBg: string;
  dockBorder: string;
  primary: string;
  primaryLight: string;
  primaryText: string;
  text: string;
  muted: string;
  border: string;
  softText: string;
  welcomeEyebrow: string;
  success: string;
  warning: string;
  danger: string;
};

export const lightColors: ThemeColors = {
  background: '#F4F3EF',
  surface: '#FFFFFF',
  surfaceSoft: '#ECEAE3',
  heroBg: '#111318',
  heroBorder: 'rgba(255,255,255,0.09)',
  heroText: '#F8F7F4',
  heroMuted: 'rgba(248,247,244,0.68)',
  heroSurface: 'rgba(255,255,255,0.10)',
  dockBg: '#111318',
  dockBorder: 'rgba(255,255,255,0.10)',
  primary: '#D13E1E',
  primaryLight: '#FCEBE6',
  primaryText: '#FFFFFF',
  text: '#121418',
  muted: '#5E626B',
  border: '#E2DFD7',
  softText: '#FCE8E3',
  welcomeEyebrow: '#FFB4A2',
  success: '#127A53',
  warning: '#B86606',
  danger: '#C62828',
};

export const darkColors: ThemeColors = {
  background: '#0B0D11',
  surface: '#141820',
  surfaceSoft: '#1C212C',
  heroBg: '#171C26',
  heroBorder: '#262E3D',
  heroText: '#F6F5F1',
  heroMuted: '#9AA1AE',
  heroSurface: 'rgba(255,255,255,0.07)',
  dockBg: '#191E28',
  dockBorder: '#2A3140',
  primary: '#FF6B4A',
  primaryLight: '#331A14',
  primaryText: '#0E1014',
  text: '#F3F2EE',
  muted: '#9AA1AE',
  border: '#242A35',
  softText: '#FDE6E0',
  welcomeEyebrow: '#FFB4A2',
  success: '#34D399',
  warning: '#FBBF24',
  danger: '#F87171',
};

export const colors = lightColors;

export function getThemeColors(
  mode: ThemeMode,
  accent: AccentPreset = 'signal'
): ThemeColors {
  const base = mode === 'dark' ? darkColors : lightColors;
  const preset =
    ACCENT_PRESETS.find((item) => item.id === accent) ?? ACCENT_PRESETS[0];
  return {
    ...base,
    primary: mode === 'dark' ? preset.darkPrimary : preset.lightPrimary,
    primaryLight: mode === 'dark' ? preset.darkSoft : preset.lightSoft,
    primaryText: mode === 'dark' ? preset.darkText : preset.lightText,
  };
}

export function scaleFontSize(baseSize: number, largeText: boolean): number {
  return largeText ? Math.round(baseSize * 1.15) : baseSize;
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
};

export const typography = {
  caption: 11,
  small: 12,
  body: 14,
  cardTitle: 16,
  section: 20,
  heading: 24,
  title: 32,
};
