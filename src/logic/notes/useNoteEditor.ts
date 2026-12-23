import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { toggleFavorite } from '../favorites/favoritesRepository';
import type { FolderSummary } from '../folders/folderLogic';
import { listFolders } from '../folders/folderRepository';
import { createRecordId } from '../utils/id';
import {
  confirmNoteDelete,
  duplicateNote,
  getNoteById,
  moveNoteToFolder,
  saveNote,
  softDeleteNote,
} from './noteRepository';

export type NoteSaveStatus = 'new' | 'saving' | 'saved' | 'error';

export function formatNoteTimestamp(timestampMs: number): string {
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

const AUTOSAVE_DELAY_MS = 600;

function navigateBackToNotes() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/notes');
  }
}

export function useNoteEditor(routeNoteId?: string) {
  const isCreatingNew = !routeNoteId || routeNoteId === 'new';
  const [noteId] = useState<string>(() =>
    isCreatingNew ? createRecordId() : routeNoteId
  );

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [folderId, setFolderId] = useState<string | null>(null);
  const [folderName, setFolderName] = useState<string | null>(null);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [createdAt, setCreatedAt] = useState<number>(() => Date.now());
  const [lastEditedAt, setLastEditedAt] = useState<number>(() => Date.now());

  const [isLoading, setIsLoading] = useState(!isCreatingNew);
  const [notFound, setNotFound] = useState(false);
  const [hasSavedOnce, setHasSavedOnce] = useState(!isCreatingNew);
  const [saveStatus, setSaveStatus] = useState<NoteSaveStatus>(
    isCreatingNew ? 'new' : 'saved'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [lastSavedSnapshot, setLastSavedSnapshot] = useState({
    title: '',
    body: '',
    isPinned: false,
  });

  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      const foldersRes = await listFolders();
      if (isMounted && foldersRes.ok) {
        setFolders(foldersRes.data);
      }

      if (isCreatingNew) return;

      const result = await getNoteById(noteId);
      if (!isMounted) return;

      if (!result.ok) {
        setErrorMessage(result.error);
        setIsLoading(false);
        return;
      }

      if (!result.data) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }

      setTitle(result.data.title);
      setBody(result.data.body);
      setIsPinned(result.data.isPinned);
      setIsFavorite(result.data.isFavorite);
      setFolderId(result.data.folderId);
      setFolderName(result.data.folderName);
      setCreatedAt(result.data.createdAt);
      setLastEditedAt(result.data.lastEditedAt);
      setLastSavedSnapshot({
        title: result.data.title,
        body: result.data.body,
        isPinned: result.data.isPinned,
      });
      setSaveStatus('saved');
      setIsLoading(false);
    }

    void loadData();

    return () => {
      isMounted = false;
    };
  }, [isCreatingNew, noteId]);

  const isBlankUntouchedNewNote =
    !hasSavedOnce && !title.trim() && !body.trim();

  const hasUnsavedChanges =
    !isLoading &&
    !notFound &&
    !isBlankUntouchedNewNote &&
    (title !== lastSavedSnapshot.title ||
      body !== lastSavedSnapshot.body ||
      isPinned !== lastSavedSnapshot.isPinned);

  const persistCurrentDraft = useCallback(async (): Promise<boolean> => {
    if (isLoading || notFound || isBlankUntouchedNewNote) return true;

    setSaveStatus('saving');
    const result = await saveNote({
      id: noteId,
      title,
      body,
      isPinned,
    });

    if (!result.ok) {
      setSaveStatus('error');
      setErrorMessage(result.error);
      return false;
    }

    setErrorMessage(null);
    setHasSavedOnce(true);
    setLastEditedAt(result.data.lastEditedAt);
    setLastSavedSnapshot({ title, body, isPinned });
    setSaveStatus('saved');
    return true;
  }, [isBlankUntouchedNewNote, isLoading, isPinned, notFound, noteId, title, body]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const timer = setTimeout(() => {
      setSaveStatus('saving');
      void persistCurrentDraft();
    }, AUTOSAVE_DELAY_MS);

    return () => clearTimeout(timer);
  }, [hasUnsavedChanges, persistCurrentDraft]);

  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === 'background' || nextState === 'inactive') {
        void persistCurrentDraft();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppState);
    return () => subscription.remove();
  }, [hasUnsavedChanges, persistCurrentDraft]);

  async function handleBack() {
    if (hasUnsavedChanges) {
      await persistCurrentDraft();
    }
    navigateBackToNotes();
  }

  function handleTogglePin() {
    setIsPinned((current) => !current);
  }

  async function handleToggleFavorite() {
    if (!hasSavedOnce) {
      const okSave = await persistCurrentDraft();
      if (!okSave) return;
    }
    const res = await toggleFavorite('note', noteId);
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setIsFavorite(res.data);
  }

  async function handleMoveToFolder(nextFolderId: string | null) {
    if (!hasSavedOnce) {
      const okSave = await persistCurrentDraft();
      if (!okSave) return;
    }
    const res = await moveNoteToFolder(noteId, nextFolderId);
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setFolderId(nextFolderId);
    setFolderName(
      nextFolderId
        ? folders.find((f) => f.id === nextFolderId)?.name ?? null
        : null
    );
  }

  async function handleDuplicate() {
    if (!hasSavedOnce || hasUnsavedChanges) {
      const okSave = await persistCurrentDraft();
      if (!okSave) return;
    }
    const res = await duplicateNote(noteId);
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    router.replace(`/notes/${res.data.id}`);
  }

  function handleDelete() {
    if (!hasSavedOnce) {
      navigateBackToNotes();
      return;
    }

    confirmNoteDelete(title, async () => {
      const result = await softDeleteNote(noteId);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      navigateBackToNotes();
    });
  }

  const saveStatusLabel =
    saveStatus === 'saving'
      ? 'Saving…'
      : saveStatus === 'saved'
        ? 'Saved'
        : saveStatus === 'error'
          ? 'Save failed'
          : 'Draft';

  return {
    noteId,
    isCreatingNew,
    title,
    setTitle,
    body,
    setBody,
    isPinned,
    isFavorite,
    folderId,
    folderName,
    folders,
    createdAt,
    lastEditedAt,
    isLoading,
    notFound,
    hasSavedOnce,
    saveStatusLabel,
    errorMessage,
    handleBack,
    handleTogglePin,
    handleToggleFavorite,
    handleMoveToFolder,
    handleDuplicate,
    handleDelete,
    goBackToList: navigateBackToNotes,
  };
}
