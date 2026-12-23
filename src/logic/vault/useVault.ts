import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { toggleFavorite } from '../favorites/favoritesRepository';
import type { FolderSummary } from '../folders/folderLogic';
import { listFolders } from '../folders/folderRepository';
import { useVaultAccess } from './useVaultAccess';
import { useVaultEditor } from './useVaultEditor';
import {
  deleteVaultItem,
  listVaultItems,
  moveVaultItemToFolder,
  type VaultItemSummary,
} from './vaultRepository';

export type VaultViewMode = 'list' | 'grid';

export function useVault() {
  const focused = useIsFocused();
  const [items, setItems] = useState<VaultItemSummary[]>([]);
  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [viewMode, setViewMode] = useState<VaultViewMode>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [moveFolderItemId, setMoveFolderItemId] = useState<string | null>(null);

  const inFlight = useRef(false);

  const loadAll = useCallback(async () => {
    const [itemsRes, foldersRes] = await Promise.all([
      listVaultItems(),
      listFolders(),
    ]);
    if (!itemsRes.ok) {
      setError(itemsRes.error);
      return;
    }
    setItems(itemsRes.data);
    if (foldersRes.ok) {
      setFolders(foldersRes.data);
    }
  }, []);

  const { editVerifiedItem, ...editor } = useVaultEditor({
    focused, inFlight, setBusy, setError, setMessage, loadAll,
  });
  const access = useVaultAccess(focused, editVerifiedItem);
  const { previewItemId } = access;

  const reload = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await loadAll();
    } catch {
      setError('Could not load vault.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [loadAll]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (focused) {
        void reload();
      } else {
        setMoveFolderItemId(null);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [focused, reload]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      for (const tag of item.tags) set.add(tag);
    }
    return Array.from(set).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedTag && !item.tags.includes(selectedTag)) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.username?.toLowerCase().includes(q) ?? false) ||
        (item.url?.toLowerCase().includes(q) ?? false) ||
        (item.notes?.toLowerCase().includes(q) ?? false) ||
        item.tags.some((t) => t.includes(q))
      );
    });
  }, [items, searchQuery, selectedTag]);

  const previewItem = useMemo(
    () => items.find((item) => item.id === previewItemId) ?? null,
    [items, previewItemId]
  );

  const moveFolderItem = useMemo(
    () => items.find((item) => item.id === moveFolderItemId) ?? null,
    [items, moveFolderItemId]
  );

  function getFolderName(id: string | null): string {
    if (!id) return 'No folder';
    return folders.find((f) => f.id === id)?.name ?? 'No folder';
  }

  async function handleMoveToFolder(targetFolderId: string | null) {
    if (!moveFolderItemId || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const res = await moveVaultItemToFolder(moveFolderItemId, targetFolderId);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setMoveFolderItemId(null);
      setMessage(
        targetFolderId
          ? `Moved to ${getFolderName(targetFolderId)}.`
          : 'Removed from folder.'
      );
      await loadAll();
    } catch {
      setError('Could not move credential to folder.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function toggleVaultFavorite(id: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await toggleFavorite('vault_item', id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(result.data ? 'Added to Favorites.' : 'Removed from Favorites.');
      await loadAll();
    } catch {
      setError('Could not update favorite.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function removeItem(id: string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const result = await deleteVaultItem(id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      if (previewItemId === id) access.closePreview();
      setMessage('Credential deleted.');
      await loadAll();
    } catch {
      setError('Could not delete credential.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return {
    ...access,
    ...editor,
    items,
    filteredItems,
    folders,
    viewMode,
    setViewMode,
    searchQuery,
    setSearchQuery,
    selectedTag,
    setSelectedTag,
    allTags,
    busy,
    error,
    message,
    // Modals
    previewItem,
    moveFolderItem,
    setMoveFolderItemId,
    getFolderName,
    handleMoveToFolder,
    toggleVaultFavorite,
    removeItem,
  };
}

export function getInitial(title: string): string {
  const clean = title.trim();
  return clean ? clean[0].toUpperCase() : 'V';
}
