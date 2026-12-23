import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import type { FolderSummary } from '../folders/folderLogic';
import {
  listFolders,
  renameFolder,
  updateFolderColor,
} from '../folders/folderRepository';
import { listNotes, type NoteRecord } from '../notes/noteRepository';
import { listVaultItems, type VaultItemSummary } from '../vault/vaultRepository';
import {
  toggleFavorite,
  type FavoriteTargetType,
} from './favoritesRepository';

export type FavoriteCategory = 'folders' | 'passwords' | 'notes';
export type FavoriteViewMode = 'grid' | 'list';

export function useFavorites() {
  const focused = useIsFocused();
  const [category, setCategory] = useState<FavoriteCategory>('folders');
  const [viewMode, setViewMode] = useState<FavoriteViewMode>('grid');
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [favoriteFolders, setFavoriteFolders] = useState<FolderSummary[]>([]);
  const [favoritePasswords, setFavoritePasswords] = useState<
    VaultItemSummary[]
  >([]);
  const [favoriteNotes, setFavoriteNotes] = useState<NoteRecord[]>([]);

  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Manage Modals
  const [menuFolder, setMenuFolder] = useState<FolderSummary | null>(null);
  const [menuPassword, setMenuPassword] = useState<VaultItemSummary | null>(
    null
  );
  const [menuNote, setMenuNote] = useState<NoteRecord | null>(null);

  const [renameTarget, setRenameTarget] = useState<FolderSummary | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [colorTarget, setColorTarget] = useState<FolderSummary | null>(null);

  const reload = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const [foldersRes, vaultRes, notesRes] = await Promise.all([
        listFolders(),
        listVaultItems(),
        listNotes(),
      ]);

      const vaultCounts: Record<string, number> = {};
      if (vaultRes.ok) {
        for (const item of vaultRes.data) {
          if (item.folderId) {
            vaultCounts[item.folderId] = (vaultCounts[item.folderId] ?? 0) + 1;
          }
        }
        setFavoritePasswords(vaultRes.data.filter((v) => v.isFavorite));
      }

      if (foldersRes.ok) {
        const starred = foldersRes.data
          .filter((f) => f.isFavorite)
          .map((f) =>
            f.scope === 'passwords'
              ? { ...f, itemCount: vaultCounts[f.id] ?? 0 }
              : f
          );
        setFavoriteFolders(starred);
      } else {
        setError(foldersRes.error);
      }

      if (notesRes.ok) {
        setFavoriteNotes(notesRes.data.filter((n) => n.isFavorite));
      }
    } catch {
      setError('Could not load favorites.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!focused) return;
    const t = setTimeout(() => {
      void reload();
    }, 0);
    return () => clearTimeout(t);
  }, [focused, reload]);

  async function removeFavorite(
    targetType: FavoriteTargetType,
    targetId: string
  ) {
    setMenuFolder(null);
    setMenuPassword(null);
    setMenuNote(null);
    const res = await toggleFavorite(targetType, targetId);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    await reload();
  }

  function openRenameFolder(folder: FolderSummary) {
    setMenuFolder(null);
    setRenameTarget(folder);
    setRenameDraft(folder.name);
  }

  async function saveRenameFolder() {
    if (!renameTarget) return;
    const clean = renameDraft.trim();
    if (!clean) return;
    const res = await renameFolder(renameTarget.id, clean);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setRenameTarget(null);
    await reload();
  }

  function openColorFolder(folder: FolderSummary) {
    setMenuFolder(null);
    setColorTarget(folder);
  }

  async function saveFolderColor(hex: string) {
    if (!colorTarget) return;
    const res = await updateFolderColor(colorTarget.id, colorTarget.scope, hex);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setColorTarget(null);
    await reload();
  }

  function openFolder(folder: FolderSummary) {
    setMenuFolder(null);
    if (folder.scope === 'passwords') {
      router.push('/vault');
      return;
    }
    router.push(`/folders/${folder.id}`);
  }

  function openPassword() {
    setMenuPassword(null);
    router.push('/vault');
  }

  function openNote(noteId: string) {
    setMenuNote(null);
    router.push(`/notes/${noteId}`);
  }

  return {
    category,
    setCategory,
    viewMode,
    setViewMode,
    dropdownOpen,
    setDropdownOpen,
    favoriteFolders,
    favoritePasswords,
    favoriteNotes,
    busy,
    error,
    menuFolder,
    setMenuFolder,
    menuPassword,
    setMenuPassword,
    menuNote,
    setMenuNote,
    renameTarget,
    setRenameTarget,
    renameDraft,
    setRenameDraft,
    openRenameFolder,
    saveRenameFolder,
    colorTarget,
    setColorTarget,
    openColorFolder,
    saveFolderColor,
    removeFavorite,
    openFolder,
    openPassword,
    openNote,
    goBack: () => {
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)');
    },
  };
}
