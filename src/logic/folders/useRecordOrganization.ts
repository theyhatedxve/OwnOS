import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import {
  getRecordRoute,
  type FolderSummary,
  type LinkedRecordItem,
  type OrganizableRecordType,
  type PickableRecord,
} from './folderLogic';
import {
  addRecordToFolder,
  createRecordLink,
  deleteRecordLink,
  listFolders,
  listLinkedRecords,
  listPickableRecords,
  listRecordFolderIds,
  removeRecordFromFolder,
} from './folderRepository';

export function useRecordOrganization(
  recordType: OrganizableRecordType,
  recordId: string,
  enabled: boolean
) {
  const isFocused = useIsFocused();

  const [folders, setFolders] = useState<FolderSummary[]>([]);
  const [assignedFolderIds, setAssignedFolderIds] = useState<string[]>([]);
  const [linkedRecords, setLinkedRecords] = useState<LinkedRecordItem[]>([]);
  const [pickableRecords, setPickableRecords] = useState<PickableRecord[]>([]);
  const [showLinkPicker, setShowLinkPicker] = useState(false);

  const refreshOrganization = useCallback(async () => {
    if (!enabled || !recordId) return;

    const [foldersRes, assignedRes, linksRes, pickableRes] = await Promise.all([
      listFolders(),
      listRecordFolderIds(recordType, recordId),
      listLinkedRecords(recordType, recordId),
      listPickableRecords(),
    ]);

    if (foldersRes.ok) setFolders(foldersRes.data);
    if (assignedRes.ok) setAssignedFolderIds(assignedRes.data);
    if (linksRes.ok) setLinkedRecords(linksRes.data);
    if (pickableRes.ok) setPickableRecords(pickableRes.data);
  }, [enabled, recordId, recordType]);

  useEffect(() => {
    if (!enabled || !isFocused) return;
    const t = setTimeout(() => {
      void refreshOrganization();
    }, 0);
    return () => clearTimeout(t);
  }, [enabled, isFocused, refreshOrganization]);

  async function handleToggleFolder(folderId: string) {
    const isAssigned = assignedFolderIds.includes(folderId);
    if (isAssigned) {
      await removeRecordFromFolder(folderId, recordType, recordId);
    } else {
      await addRecordToFolder(folderId, recordType, recordId);
    }
    await refreshOrganization();
  }

  async function handleAddLink(target: PickableRecord) {
    await createRecordLink(
      recordType,
      recordId,
      target.targetType,
      target.targetId
    );
    setShowLinkPicker(false);
    await refreshOrganization();
  }

  async function handleRemoveLink(linkId: string) {
    await deleteRecordLink(linkId);
    await refreshOrganization();
  }

  function openLinkedRecord(item: LinkedRecordItem) {
    router.push(getRecordRoute(item.targetType, item.targetId));
  }

  const linkedKeys = new Set(
    linkedRecords.map((item) => `${item.targetType}:${item.targetId}`)
  );

  const linkCandidates = pickableRecords.filter((candidate) => {
    if (
      candidate.targetType === recordType &&
      candidate.targetId === recordId
    ) {
      return false;
    }
    return !linkedKeys.has(`${candidate.targetType}:${candidate.targetId}`);
  });

  return {
    folders,
    assignedFolderIds,
    linkedRecords,
    linkCandidates,
    showLinkPicker,
    setShowLinkPicker,
    handleToggleFolder,
    handleAddLink,
    handleRemoveLink,
    openLinkedRecord,
  };
}
