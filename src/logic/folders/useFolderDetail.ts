import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { createRecordId } from '../utils/id';
import {
  confirmFolderDelete,
  getEligibleParentFolders,
  getRecordRoute,
  MAX_FOLDER_NAME_LENGTH,
  type FolderItemRecord,
  type FolderSummary,
  type OrganizableRecordType,
  type PickableRecord,
} from './folderLogic';
import {
  addRecordToFolder,
  getFolderById,
  listFolderItems,
  listFolders,
  listPickableRecords,
  removeRecordFromFolder,
  saveFolder,
  softDeleteFolder,
} from './folderRepository';

function navigateBackToFolders() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/folders');
  }
}

export function useFolderDetail(routeFolderId?: string) {
  const isCreatingNew = !routeFolderId || routeFolderId === 'new';
  const [folderId] = useState<string>(() =>
    isCreatingNew ? createRecordId() : routeFolderId
  );

  const isFocused = useIsFocused();

  const [name, setName] = useState('');
  const [parentFolderId, setParentFolderId] = useState<string | null>(null);
  const [allFolders, setAllFolders] = useState<FolderSummary[]>([]);
  const [items, setItems] = useState<FolderItemRecord[]>([]);
  const [pickableRecords, setPickableRecords] = useState<PickableRecord[]>([]);

  const [showPicker, setShowPicker] = useState(false);
  const [pickerTypeFilter, setPickerTypeFilter] = useState<
    'all' | OrganizableRecordType
  >('all');

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reloadFolderState = useCallback(async () => {
    const foldersResult = await listFolders();
    if (foldersResult.ok) {
      setAllFolders(foldersResult.data);
    }

    if (isCreatingNew) {
      setIsLoading(false);
      return;
    }

    const folderResult = await getFolderById(folderId);
    if (!folderResult.ok) {
      setErrorMessage(folderResult.error);
      setIsLoading(false);
      return;
    }

    if (!folderResult.data) {
      setNotFound(true);
      setIsLoading(false);
      return;
    }

    setName(folderResult.data.name);
    setParentFolderId(folderResult.data.parentFolderId);

    const [itemsResult, pickableResult] = await Promise.all([
      listFolderItems(folderId),
      listPickableRecords(),
    ]);

    if (itemsResult.ok) setItems(itemsResult.data);
    if (pickableResult.ok) setPickableRecords(pickableResult.data);

    setErrorMessage(null);
    setIsLoading(false);
  }, [folderId, isCreatingNew]);

  useEffect(() => {
    if (!isFocused) return;
    const t = setTimeout(() => {
      void reloadFolderState();
    }, 0);
    return () => clearTimeout(t);
  }, [isFocused, reloadFolderState]);

  async function handleSaveFolder() {
    if (isSaving) return;
    setErrorMessage(null);

    const cleanName = name.trim();
    if (!cleanName || cleanName.length > MAX_FOLDER_NAME_LENGTH) {
      setErrorMessage(
        `Enter a folder name (1–${MAX_FOLDER_NAME_LENGTH} characters).`
      );
      return;
    }

    setIsSaving(true);
    const result = await saveFolder({
      id: folderId,
      name: cleanName,
      parentFolderId,
    });
    setIsSaving(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    if (isCreatingNew) {
      navigateBackToFolders();
      return;
    }

    await reloadFolderState();
  }

  function handleDeleteFolder() {
    if (isCreatingNew) {
      navigateBackToFolders();
      return;
    }

    confirmFolderDelete(name.trim() || 'this folder', async () => {
      const result = await softDeleteFolder(folderId);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      navigateBackToFolders();
    });
  }

  async function handleAddMember(record: PickableRecord) {
    const result = await addRecordToFolder(
      folderId,
      record.targetType,
      record.targetId
    );
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }
    await reloadFolderState();
  }

  async function handleRemoveMember(item: FolderItemRecord) {
    const result = await removeRecordFromFolder(
      folderId,
      item.targetType,
      item.targetId
    );
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }
    await reloadFolderState();
  }

  function openMemberRecord(item: FolderItemRecord) {
    router.push(getRecordRoute(item.targetType, item.targetId));
  }

  function openChildFolder(childId: string) {
    router.push(`/folders/${childId}`);
  }

  const eligibleParents = getEligibleParentFolders(folderId, allFolders);
  const childFolders = allFolders.filter(
    (folder) => folder.parentFolderId === folderId
  );

  const memberKeys = new Set(
    items.map((item) => `${item.targetType}:${item.targetId}`)
  );

  const availableToPick = pickableRecords.filter((record) => {
    if (memberKeys.has(`${record.targetType}:${record.targetId}`)) {
      return false;
    }
    if (pickerTypeFilter === 'all') return true;
    return record.targetType === pickerTypeFilter;
  });

  return {
    isCreatingNew,
    name,
    setName,
    parentFolderId,
    setParentFolderId,
    eligibleParents,
    childFolders,
    items,
    availableToPick,
    showPicker,
    setShowPicker,
    pickerTypeFilter,
    setPickerTypeFilter,
    isLoading,
    isSaving,
    notFound,
    errorMessage,
    handleSaveFolder,
    handleDeleteFolder,
    handleAddMember,
    handleRemoveMember,
    openMemberRecord,
    openChildFolder,
    goBackToList: navigateBackToFolders,
  };
}
