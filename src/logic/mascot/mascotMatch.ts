// Deterministic fuzzy matching, amount extraction, and date/time parsing.

import { parseMoneyInputToMinor } from '../finance/moneyMath';
import type { NamedEntity } from './mascotTypes';

export function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function findEntityInSentence<T extends NamedEntity>(
  sentence: string,
  items: readonly T[]
): T | undefined {
  const lower = normalizeText(sentence);
  let best: T | undefined;
  let bestLen = 0;

  for (const item of items) {
    const name = normalizeText(item.name);
    if (name.length >= 2 && lower.includes(name) && name.length > bestLen) {
      best = item;
      bestLen = name.length;
    }
  }
  return best;
}

export function extractMoneyMinor(
  text: string,
  currencyCode: string
): { amountMinor: number; rawMatch: string } | null {
  const pattern = /(?:₱|php|\$|usd|€|eur|£|gbp|¥|jpy)?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?:\s*(k))?\b/i;
  const match = pattern.exec(text);
  if (!match) return null;

  const wholeRaw = (match[1] ?? '').replace(/,/g, '');
  const fracRaw = match[2] ?? '';
  const suffixK = Boolean(match[3]);

  let numericText = fracRaw ? `${wholeRaw}.${fracRaw}` : wholeRaw;
  if (suffixK) {
    const value = Number(numericText) * 1000;
    if (!Number.isFinite(value)) return null;
    numericText = String(value);
  }

  const parsed = parseMoneyInputToMinor(numericText, false, currencyCode);
  if (!parsed.ok || parsed.data <= 0) return null;

  return { amountMinor: parsed.data, rawMatch: match[0] };
}

function parseClockTime(text: string): { hours: number; minutes: number } | null {
  const match = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i.exec(text);
  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3]?.toLowerCase();

  if (!meridiem && !match[2] && hours < 24) {
    // Require either am/pm or ":" to avoid mistaking plain counts for hours.
    return null;
  }
  if (minutes < 0 || minutes > 59) return null;

  if (meridiem === 'pm' && hours < 12) hours += 12;
  if (meridiem === 'am' && hours === 12) hours = 0;
  if (hours < 0 || hours > 23) return null;

  return { hours, minutes };
}

export function extractDueTimestamp(
  text: string,
  nowMs = Date.now()
): { dueAt: number | null; matchedText: string | null } {
  const lower = normalizeText(text);
  const relative = /\bin\s+(\d+)\s*(min|mins|minute|minutes|hr|hrs|hour|hours|day|days)\b/i.exec(
    lower
  );
  if (relative) {
    const count = Number(relative[1]);
    const unit = (relative[2] ?? '').toLowerCase();
    const factor = unit.startsWith('min')
      ? 60_000
      : unit.startsWith('h')
        ? 3_600_000
        : 86_400_000;
    return { dueAt: nowMs + count * factor, matchedText: relative[0] };
  }

  const base = new Date(nowMs);
  base.setSeconds(0, 0);
  let matchedDay: string | null = null;

  if (/\btomorrow\b/.test(lower)) {
    base.setDate(base.getDate() + 1);
    matchedDay = 'tomorrow';
  } else if (/\btonight\b/.test(lower)) {
    base.setHours(20, 0, 0, 0);
    matchedDay = 'tonight';
  } else if (/\btoday\b/.test(lower)) {
    matchedDay = 'today';
  }

  const clock = parseClockTime(lower);
  if (clock) {
    base.setHours(clock.hours, clock.minutes, 0, 0);
    if (!matchedDay && base.getTime() <= nowMs) {
      base.setDate(base.getDate() + 1);
    }
    return { dueAt: base.getTime(), matchedText: matchedDay ?? 'time' };
  }

  if (matchedDay === 'tomorrow' || matchedDay === 'today') {
    base.setHours(9, 0, 0, 0);
    return { dueAt: base.getTime(), matchedText: matchedDay };
  }
  if (matchedDay === 'tonight') {
    return { dueAt: base.getTime(), matchedText: matchedDay };
  }

  return { dueAt: null, matchedText: null };
}

export function formatShortDue(timestampMs: number | null): string {
  if (!timestampMs) return 'No due date';
  return new Date(timestampMs).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function redactVaultText(raw: string): string {
  return raw
    .replace(
      /(password|pass|pw|secret|pin|token)\s*(?:is|:|=)\s*\S+/gi,
      '$1: [redacted]'
    )
    .trim();
}
