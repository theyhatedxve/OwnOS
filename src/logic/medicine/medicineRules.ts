// Pure medication schedule, occurrence expansion, and stock rules.

import { fail, ok, type ActionResult } from '../utils/result';

export type ScheduleFrequency = 'daily' | 'twice_daily' | 'weekly';

export type DoseOccurrenceStatus = 'scheduled' | 'taken' | 'skipped' | 'missed';

export type StockMovementType = 'restock' | 'consumed' | 'correction' | 'discarded';

export const MAX_SCHEDULE_EXPAND_DAYS = 31;

// Unresolved doses past scheduled/snoozed time + 2 hours transition to 'missed' (never auto-taken).
export const MISSED_DOSE_GRACE_MINUTES = 120;

export function isDoseOverdueMissed(
  scheduledAt: number,
  snoozeUntil: number | null,
  nowMs = Date.now(),
  graceMinutes = MISSED_DOSE_GRACE_MINUTES
): boolean {
  const effectiveDue =
    snoozeUntil !== null && snoozeUntil > scheduledAt ? snoozeUntil : scheduledAt;
  return nowMs > effectiveDue + graceMinutes * 60_000;
}

export function localIsoDate(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function isValidIsoDate(value: string): boolean {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const parsed = new Date(`${trimmed}T12:00:00`);
  return Number.isFinite(parsed.getTime()) && localIsoDate(parsed) === trimmed;
}

export function parseTimeHHMM(
  raw: string
): ActionResult<{ hour: number; minute: number; normalized: string }> {
  const trimmed = raw.trim();
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(trimmed);
  if (!match) {
    return fail('Enter time in 24-hour HH:MM format (e.g., 08:00).');
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return ok({ hour, minute, normalized: `${match[1]}:${match[2]}` });
}

export function buildScheduleRule(
  frequency: ScheduleFrequency,
  timeHHMM: string
): ActionResult<string> {
  const parsed = parseTimeHHMM(timeHHMM);
  if (!parsed.ok) return parsed;
  return ok(`${frequency}:${parsed.data.normalized}`);
}

export function parseScheduleRule(
  rule: string
): ActionResult<{ frequency: ScheduleFrequency; hour: number; minute: number; time: string }> {
  const match = /^(daily|twice_daily|weekly):([01]\d|2[0-3]):([0-5]\d)$/.exec(
    rule.trim()
  );
  if (!match) {
    return fail('Unsupported medication schedule format.');
  }
  const frequency = match[1] as ScheduleFrequency;
  const hour = Number(match[2]);
  const minute = Number(match[3]);
  return ok({
    frequency,
    hour,
    minute,
    time: `${match[2]}:${match[3]}`,
  });
}

export function formatScheduleRuleLabel(rule: string): string {
  const parsed = parseScheduleRule(rule);
  if (!parsed.ok) return rule;
  if (parsed.data.frequency === 'daily') return `Daily at ${parsed.data.time}`;
  if (parsed.data.frequency === 'twice_daily') {
    const secondHour = String((parsed.data.hour + 12) % 24).padStart(2, '0');
    const minute = String(parsed.data.minute).padStart(2, '0');
    return `Twice daily at ${parsed.data.time} & ${secondHour}:${minute}`;
  }
  return `Weekly at ${parsed.data.time}`;
}

// Expands bounded civil-time occurrences for a schedule within [windowStartMs, windowEndMs].
export function expandScheduleOccurrences(params: {
  scheduleRule: string;
  startDate: string;
  endDate: string | null;
  windowStartMs: number;
  windowEndMs: number;
}): ActionResult<number[]> {
  const parsed = parseScheduleRule(params.scheduleRule);
  if (!parsed.ok) return parsed;

  if (!isValidIsoDate(params.startDate)) {
    return fail('Invalid schedule start date.');
  }
  if (params.endDate && !isValidIsoDate(params.endDate)) {
    return fail('Invalid schedule end date.');
  }

  const startAnchor = new Date(`${params.startDate}T00:00:00`);
  const endLimitMs = params.endDate
    ? new Date(`${params.endDate}T23:59:59.999`).getTime()
    : Number.POSITIVE_INFINITY;

  const effectiveStart = new Date(
    Math.max(startAnchor.getTime(), params.windowStartMs)
  );
  const startDay = new Date(
    effectiveStart.getFullYear(),
    effectiveStart.getMonth(),
    effectiveStart.getDate(),
    0,
    0,
    0,
    0
  );

  const occurrences: number[] = [];
  const anchorWeekday = startAnchor.getDay();

  for (let dayOffset = 0; dayOffset < MAX_SCHEDULE_EXPAND_DAYS; dayOffset += 1) {
    const dayDate = new Date(
      startDay.getFullYear(),
      startDay.getMonth(),
      startDay.getDate() + dayOffset
    );
    if (dayDate.getTime() > params.windowEndMs || dayDate.getTime() > endLimitMs) {
      break;
    }

    if (
      parsed.data.frequency === 'weekly' &&
      dayDate.getDay() !== anchorWeekday
    ) {
      continue;
    }

    const firstSlot = new Date(
      dayDate.getFullYear(),
      dayDate.getMonth(),
      dayDate.getDate(),
      parsed.data.hour,
      parsed.data.minute,
      0,
      0
    ).getTime();

    const slots = [firstSlot];
    if (parsed.data.frequency === 'twice_daily') {
      slots.push(firstSlot + 12 * 60 * 60 * 1000);
    }

    for (const slotMs of slots) {
      if (
        slotMs >= startAnchor.getTime() &&
        slotMs >= params.windowStartMs &&
        slotMs <= params.windowEndMs &&
        slotMs <= endLimitMs
      ) {
        occurrences.push(slotMs);
      }
    }
  }

  return ok(Array.from(new Set(occurrences)).sort((a, b) => a - b));
}

export function isRefillLow(
  remainingUnits: number,
  thresholdUnits: number,
  enabled: boolean
): boolean {
  return enabled && remainingUnits <= thresholdUnits;
}

export type MedicineSupplyForecast = {
  dailyUsage: number;
  daysRemaining: number;
  daysUntilBuy: number;
  buyDateIso: string;
  buyDateLabel: string;
  runOutDateIso: string;
};

export function calculateMedicineSupply(
  stockUnits: number,
  refillThreshold: number | null,
  schedules: readonly {
    doseUnits: number;
    scheduleRule: string;
    isActive: 0 | 1;
  }[],
  now = new Date()
): MedicineSupplyForecast {
  let dailyUsage = 0;
  for (const sched of schedules) {
    if (!sched.isActive) continue;
    const parsed = parseScheduleRule(sched.scheduleRule);
    const freq = parsed.ok ? parsed.data.frequency : 'daily';
    const dosesPerDay =
      freq === 'twice_daily' ? 2 : freq === 'weekly' ? 1 / 7 : 1;
    dailyUsage += Math.max(1, sched.doseUnits) * dosesPerDay;
  }
  if (dailyUsage <= 0) dailyUsage = 1;

  const safeStock = Math.max(0, stockUnits);
  const threshold = refillThreshold ?? 5;
  const daysRemaining = Math.floor(safeStock / dailyUsage);
  const daysUntilBuy = Math.max(
    0,
    Math.floor((safeStock - threshold) / dailyUsage)
  );

  const buyDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysUntilBuy
  );
  const runOutDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysRemaining
  );

  const buyDateLabel =
    daysUntilBuy === 0
      ? 'Today'
      : buyDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return {
    dailyUsage,
    daysRemaining,
    daysUntilBuy,
    buyDateIso: localIsoDate(buyDate),
    buyDateLabel,
    runOutDateIso: localIsoDate(runOutDate),
  };
}
