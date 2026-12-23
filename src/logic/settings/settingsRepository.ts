import type { AccentPreset, ThemeMode } from '../../styles/theme';
import { getActiveDatabase } from '../database/connection';
import { fail, ok, type ActionResult } from '../utils/result';

const PREFERENCES_SETTING_KEY = 'preferences_v1';

export type FontSizePreset = 'small' | 'medium' | 'large';

export type AppPreferences = {
  themeMode: ThemeMode;
  largeText: boolean;
  reduceMotion: boolean;
  maskNotifications: boolean;
  displayName: string;
  avatarColor: string;
  avatarInitials: string;
  avatarUri: string | null;
  accentColor: AccentPreset;
  fontSize: FontSizePreset;
  websiteIcons: boolean;
  autoLockMinutes: number;
  clipboardClearSeconds: number;
};

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  themeMode: 'light',
  largeText: false,
  reduceMotion: false,
  maskNotifications: true,
  displayName: 'OwnOS User',
  avatarColor: '#D13E1E',
  avatarInitials: 'OU',
  avatarUri: null,
  accentColor: 'signal',
  fontSize: 'medium',
  websiteIcons: true,
  autoLockMinutes: 5,
  clipboardClearSeconds: 30,
};

const VALID_ACCENTS: AccentPreset[] = [
  'signal',
  'jade',
  'cobalt',
  'amber',
  'obsidian',
  'crimson',
];

const LEGACY_ACCENT_MAP: Record<string, AccentPreset> = {
  purple: 'signal',
  sage: 'jade',
  clay: 'signal',
  slate: 'cobalt',
  moss: 'jade',
  dusk: 'obsidian',
};

export async function loadAppPreferences(): Promise<AppPreferences> {
  const db = getActiveDatabase();
  if (!db) return DEFAULT_APP_PREFERENCES;

  try {
    const row = await db.getFirstAsync<{ value_json: string }>(
      'SELECT value_json FROM app_settings WHERE key = ? LIMIT 1;',
      PREFERENCES_SETTING_KEY
    );
    if (!row) return DEFAULT_APP_PREFERENCES;

    const parsed = JSON.parse(row.value_json) as Partial<AppPreferences>;
    const fontSize: FontSizePreset =
      parsed.fontSize === 'small' ||
      parsed.fontSize === 'medium' ||
      parsed.fontSize === 'large'
        ? parsed.fontSize
        : parsed.largeText
          ? 'large'
          : 'medium';

    const rawAccent = String(parsed.accentColor ?? '');
    const accentColor: AccentPreset = VALID_ACCENTS.includes(
      rawAccent as AccentPreset
    )
      ? (rawAccent as AccentPreset)
      : (LEGACY_ACCENT_MAP[rawAccent] ?? 'signal');

    return {
      themeMode: parsed.themeMode === 'dark' ? 'dark' : 'light',
      largeText: fontSize === 'large' || Boolean(parsed.largeText),
      reduceMotion: Boolean(parsed.reduceMotion),
      maskNotifications:
        typeof parsed.maskNotifications === 'boolean'
          ? parsed.maskNotifications
          : true,
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName.trim()
          : DEFAULT_APP_PREFERENCES.displayName,
      avatarColor:
        typeof parsed.avatarColor === 'string' && parsed.avatarColor.startsWith('#')
          ? parsed.avatarColor
          : DEFAULT_APP_PREFERENCES.avatarColor,
      avatarInitials:
        typeof parsed.avatarInitials === 'string' && parsed.avatarInitials.trim()
          ? parsed.avatarInitials.trim().slice(0, 2).toUpperCase()
          : DEFAULT_APP_PREFERENCES.avatarInitials,
      avatarUri:
        typeof parsed.avatarUri === 'string' && parsed.avatarUri.trim()
          ? parsed.avatarUri.trim()
          : null,
      accentColor,
      fontSize,
      websiteIcons:
        typeof parsed.websiteIcons === 'boolean' ? parsed.websiteIcons : true,
      autoLockMinutes:
        typeof parsed.autoLockMinutes === 'number' &&
        parsed.autoLockMinutes >= 1 &&
        parsed.autoLockMinutes <= 120
          ? Math.round(parsed.autoLockMinutes)
          : DEFAULT_APP_PREFERENCES.autoLockMinutes,
      clipboardClearSeconds:
        typeof parsed.clipboardClearSeconds === 'number' &&
        parsed.clipboardClearSeconds >= 0 &&
        parsed.clipboardClearSeconds <= 300
          ? Math.round(parsed.clipboardClearSeconds)
          : DEFAULT_APP_PREFERENCES.clipboardClearSeconds,
    };
  } catch {
    return DEFAULT_APP_PREFERENCES;
  }
}

export async function saveAppPreferences(
  preferences: AppPreferences
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    await db.runAsync(
      `INSERT INTO app_settings (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET
         value_json = excluded.value_json,
         updated_at = excluded.updated_at;`,
      PREFERENCES_SETTING_KEY,
      JSON.stringify(preferences),
      Date.now()
    );
    return ok();
  } catch {
    return fail('Could not save preferences.');
  }
}
