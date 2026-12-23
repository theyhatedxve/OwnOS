import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

import { toggleFavorite } from '../favorites/favoritesRepository';
import type { FolderSummary } from '../folders/folderLogic';
import { listFolders } from '../folders/folderRepository';
import {
  confirmNoteDelete,
  duplicateNote,
  listNotes,
  moveNoteToFolder,
  softDeleteNote,
  toggleNotePin,
  type NoteRecord,
} from './noteRepository';

export type NotesFolderFilter = 'all' | 'favorites' | string;

export function useNotesList() {
  const isFocused = useIsFocused();
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState<NotesFolderFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function refreshNotes(query: string = searchQuery) {
    const [notesRes, foldersRes] = await Promise.all([
      listNotes(query),
      listFolders(),
    ]);
    if (!notesRes.ok) {
      setErrorMessage(notesRes.error);
      setIsLoading(false);
      return;
    }

    setErrorMessage(null);
    setNotes(notesRes.data);
    if (foldersRes.ok) setFolders(foldersRes.data);
    setIsLoading(false);
  }

  useEffect(() => {
    if (!isFocused) return;

    let isMounted = true;

    async function load() {
      const [notesRes, foldersRes] = await Promise.all([
        listNotes(searchQuery),
        listFolders(),
      ]);
      if (!isMounted) return;

      if (!notesRes.ok) {
        setErrorMessage(notesRes.error);
      } else {
        setErrorMessage(null);
        setNotes(notesRes.data);
        if (foldersRes.ok) setFolders(foldersRes.data);
      }
      setIsLoading(false);
    }

    void load();

    return () => {
      isMounted = false;
    };
  }, [isFocused, searchQuery]);

  const filteredNotes = useMemo(() => {
    if (folderFilter === 'all') return notes;
    if (folderFilter === 'favorites') {
      return notes.filter((note) => note.isFavorite);
    }
    return notes.filter((note) => note.folderId === folderFilter);
  }, [notes, folderFilter]);

  function openNewNote() {
    router.push('/notes/new');
  }

  function openNote(noteId: string) {
    router.push(`/notes/${noteId}`);
  }

  async function handleTogglePin(note: NoteRecord) {
    const result = await toggleNotePin(note.id, !note.isPinned);
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }
    await refreshNotes();
  }

  async function handleToggleFavorite(note: NoteRecord) {
    const result = await toggleFavorite('note', note.id);
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }
    await refreshNotes();
  }

  async function handleDuplicateNote(note: NoteRecord) {
    const result = await duplicateNote(note.id);
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }
    await refreshNotes();
  }

  async function handleMoveToFolder(noteId: string, folderId: string | null) {
    const result = await moveNoteToFolder(noteId, folderId);
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }
    await refreshNotes();
  }

  function handleRequestDelete(note: NoteRecord) {
    confirmNoteDelete(note.title, async () => {
      const result = await softDeleteNote(note.id);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      await refreshNotes();
    });
  }

  return {
    notes: filteredNotes,
    totalNotesCount: notes.length,
    folders,
    folderFilter,
    setFolderFilter,
    searchQuery,
    setSearchQuery,
    clearSearch: () => setSearchQuery(''),
    isLoading,
    errorMessage,
    openNewNote,
    openNote,
    handleTogglePin,
    handleToggleFavorite,
    handleDuplicateNote,
    handleMoveToFolder,
    handleRequestDelete,
  };
}
