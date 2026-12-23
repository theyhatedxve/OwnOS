export type WorldClockCity = {
  id: string;
  city: string;
  timeZone: string;
  isLocal?: boolean;
};

export const DEFAULT_WORLD_CLOCKS: WorldClockCity[] = [
  { id: 'manila', city: 'Manila', timeZone: 'Asia/Manila', isLocal: true },
  { id: 'sydney', city: 'Sydney', timeZone: 'Australia/Sydney' },
  { id: 'los_angeles', city: 'Los Angeles', timeZone: 'America/Los_Angeles' },
];

export const EXTRA_WORLD_CLOCKS: WorldClockCity[] = [
  { id: 'tokyo', city: 'Tokyo', timeZone: 'Asia/Tokyo' },
  { id: 'singapore', city: 'Singapore', timeZone: 'Asia/Singapore' },
  { id: 'london', city: 'London', timeZone: 'Europe/London' },
  { id: 'new_york', city: 'New York', timeZone: 'America/New_York' },
  { id: 'dubai', city: 'Dubai', timeZone: 'Asia/Dubai' },
  { id: 'seoul', city: 'Seoul', timeZone: 'Asia/Seoul' },
  { id: 'paris', city: 'Paris', timeZone: 'Europe/Paris' },
];

export type FormattedClockReading = {
  id: string;
  city: string;
  isLocal: boolean;
  timeText: string;
  dateText: string;
};

export function formatWorldClockReading(
  city: WorldClockCity,
  now: Date
): FormattedClockReading {
  try {
    const timeText = now.toLocaleTimeString('en-US', {
      timeZone: city.timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
    const dateText = now.toLocaleDateString('en-US', {
      timeZone: city.timeZone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    return {
      id: city.id,
      city: city.city,
      isLocal: Boolean(city.isLocal),
      timeText,
      dateText,
    };
  } catch {
    return {
      id: city.id,
      city: city.city,
      isLocal: Boolean(city.isLocal),
      timeText: now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }),
      dateText: now.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
    };
  }
}
