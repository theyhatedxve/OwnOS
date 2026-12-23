import { useEffect, type SetStateAction } from 'react';

import { usePreferences } from '../context/PreferencesContext';
import type { CashflowKind } from '../logic/finance/cashflowRepository';
import { useCashflow } from '../logic/finance/useCashflow';
import { getCashflowStyles } from '../styles/cashflow.styles';
import { CashflowFormSheet } from './CashflowFormSheet';

export type FinanceQuickCashflowSheetProps = {
  kind: CashflowKind | null;
  onClose: () => void;
  onSaved: () => void;
};

export function FinanceQuickCashflowSheet({
  kind,
  onClose,
  onSaved,
}: FinanceQuickCashflowSheetProps) {
  if (!kind) return null;
  return (
    <MountedQuickCashflowSheet
      key={kind}
      kind={kind}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function MountedQuickCashflowSheet({
  kind,
  onClose,
  onSaved,
}: {
  kind: CashflowKind;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getCashflowStyles(palette, isDark, preferences.largeText);
  const vm = useCashflow(kind, () => {
    onSaved();
    onClose();
  });

  useEffect(() => {
    vm.openNewModal();
    // Open once when the quick action sheet mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wrappedVm: typeof vm = {
    ...vm,
    setFormOpen: (value: SetStateAction<boolean>) => {
      vm.setFormOpen((prev) => {
        const next = typeof value === 'function' ? value(prev) : value;
        if (!next) onClose();
        return next;
      });
    },
  };

  return (
    <CashflowFormSheet
      isIncome={kind === 'income'}
      vm={wrappedVm}
      styles={styles}
      mutedColor={palette.muted}
    />
  );
}
