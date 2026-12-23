export type ProfilePreferences = {
  displayName: string;
  avatarColor: string;
  avatarInitials: string;
  avatarDataUrl: string | null;
};

export const AVATAR_COLORS = [
  '#591fb7',
  '#2d795a',
  '#236098',
  '#a34933',
  '#0f7661',
  '#7053a0',
  '#b45309',
  '#be123c',
] as const;

export const MAX_DISPLAY_NAME_LENGTH = 48;

export function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export const DEFAULT_PROFILE: ProfilePreferences = {
  displayName: 'OwnOS User',
  avatarColor: AVATAR_COLORS[0],
  avatarInitials: 'OU',
  avatarDataUrl: null,
};
