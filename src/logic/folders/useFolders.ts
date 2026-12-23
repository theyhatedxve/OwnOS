import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { toggleFavorite } from '../favorites/favoritesRepository';
import { createRecordId } from '../utils/id';
import { listVaultItems } from '../vault/vaultRepository';
import {
  confirmFolderDelete,
  DEFAULT_FOLDER_COLOR,
  getRecordRoute,
  type FolderScope,
  type FolderSummary,
  type PickableRecord,
} from './folderLogic';
import {
  listFolders,
  listTopLevelUnfiledItems,
  renameFolder,
  saveFolder,
  softDeleteFolder,
  updateFolderColor,
} from './folderRepository';

export type FolderViewMode = 'grid' | 'list';

export function useFolders() {
  const isFocused = useIsFocused();
  const [allFolders, setAllFolders] = useState<FolderSummary[]>([]);
  const [vaultCountsByFolder, setVaultCountsByFolder] = useState<
    Record<string, number>
  >({});
  const [topLevelItems, setTopLevelItems] = useState<PickableRecord[]>([]);
  const [activeScope, setActiveScope] = useState<FolderScope>('passwords');
  const [viewMode, setViewMode] = useState<FolderViewMode>('grid');
  const [sortAsc, setSortAsc] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Modals
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState(DEFAULT_FOLDER_COLOR);
  const [modalError, setModalError] = useState<string | null>(null);

  const [menuFolder, setMenuFolder] = useState<FolderSummary | null>(null);
  const [renameTarget, setRenameTarget] = useState<FolderSummary | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [colorTarget, setColorTarget] = useState<FolderSummary | null>(null);

  const refreshFolders = useCallback(async () => {
    const [foldersRes, unfiledRes, vaultRes] = await Promise.all([
      listFolders(),
      listTopLevelUnfiledItems(),
      listVaultItems(),
    ]);

    if (!foldersRes.ok) {
      setErrorMessage(foldersRes.error);
      setIsLoading(false);
      return;
    }

    const vCounts: Record<string, number> = {};
    if (vaultRes.ok) {
      for (const item of vaultRes.data) {
        if (item.folderId) {
          vCounts[item.folderId] = (vCounts[item.folderId] ?? 0) + 1;
        }
      }
    }

    setErrorMessage(null);
    setAllFolders(foldersRes.data);
    setVaultCountsByFolder(vCounts);
    setTopLevelItems(unfiledRes.ok ? unfiledRes.data : []);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isFocused) return;
    const t = setTimeout(() => {
      void refreshFolders();
    }, 0);
    return () => clearTimeout(t);
  }, [isFocused, refreshFolders]);

  const folders = useMemo(() => {
    const scoped = allFolders
      .filter((f) => f.scope === activeScope)
      .map((f) =>
        f.scope === 'passwords'
          ? { ...f, itemCount: vaultCountsByFolder[f.id] ?? 0 }
          : f
      );

    return scoped.sort((a, b) => {
      const cmp = a.name.localeCompare(b.name, undefined, {
        sensitivity: 'base',
      });
      return sortAsc ? cmp : -cmp;
    });
  }, [allFolders, activeScope, vaultCountsByFolder, sortAsc]);

  function openNewFolderModal() {
    setNewFolderName('');
    setNewFolderColor(DEFAULT_FOLDER_COLOR);
    setModalError(null);
    setCreateModalOpen(true);
  }

  async function handleCreateFolder() {
    if (isSaving) return;
    const clean = newFolderName.trim();
    if (!clean) {
      setModalError('Enter a folder name.');
      return;
    }
    setIsSaving(true);
    setModalError(null);
    const res = await saveFolder({
      id: createRecordId(),
      name: clean,
      parentFolderId: null,
      scope: activeScope,
      colorHex: newFolderColor,
    });
    setIsSaving(false);

    if (!res.ok) {
      setModalError(res.error);
      return;
    }
    setCreateModalOpen(false);
    await refreshFolders();
  }

  function openRenameModal(folder: FolderSummary) {
    setMenuFolder(null);
    setRenameTarget(folder);
    setRenameDraft(folder.name);
    setModalError(null);
  }

  async function handleRenameSubmit() {
    if (!renameTarget || isSaving) return;
    const clean = renameDraft.trim();
    if (!clean) {
      setModalError('Folder name cannot be empty.');
      return;
    }
    setIsSaving(true);
    setModalError(null);
    const res = await renameFolder(renameTarget.id, clean);
    setIsSaving(false);
    if (!res.ok) {
      setModalError(res.error);
      return;
    }
    setRenameTarget(null);
    await refreshFolders();
  }

  function openColorModal(folder: FolderSummary) {
    setMenuFolder(null);
    setColorTarget(folder);
  }

  async function handleSelectColor(hex: string) {
    if (!colorTarget) return;
    const res = await updateFolderColor(colorTarget.id, colorTarget.scope, hex);
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    setColorTarget(null);
    await refreshFolders();
  }

  async function handleToggleFavorite(folder: FolderSummary) {
    setMenuFolder(null);
    const res = await toggleFavorite('folder', folder.id);
    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }
    await refreshFolders();
  }

  function handleRequestDelete(folder: FolderSummary) {
    setMenuFolder(null);
    confirmFolderDelete(folder.name, async () => {
      const result = await softDeleteFolder(folder.id);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      await refreshFolders();
    });
  }

  function openFolder(folder: FolderSummary) {
    if (folder.scope === 'passwords') {
      router.push('/vault');
      return;
    }
    router.push(`/folders/${folder.id}`);
  }

  function openTopLevelItem(item: PickableRecord) {
    router.push(getRecordRoute(item.targetType, item.targetId));
  }

  return {
    folders,
    topLevelItems,
    activeScope,
    setActiveScope,
    viewMode,
    setViewMode,
    sortAsc,
    toggleSort: () => setSortAsc((prev) => !prev),
    isLoading,
    isSaving,
    errorMessage,
    createModalOpen,
    setCreateModalOpen,
    newFolderName,
    setNewFolderName,
    newFolderColor,
    setNewFolderColor,
    modalError,
    openNewFolderModal,
    handleCreateFolder,
    menuFolder,
    setMenuFolder,
    renameTarget,
    setRenameTarget,
    renameDraft,
    setRenameDraft,
    openRenameModal,
    handleRenameSubmit,
    colorTarget,
    setColorTarget,
    openColorModal,
    handleSelectColor,
    handleToggleFavorite,
    handleRequestDelete,
    openFolder,
    openTopLevelItem,
  };
}
