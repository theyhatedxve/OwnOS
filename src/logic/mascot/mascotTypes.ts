import type { VaultItemType } from '../vault/vaultCrypto';

export type MascotMood = 'idle' | 'thinking' | 'happy' | 'warning';

export type MascotIntent =
  | 'can_afford'
  | 'summary_expenses'
  | 'log_expense'
  | 'log_income'
  | 'transfer_wallet'
  | 'add_budget'
  | 'add_note'
  | 'remind_task'
  | 'log_dose'
  | 'add_medicine'
  | 'add_vault_item'
  | 'help'
  | 'unknown';

export type NamedEntity = {
  id: string;
  name: string;
  extra?: string;
};

export type DoseCandidate = {
  occurrenceId: string;
  medicationName: string;
  doseLabel: string;
  status: string;
};

export type MascotContextSnapshot = {
  currencyCode: string;
  wallets: (NamedEntity & { currencyCode: string; balanceMinor: number })[];
  expenseCategories: NamedEntity[];
  incomeCategories: NamedEntity[];
  envelopes: (NamedEntity & { currencyCode: string })[];
  todayDoses: DoseCandidate[];
};

export type ActionDraft =
  | {
      kind: 'log_expense';
      title: string;
      amountMinor: number;
      currencyCode: string;
      accountId: string;
      accountName: string;
      categoryId: string;
      categoryName: string;
      envelopeId?: string;
      envelopeName?: string;
      memo: string;
    }
  | {
      kind: 'log_income';
      title: string;
      amountMinor: number;
      currencyCode: string;
      accountId: string;
      accountName: string;
      categoryId: string;
      categoryName: string;
      memo: string;
    }
  | {
      kind: 'transfer_wallet';
      title: string;
      amountMinor: number;
      currencyCode: string;
      fromAccountId: string;
      fromAccountName: string;
      toAccountId: string;
      toAccountName: string;
      memo: string;
    }
  | {
      kind: 'add_budget';
      title: string;
      name: string;
      amountMinor: number;
      currencyCode: string;
      existingEnvelopeId?: string;
    }
  | {
      kind: 'add_note';
      title: string;
      noteTitle: string;
      body: string;
    }
  | {
      kind: 'remind_task';
      title: string;
      taskTitle: string;
      dueAt: number | null;
      reminderEnabled: boolean;
    }
  | {
      kind: 'log_dose';
      title: string;
      occurrenceId: string;
      medicationName: string;
      doseLabel: string;
      action: 'taken' | 'skipped' | 'snoozed';
    }
  | {
      kind: 'add_medicine';
      title: string;
      displayName: string;
      doseLabel: string;
      timeHHMM: string;
      stockUnits: number;
    }
  | {
      kind: 'add_vault_item';
      title: string;
      itemType: VaultItemType;
      entryTitle: string;
      username?: string;
      // Never echoed into chat messages; held only in memory until confirm or cancel.
      secret: string;
    };

export type PendingSlotState = {
  intent: MascotIntent;
  partial: Record<string, string | number | undefined>;
  missingSlot: string;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mood?: MascotMood;
  createdAt: number;
  draft?: ActionDraft;
  draftStatus?: 'pending' | 'confirmed' | 'cancelled' | 'failed';
  errorText?: string;
};

export type MascotParseResult =
  | {
      kind: 'reply';
      intent: MascotIntent;
      text: string;
      mood: MascotMood;
      pendingSlot?: PendingSlotState;
    }
  | {
      kind: 'draft';
      intent: MascotIntent;
      text: string;
      mood: MascotMood;
      draft: ActionDraft;
      redactedUserText?: string;
    }
  | {
      kind: 'query_afford';
      amountMinor: number;
      currencyCode: string;
      itemLabel: string;
      walletName?: string;
    }
  | {
      kind: 'query_expenses_today';
    }
  | {
      kind: 'query_balances';
      raw: string;
    }
  | {
      kind: 'query_tasks';
    }
  | {
      kind: 'query_meds';
    }
  | {
      kind: 'query_budget';
    };

export type MascotEngine = {
  id: string;
  parse(
    input: string,
    context: MascotContextSnapshot,
    pending?: PendingSlotState | null
  ): MascotParseResult;
};
