import { useCallback, useEffect, useRef, useState } from 'react';

import { verifyMasterPasswordForReauth } from '../auth/authService';
import { revealVaultItemSecret, type VaultItemDetail } from './vaultRepository';

const REVEAL_WINDOW_MS = 30_000;
type Action = 'edit' | 'reveal';

export function useVaultAccess(
  focused: boolean,
  editVerifiedItem: (item: VaultItemDetail) => void
) {
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<Action | null>(null);
  const [reauthPassword, setReauthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [revealed, setRevealed] = useState<VaultItemDetail | null>(null);
  const activeRequest = useRef<symbol | null>(null);

  const resetAccess = useCallback(() => {
    activeRequest.current = null;
    setVerifying(false);
    setAuthError('');
    setPendingAction(null);
    setReauthPassword('');
    setRevealed(null);
  }, []);

  const closePreview = useCallback(() => {
    resetAccess();
    setPreviewItemId(null);
  }, [resetAccess]);

  useEffect(() => {
    if (focused) return closePreview;
  }, [focused, closePreview]);

  useEffect(() => {
    if (!revealed) return;
    const timer = setTimeout(() => {
      setRevealed(null);
    }, REVEAL_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [revealed]);

  function openPreview(id: string, action: Action | null = null) {
    resetAccess();
    setPreviewItemId(id);
    setPendingAction(action);
  }

  async function confirmAccess() {
    if (!focused || !pendingAction || !previewItemId || !reauthPassword || activeRequest.current) {
      return;
    }

    // Closing the prompt invalidates both steps, even if the same item reopens.
    const request = Symbol();
    activeRequest.current = request;
    setVerifying(true);
    setAuthError('');
    setReauthPassword('');
    try {
      const auth = await verifyMasterPasswordForReauth(reauthPassword);
      if (activeRequest.current !== request) return;
      if (!auth.ok) {
        setAuthError(auth.error);
        return;
      }

      const detail = await revealVaultItemSecret(previewItemId);
      if (activeRequest.current !== request) return;
      if (!detail.ok) {
        setAuthError(detail.error);
        return;
      }

      if (pendingAction === 'edit') {
        closePreview();
        editVerifiedItem(detail.data);
      } else {
        setPendingAction(null);
        setRevealed(detail.data);
      }
    } catch {
      if (activeRequest.current === request) {
        setAuthError('Could not open credential.');
      }
    } finally {
      if (activeRequest.current === request) {
        activeRequest.current = null;
        setVerifying(false);
      }
    }
  }

  return {
    previewItemId,
    openPreview,
    closePreview,
    resetAccess,
    revealed,
    pendingAction,
    reauthPassword,
    setReauthPassword,
    authError,
    verifying,
    confirmAccess,
  };
}
