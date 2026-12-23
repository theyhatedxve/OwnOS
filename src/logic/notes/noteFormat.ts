export const MAX_NOTE_TITLE_LENGTH = 300;
export const MAX_NOTE_BODY_LENGTH = 200_000;

export type ShareableNote = {
  id: string;
  title: string;
  body: string;
  isPinned?: boolean;
  updatedAt?: number | null;
};

export function formatNoteTimestamp(timestampMs?: number | null): string {
  if (!timestampMs) return 'Not recorded';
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
  return `${datePart}, ${timePart}`;
}

export function getNoteSnippet(body: string, maxLength = 120): string {
  const cleaned = body
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+\.\s+)/, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/(\*\*|__|~~|\*|`)/g, '')
        .trim(),
    )
    .filter(Boolean)
    .join(' ');
  if (!cleaned) return 'No content yet.';
  return cleaned.length > maxLength ? `${cleaned.slice(0, maxLength)}…` : cleaned;
}

export function sortNotesByPriority<T extends ShareableNote>(notes: T[]): T[] {
  return [...notes].sort((a, b) => {
    const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
    if (pinDiff !== 0) return pinDiff;
    return (b.updatedAt ?? 0) - (a.updatedAt ?? 0);
  });
}

export function filterAndSortNotes<T extends ShareableNote>(
  notes: T[],
  options: {
    query: string;
    filter: string;
    isFavorite: (id: string) => boolean;
    getFolderId: (id: string) => string | undefined;
  }
): T[] {
  const needle = options.query.trim().toLowerCase();
  const filtered = notes.filter((note) => {
    if (options.filter === 'favorites' && !options.isFavorite(note.id)) {
      return false;
    }
    if (
      options.filter !== 'all' &&
      options.filter !== 'favorites' &&
      options.getFolderId(note.id) !== options.filter
    ) {
      return false;
    }
    if (!needle) return true;
    return `${note.title} ${note.body}`.toLowerCase().includes(needle);
  });

  return sortNotesByPriority(filtered);
}
