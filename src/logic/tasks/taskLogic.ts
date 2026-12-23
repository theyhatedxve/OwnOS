import { Alert } from 'react-native';

export const MAX_TASK_TITLE_LENGTH = 200;
export const MAX_TASK_DESCRIPTION_LENGTH = 2_000;
export const MAX_CHECKLIST_LABEL_LENGTH = 200;

export type TaskStatus = 'open' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskSortBy = 'due_date' | 'priority';

export type TaskChecklistItem = {
  id: string;
  label: string;
  isDone: boolean;
  sortOrder: number;
};

export type TaskSummary = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  tags: string[];
  dueAt: number | null;
  dueTimezone: string | null;
  completedAt: number | null;
  checklistTotal: number;
  checklistDone: number;
  createdAt: number;
  updatedAt: number;
};

export type TaskDetail = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  tags: string[];
  dueAt: number | null;
  dueTimezone: string | null;
  completedAt: number | null;
  checklist: TaskChecklistItem[];
  reminderEnabled: boolean;
};

export function priorityToInt(priority: TaskPriority): number {
  if (priority === 'high') return 2;
  if (priority === 'medium') return 1;
  return 0;
}

export function intToPriority(value: number | null | undefined): TaskPriority {
  if (value === 2) return 'high';
  if (value === 1) return 'medium';
  return 'low';
}

export function getPriorityLabel(priority: TaskPriority): string {
  if (priority === 'high') return 'High';
  if (priority === 'medium') return 'Medium';
  return 'Low';
}

const TAGS_MARKER_REGEX = /\n?<!--tags:([^>]*)-->$/;

export function parseTagsCsv(raw: string): string[] {
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim().replace(/^#/, '').toLowerCase();
    if (clean && !result.includes(clean)) {
      result.push(clean);
    }
    if (result.length >= 5) break;
  }
  return result;
}

export function encodeDescriptionWithTags(
  description: string,
  tags: string[]
): string {
  const cleanDesc = description.replace(TAGS_MARKER_REGEX, '').trim();
  const cleanTags = parseTagsCsv(tags.join(','));
  if (cleanTags.length === 0) return cleanDesc;
  const suffix = `<!--tags:${cleanTags.join(',')}-->`;
  return cleanDesc ? `${cleanDesc}\n${suffix}` : suffix;
}

export function decodeDescriptionWithTags(raw: string | null): {
  description: string;
  tags: string[];
} {
  if (!raw) return { description: '', tags: [] };
  const match = TAGS_MARKER_REGEX.exec(raw);
  if (!match) return { description: raw, tags: [] };
  const tags = parseTagsCsv(match[1]);
  const description = raw.slice(0, match.index).trim();
  return { description, tags };
}

export function getDeviceTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export function getStatusLabel(status: TaskStatus): string {
  if (status === 'in_progress') return 'In Progress';
  if (status === 'done') return 'Completed';
  return 'To Do';
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatDateInput(timestampMs: number): string {
  const date = new Date(timestampMs);
  const year = date.getFullYear();
  const month = padTwo(date.getMonth() + 1);
  const day = padTwo(date.getDate());
  return `${year}-${month}-${day}`;
}

export function formatTimeInput(timestampMs: number): string {
  const date = new Date(timestampMs);
  return `${padTwo(date.getHours())}:${padTwo(date.getMinutes())}`;
}

export function getPresetDateString(daysFromToday: number): string {
  const date = new Date();
  date.setHours(9, 0, 0, 0);
  date.setDate(date.getDate() + daysFromToday);
  return formatDateInput(date.getTime());
}

export function parseDueDateTimeInput(
  dateText: string,
  timeText: string
): { ok: true; dueAt: number | null } | { ok: false; error: string } {
  const cleanDate = dateText.trim();
  const cleanTime = timeText.trim();

  if (!cleanDate && !cleanTime) {
    return { ok: true, dueAt: null };
  }

  if (!cleanDate && cleanTime) {
    return { ok: false, error: 'Enter a due date (YYYY-MM-DD) for the time.' };
  }

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanDate);
  if (!dateMatch) {
    return { ok: false, error: 'Use YYYY-MM-DD format for due date.' };
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);

  let hours = 9;
  let minutes = 0;

  if (cleanTime) {
    const timeMatch = /^(\d{2}):(\d{2})$/.exec(cleanTime);
    if (!timeMatch) {
      return { ok: false, error: 'Use HH:MM (24-hour) format for due time.' };
    }
    hours = Number(timeMatch[1]);
    minutes = Number(timeMatch[2]);

    if (hours > 23 || minutes > 59) {
      return { ok: false, error: 'Due time must be between 00:00 and 23:59.' };
    }
  }

  const built = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (
    built.getFullYear() !== year ||
    built.getMonth() !== month - 1 ||
    built.getDate() !== day
  ) {
    return { ok: false, error: 'Enter a valid calendar date.' };
  }

  return { ok: true, dueAt: built.getTime() };
}

export function formatDueBadge(dueAt: number | null): string | null {
  if (dueAt === null) return null;
  const date = new Date(dueAt);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatCompletedTimestamp(timestampMs: number | null): string {
  if (timestampMs === null) return 'Completed';
  const d = new Date(timestampMs);
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `Completed ${datePart}, ${timePart}`;
}

export function isTaskOverdue(
  status: TaskStatus,
  dueAt: number | null,
  now: number = Date.now()
): boolean {
  return status !== 'done' && dueAt !== null && dueAt < now;
}

export function confirmTaskDelete(taskTitle: string, onConfirm: () => void) {
  Alert.alert('Delete task?', `Move "${taskTitle}" to trash?`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onConfirm },
  ]);
}
