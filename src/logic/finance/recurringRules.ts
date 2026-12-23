// Pure schedule calculation helpers for recurring expense rules.

import { fail, ok, type ActionResult } from '../utils/result';

export type RecurringCadence = 'weekly' | 'monthly';

export const MAX_MATERIALIZE_OCCURRENCES_PER_SYNC = 12;

export function formatDueDate(timestampMs: number): string {
  const date = new Date(timestampMs);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function parseRecurringStartDate(dateText: string): ActionResult<number> {
  const value = dateText.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return fail('Enter a valid start date in YYYY-MM-DD format.');
  }

  const parsed = new Date(`${value}T12:00:00`);
  if (
    !Number.isFinite(parsed.getTime()) ||
    formatDueDate(parsed.getTime()) !== value ||
    parsed.getTime() < 0
  ) {
    return fail('Enter a valid start date in YYYY-MM-DD format.');
  }

  return ok(parsed.getTime());
}

export function advanceDueDate(
  currentDueAt: number,
  cadence: RecurringCadence
): number {
  const current = new Date(currentDueAt);
  const year = current.getFullYear();
  const month = current.getMonth();
  const day = current.getDate();

  if (cadence === 'weekly') {
    return new Date(year, month, day + 7, 12, 0, 0, 0).getTime();
  }

  const targetMonthIndex = month + 1;
  const targetYear = year + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = targetMonthIndex % 12;
  const lastDayOfTargetMonth = new Date(
    targetYear,
    normalizedMonth + 1,
    0
  ).getDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);

  return new Date(
    targetYear,
    normalizedMonth,
    clampedDay,
    12,
    0,
    0,
    0
  ).getTime();
}

export function endOfLocalTodayMs(nowMs = Date.now()): number {
  const now = new Date(nowMs);
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999
  ).getTime();
}
