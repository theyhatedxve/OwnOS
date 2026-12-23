import { Alert } from 'react-native';
import { formatDateInput, formatTimeInput, getDeviceTimezone } from '../tasks/taskLogic';

export const MAX_EVENT_TITLE_LENGTH = 200;
export const MAX_EVENT_LOCATION_LENGTH = 200;
export const MAX_EVENT_DESCRIPTION_LENGTH = 2_000;

export type ReminderOffsetChoice = {
  label: string;
  minutes: number | null;
};

export const REMINDER_OFFSET_CHOICES: ReminderOffsetChoice[] = [
  { label: 'Off', minutes: null },
  { label: 'At start', minutes: 0 },
  { label: '10m before', minutes: 10 },
  { label: '30m before', minutes: 30 },
  { label: '1h before', minutes: 60 },
];

export type CalendarEventDetail = {
  id: string;
  title: string;
  description: string;
  locationText: string;
  startAt: number;
  endAt: number;
  timezone: string;
  allDay: boolean;
  reminderOffsetMinutes: number | null;
};

export { formatDateInput, formatTimeInput, getDeviceTimezone };

export function getPresetCalendarDate(daysFromToday: number): string {
  const date = new Date();
  date.setHours(9, 0, 0, 0);
  date.setDate(date.getDate() + daysFromToday);
  return formatDateInput(date.getTime());
}

function parseSingleCalendarDate(
  dateText: string,
  hours: number,
  minutes: number,
  seconds: number = 0,
  ms: number = 0
): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateText.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  const built = new Date(year, month - 1, day, hours, minutes, seconds, ms);
  if (
    built.getFullYear() !== year ||
    built.getMonth() !== month - 1 ||
    built.getDate() !== day
  ) {
    return null;
  }

  return built;
}

function parseClockTime(
  timeText: string
): { hours: number; minutes: number } | null {
  const match = /^(\d{2}):(\d{2})$/.exec(timeText.trim());
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;

  return { hours, minutes };
}

export function parseEventRangeInput(input: {
  allDay: boolean;
  startDateText: string;
  startTimeText: string;
  endDateText: string;
  endTimeText: string;
}):
  | { ok: true; startAt: number; endAt: number }
  | { ok: false; error: string } {
  const startCleanDate = input.startDateText.trim();
  const endCleanDate = input.endDateText.trim() || startCleanDate;

  if (!startCleanDate) {
    return { ok: false, error: 'Enter a start date (YYYY-MM-DD).' };
  }

  if (input.allDay) {
    const startDate = parseSingleCalendarDate(startCleanDate, 0, 0, 0, 0);
    if (!startDate) {
      return { ok: false, error: 'Start date must be valid YYYY-MM-DD.' };
    }

    const endDate = parseSingleCalendarDate(endCleanDate, 23, 59, 59, 999);
    if (!endDate) {
      return { ok: false, error: 'End date must be valid YYYY-MM-DD.' };
    }

    if (endDate.getTime() < startDate.getTime()) {
      return { ok: false, error: 'End date cannot be before start date.' };
    }

    return {
      ok: true,
      startAt: startDate.getTime(),
      endAt: endDate.getTime(),
    };
  }

  const startTime = parseClockTime(input.startTimeText);
  if (!startTime) {
    return { ok: false, error: 'Start time must use 24-hour HH:MM format.' };
  }

  const endTime = parseClockTime(input.endTimeText);
  if (!endTime) {
    return { ok: false, error: 'End time must use 24-hour HH:MM format.' };
  }

  const startDate = parseSingleCalendarDate(
    startCleanDate,
    startTime.hours,
    startTime.minutes
  );
  if (!startDate) {
    return { ok: false, error: 'Start date must be valid YYYY-MM-DD.' };
  }

  const endDate = parseSingleCalendarDate(
    endCleanDate,
    endTime.hours,
    endTime.minutes
  );
  if (!endDate) {
    return { ok: false, error: 'End date must be valid YYYY-MM-DD.' };
  }

  if (endDate.getTime() < startDate.getTime()) {
    return {
      ok: false,
      error: 'End date and time must be at or after the start time.',
    };
  }

  return {
    ok: true,
    startAt: startDate.getTime(),
    endAt: endDate.getTime(),
  };
}

export function computeEventReminderFireTime(
  startAt: number,
  allDay: boolean,
  offsetMinutes: number | null
): number | null {
  if (offsetMinutes === null) return null;

  if (allDay) {
    const morning = new Date(startAt);
    morning.setHours(9, 0, 0, 0);
    return morning.getTime() - offsetMinutes * 60_000;
  }

  return startAt - offsetMinutes * 60_000;
}

export function confirmEventDelete(eventTitle: string, onConfirm: () => void) {
  Alert.alert('Delete event?', `Move "${eventTitle}" to trash?`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}
