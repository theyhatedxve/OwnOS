// Shared color palettes, spacing, corner radius, and text sizes for OwnOS.

export type ThemeMode = 'light' | 'dark';
export type AccentPreset = 'purple' | 'sage' | 'clay' | 'slate' | 'moss' | 'dusk';

export const ACCENT_PRESETS: {
  id: AccentPreset;
  label: string;
  lightPrimary: string;
  lightSoft: string;
  darkPrimary: string;
  darkSoft: string;
}[] = [
  {
    id: 'purple',
    label: 'Purple',
    lightPrimary: '#7525D8',
    lightSoft: '#EEE5FC',
    darkPrimary: '#A875F2',
    darkSoft: '#3B285E',
  },
  {
    id: 'sage',
    label: 'Sage',
    lightPrimary: '#2E7D5B',
    lightSoft: '#E3F5EC',
    darkPrimary: '#5CD19B',
    darkSoft: '#193B2C',
  },
  {
    id: 'clay',
    label: 'Clay',
    lightPrimary: '#B85D43',
    lightSoft: '#FBEAE4',
    darkPrimary: '#E88B6F',
    darkSoft: '#422219',
  },
  {
    id: 'slate',
    label: 'Slate',
    lightPrimary: '#2D6A9F',
    lightSoft: '#E4F0FA',
    darkPrimary: '#6CB4EE',
    darkSoft: '#1A344D',
  },
  {
    id: 'moss',
    label: 'Moss',
    lightPrimary: '#4D7C0F',
    lightSoft: '#ECF7DA',
    darkPrimary: '#A3E635',
    darkSoft: '#273812',
  },
  {
    id: 'dusk',
    label: 'Dusk',
    lightPrimary: '#7E57C2',
    lightSoft: '#EFEAF9',
    darkPrimary: '#B39DDB',
    darkSoft: '#31254D',
  },
];

export type ThemeColors = {
  background: string;
  surface: string;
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
  background: '#F8F5FF',
  surface: '#FFFFFF',
  primary: '#713DB8',
  primaryLight: '#EEE5FC',
  primaryText: '#FFFFFF',
  text: '#251A35',
  muted: '#6C6279',
  border: '#E8E0F0',
  softText: '#F0E5FF',
  welcomeEyebrow: '#E9D7FF',
  success: '#1E7E4E',
  warning: '#B25E09',
  danger: '#B42318',
};

export const darkColors: ThemeColors = {
  background: '#130E1D',
  surface: '#1D162B',
  primary: '#A875F2',
  primaryLight: '#3B285E',
  primaryText: '#FFFFFF',
  text: '#F6F2FF',
  muted: '#B5A8C9',
  border: '#3A2E52',
  softText: '#E8DCFF',
  welcomeEyebrow: '#D8C7F0',
  success: '#3CCB7F',
  warning: '#F5A524',
  danger: '#F97066',
};

export const colors = lightColors;

export function getThemeColors(
  mode: ThemeMode,
  accent: AccentPreset = 'purple'
): ThemeColors {
  const base = mode === 'dark' ? darkColors : lightColors;
  const preset =
    ACCENT_PRESETS.find((item) => item.id === accent) ?? ACCENT_PRESETS[0];
  return {
    ...base,
    primary: mode === 'dark' ? preset.darkPrimary : preset.lightPrimary,
    primaryLight: mode === 'dark' ? preset.darkSoft : preset.lightSoft,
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
  xl: 22,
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
