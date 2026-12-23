import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { generateSecurePassword } from './passwordGenerator';
import type { VaultItemType } from './vaultCrypto';
import { createVaultItem, updateVaultItem, type VaultItemDetail } from './vaultRepository';

function parseTagsInput(raw: string): string[] {
  return raw
    .split(',')
    .map((t) => t.trim().replace(/^#/, '').toLowerCase())
    .filter(Boolean)
    .slice(0, 5);
}

type EditorOptions = {
  focused: boolean;
  inFlight: { current: boolean };
  setBusy: (busy: boolean) => void;
  setError: (error: string) => void;
  setMessage: (message: string) => void;
  loadAll: () => Promise<void>;
};

export function useVaultEditor(options: EditorOptions) {
  const { focused, inFlight: inFlightRef, setBusy, setError, setMessage, loadAll } = options;
  const { generatedPassword } = useLocalSearchParams<{
    generatedPassword?: string;
  }>();
  const consumedGenRef = useRef<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  // Add / Edit credential form state
  const [itemType, setItemType] = useState<VaultItemType>('login');
  const [title, setTitle] = useState('');
  const [username, setUsername] = useState('');
  const [secret, setSecret] = useState('');
  const [website, setWebsite] = useState('');
  const [folderId, setFolderId] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');

  function openNewModal() {
    setError('');
    setEditingId(null);
    setItemType('login');
    setTitle('');
    setUsername('');
    setSecret('');
    setWebsite('');
    setFolderId(null);
    setIsFavorite(false);
    setNotes('');
    setTagsText('');
    setEditorOpen(true);
  }

  function editVerifiedItem(item: VaultItemDetail) {
    setEditingId(item.id);
    setItemType(item.itemType);
    setTitle(item.title);
    setUsername(item.payload.username ?? '');
    setSecret(item.payload.secret);
    setWebsite(item.payload.url ?? '');
    setFolderId(item.folderId);
    setIsFavorite(item.isFavorite);
    setNotes(item.payload.notes ?? '');
    setTagsText(item.tags.join(', '));
    setEditorOpen(true);
  }

  function closeEditorModal() {
    setEditorOpen(false);
    setEditingId(null);
    setSecret('');
  }

  useEffect(() => {
    if (focused) return closeEditorModal;
  }, [focused]);

  useEffect(() => {
    if (
      focused &&
      typeof generatedPassword === 'string' &&
      generatedPassword.length > 0 &&
      consumedGenRef.current !== generatedPassword
    ) {
      consumedGenRef.current = generatedPassword;
      setEditingId(null);
      setItemType('login');
      setTitle('');
      setUsername('');
      setSecret(generatedPassword);
      setWebsite('');
      setFolderId(null);
      setIsFavorite(false);
      setNotes('');
      setTagsText('');
      setError('');
      setEditorOpen(true);
      router.setParams({ generatedPassword: '' });
    }
  }, [focused, generatedPassword, setError]);

  async function saveCredential() {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    const input = {
      itemType,
      title,
      username,
      secret,
      url: website,
      notes,
      tags: parseTagsInput(tagsText),
      folderId,
      isFavorite,
    };

    try {
      const result = editingId
        ? await updateVaultItem(editingId, input)
        : await createVaultItem(input);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setEditorOpen(false);
      setEditingId(null);
      setSecret('');
      setMessage(editingId ? 'Credential updated.' : 'Credential saved.');
      await loadAll();
    } catch {
      setError('Could not save credential.');
    } finally {
      inFlightRef.current = false;
      setBusy(false);
    }
  }

  async function generateAndFillPassword() {
    setError('');
    const result = await generateSecurePassword({
      length: 20,
      uppercase: true,
      lowercase: true,
      digits: true,
      symbols: true,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setSecret(result.data);
  }

  return {
    editVerifiedItem,
    editorOpen,
    editingId,
    openNewModal,
    closeEditorModal,
    // Form fields
    itemType,
    setItemType,
    title,
    setTitle,
    username,
    setUsername,
    secret,
    setSecret,
    website,
    setWebsite,
    folderId,
    setFolderId,
    isFavorite,
    setIsFavorite,
    notes,
    setNotes,
    tagsText,
    setTagsText,
    saveCredential,
    generateAndFillPassword,
  };
}
