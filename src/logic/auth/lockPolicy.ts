export const MIN_PASSWORD_LENGTH = 8;
export const BACKGROUND_LOCK_TIMEOUT_MS = 60_000;

export function shouldLockAfterBackground(
  backgroundedAtMs: number | null,
  resumedAtMs: number = Date.now(),
  timeoutMs: number = BACKGROUND_LOCK_TIMEOUT_MS
): boolean {
  if (backgroundedAtMs === null) return false;
  return resumedAtMs - backgroundedAtMs >= timeoutMs;
}
