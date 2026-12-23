import type { Href } from 'expo-router';
import { Alert } from 'react-native';

export const MAX_FOLDER_NAME_LENGTH = 120;

export type OrganizableRecordType = 'note' | 'task' | 'calendar_event';
export type FolderScope = 'passwords' | 'notes';

export const DEFAULT_FOLDER_COLOR = '#7525D8';

export const FOLDER_COLOR_PALETTE = [
  '#8D6E63', '#C96A5B', '#F44336', '#F45D48', '#F26B3A', '#F59E0B', '#FCD34D', '#FBBF24',
  '#3B82F6', '#7DD3FC', '#67E8F9', '#6EE7B7', '#22C55E', '#15803D', '#65A30D', '#A3E635',
  '#3F3F46', '#BDB4B8', '#C4A4A7', '#F472B6', '#C084FC', '#9333EA', '#818CF8', '#7525D8',
] as const;

export function encodeFolderColorToken(
  scope: FolderScope,
  colorHex: string
): string {
  const cleanHex = colorHex.trim() || DEFAULT_FOLDER_COLOR;
  return `${scope}:${cleanHex}`;
}

export function decodeFolderColorToken(raw: string | null | undefined): {
  scope: FolderScope;
  colorHex: string;
} {
  if (!raw) {
    return { scope: 'notes', colorHex: DEFAULT_FOLDER_COLOR };
  }
  const idx = raw.indexOf(':');
  if (idx !== -1) {
    const scopePart = raw.slice(0, idx);
    const hexPart = raw.slice(idx + 1).trim() || DEFAULT_FOLDER_COLOR;
    return {
      scope: scopePart === 'passwords' ? 'passwords' : 'notes',
      colorHex: hexPart,
    };
  }
  return {
    scope: 'notes',
    colorHex: raw.startsWith('#') ? raw : DEFAULT_FOLDER_COLOR,
  };
}

export type FolderSummary = {
  id: string;
  name: string;
  parentFolderId: string | null;
  parentFolderName: string | null;
  scope: FolderScope;
  colorHex: string;
  isFavorite: boolean;
  itemCount: number;
  childFolderCount: number;
  createdAt: number;
  updatedAt: number;
};

export type FolderItemRecord = {
  membershipId: string;
  targetType: OrganizableRecordType;
  targetId: string;
  title: string;
};

export type LinkedRecordItem = {
  linkId: string;
  targetType: OrganizableRecordType;
  targetId: string;
  title: string;
  relation: string;
};

export type PickableRecord = {
  targetType: OrganizableRecordType;
  targetId: string;
  title: string;
};

export function wouldCreateFolderCycle(
  folderId: string,
  candidateParentId: string | null,
  allFolders: { id: string; parentFolderId: string | null }[]
): boolean {
  if (!candidateParentId) return false;
  if (candidateParentId === folderId) return true;

  const parentById = new Map<string, string | null>();
  for (const folder of allFolders) {
    parentById.set(folder.id, folder.parentFolderId);
  }

  const visited = new Set<string>();
  let cursor: string | null = candidateParentId;

  while (cursor) {
    if (cursor === folderId) return true;
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = parentById.get(cursor) ?? null;
  }

  return false;
}

export function getEligibleParentFolders(
  folderId: string,
  allFolders: FolderSummary[]
): FolderSummary[] {
  return allFolders.filter(
    (candidate) =>
      candidate.id !== folderId &&
      !wouldCreateFolderCycle(folderId, candidate.id, allFolders)
  );
}

export function getRecordTypeLabel(type: OrganizableRecordType): string {
  if (type === 'note') return 'Note';
  if (type === 'task') return 'Task';
  return 'Event';
}

export function getRecordRoute(
  type: OrganizableRecordType,
  id: string
): Href {
  if (type === 'note') return `/notes/${id}`;
  if (type === 'task') return `/tasks/${id}`;
  return `/calendar/${id}`;
}

export function normalizeLinkEndpoints(
  aType: OrganizableRecordType,
  aId: string,
  bType: OrganizableRecordType,
  bId: string
): {
  sourceType: OrganizableRecordType;
  sourceId: string;
  targetType: OrganizableRecordType;
  targetId: string;
} {
  const keyA = `${aType}:${aId}`;
  const keyB = `${bType}:${bId}`;

  if (keyA <= keyB) {
    return {
      sourceType: aType,
      sourceId: aId,
      targetType: bType,
      targetId: bId,
    };
  }

  return {
    sourceType: bType,
    sourceId: bId,
    targetType: aType,
    targetId: aId,
  };
}

export function confirmFolderDelete(folderName: string, onConfirm: () => void) {
  Alert.alert(
    'Delete folder?',
    `Delete "${folderName}"? Notes, tasks, and calendar events inside will stay safe.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete Folder', style: 'destructive', onPress: onConfirm },
    ]
  );
}
