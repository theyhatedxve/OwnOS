// Typed tool executors bridging confirmed mascot drafts to existing OwnOS repositories.

import {
  createBudgetPeriod,
  loadBudget,
  saveBudgetChange,
} from '../finance/budgetRepository';
import { createEnvelope, listEnvelopes } from '../finance/envelopeRepository';
import {
  listAccountBalances,
  listCategories,
} from '../finance/financeCatalog';
import { DEFAULT_CURRENCY_CODE, formatMinorToMoney } from '../finance/moneyMath';
import { postTransaction } from '../finance/transactionRepository';
import { listTodayDoseOccurrences, recordDoseAction } from '../medicine/doseRepository';
import { saveFullMedication } from '../medicine/medicineRepository';
import { saveNote } from '../notes/noteRepository';
import { saveTaskWithChecklist } from '../tasks/taskRepository';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import { createVaultItem } from '../vault/vaultRepository';
import type { ActionDraft, MascotContextSnapshot } from './mascotTypes';

function currentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function todayIsoDate(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export async function loadMascotContext(): Promise<MascotContextSnapshot> {
  const [walletsRes, expenseCatsRes, incomeCatsRes, envelopesRes, dosesRes] =
    await Promise.all([
      listAccountBalances(false),
      listCategories('expense'),
      listCategories('income'),
      listEnvelopes(),
      listTodayDoseOccurrences(),
    ]);

  const wallets = walletsRes.ok
    ? walletsRes.data.map((w) => ({
        id: w.id,
        name: w.name,
        currencyCode: w.currencyCode,
        balanceMinor: w.balanceMinor,
      }))
    : [];

  return {
    currencyCode: wallets[0]?.currencyCode ?? DEFAULT_CURRENCY_CODE,
    wallets,
    expenseCategories: expenseCatsRes.ok
      ? expenseCatsRes.data.map((c) => ({ id: c.id, name: c.name }))
      : [],
    incomeCategories: incomeCatsRes.ok
      ? incomeCatsRes.data.map((c) => ({ id: c.id, name: c.name }))
      : [],
    envelopes: envelopesRes.ok
      ? envelopesRes.data.map((e) => ({
          id: e.id,
          name: e.name,
          currencyCode: e.currencyCode,
        }))
      : [],
    todayDoses: dosesRes.ok
      ? dosesRes.data.map((d) => ({
          occurrenceId: d.id,
          medicationName: d.medicationName,
          doseLabel: d.doseLabel,
          status: d.status,
        }))
      : [],
  };
}

export async function executeMascotDraft(
  draft: ActionDraft
): Promise<ActionResult<string>> {
  switch (draft.kind) {
    case 'log_expense': {
      const result = await postTransaction({
        kind: 'expense',
        accountId: draft.accountId,
        categoryId: draft.categoryId,
        envelopeId: draft.envelopeId,
        amountMinor: draft.amountMinor,
        occurredAt: Date.now(),
        requestId: `mascot-${createRecordId()}`,
        memo: draft.memo,
      });
      if (!result.ok) return result;
      if (result.data.status === 'overspend_confirmation_required') {
        const w = result.data.warning;
        return fail(
          `This exceeds ${w.envelopeName} by ${formatMinorToMoney(w.shortfallMinor, w.currencyCode)}. Log it in Finance to override.`
        );
      }
      return ok(
        `Logged ${formatMinorToMoney(draft.amountMinor, draft.currencyCode)} expense to ${draft.accountName}.`
      );
    }

    case 'log_income': {
      const result = await postTransaction({
        kind: 'income',
        accountId: draft.accountId,
        categoryId: draft.categoryId,
        amountMinor: draft.amountMinor,
        occurredAt: Date.now(),
        requestId: `mascot-${createRecordId()}`,
        memo: draft.memo,
      });
      if (!result.ok) return result;
      return ok(
        `Logged ${formatMinorToMoney(draft.amountMinor, draft.currencyCode)} income to ${draft.accountName}.`
      );
    }

    case 'transfer_wallet': {
      const result = await postTransaction({
        kind: 'transfer',
        accountId: draft.fromAccountId,
        destinationAccountId: draft.toAccountId,
        amountMinor: draft.amountMinor,
        occurredAt: Date.now(),
        requestId: `mascot-${createRecordId()}`,
        memo: draft.memo,
      });
      if (!result.ok) return result;
      return ok(
        `Transferred ${formatMinorToMoney(draft.amountMinor, draft.currencyCode)} from ${draft.fromAccountName} to ${draft.toAccountName}.`
      );
    }

    case 'add_budget': {
      const month = currentMonthKey();
      const periodRes = await createBudgetPeriod(month, draft.currencyCode);
      if (!periodRes.ok) return periodRes;

      let envelopeId = draft.existingEnvelopeId;
      if (!envelopeId) {
        const created = await createEnvelope({
          name: draft.name,
          currencyCode: draft.currencyCode,
        });
        if (!created.ok) return created;
        envelopeId = created.data;
      }

      const snapshot = await loadBudget(month, draft.currencyCode);
      if (snapshot.ok && snapshot.data.availableMinor < draft.amountMinor) {
        return ok(
          `Created "${draft.name}" budget envelope. Allocate funds once you have available budget.`
        );
      }

      const alloc = await saveBudgetChange(
        month,
        draft.currencyCode,
        `mascot-${createRecordId().slice(0, 24)}`,
        { kind: 'allocate', envelopeId, amountMinor: draft.amountMinor }
      );
      if (!alloc.ok) return alloc;
      return ok(
        `Allocated ${formatMinorToMoney(draft.amountMinor, draft.currencyCode)} to "${draft.name}".`
      );
    }

    case 'add_note': {
      const result = await saveNote({
        id: createRecordId(),
        title: draft.noteTitle,
        body: draft.body,
        isPinned: false,
      });
      if (!result.ok) return result;
      return ok(`Saved note "${draft.noteTitle}".`);
    }

    case 'remind_task': {
      const result = await saveTaskWithChecklist({
        id: createRecordId(),
        title: draft.taskTitle,
        description: '',
        status: 'open',
        dueAt: draft.dueAt,
        checklist: [],
        reminderEnabled: draft.reminderEnabled,
      });
      if (!result.ok) return result;
      const warn = result.data.reminderWarning
        ? ` (${result.data.reminderWarning})`
        : '';
      return ok(`Added task "${draft.taskTitle}"${warn}.`);
    }

    case 'log_dose': {
      const result = await recordDoseAction({
        occurrenceId: draft.occurrenceId,
        action: draft.action,
      });
      if (!result.ok) return result;
      return ok(`Marked ${draft.medicationName} as ${draft.action}.`);
    }

    case 'add_medicine': {
      const result = await saveFullMedication({
        displayName: draft.displayName,
        doseLabel: draft.doseLabel,
        doseUnits: 1,
        stockUnits: draft.stockUnits,
        refillThreshold: 3,
        frequency: 'daily',
        timeHHMM: draft.timeHHMM,
        startDate: todayIsoDate(),
      });
      if (!result.ok) return result;
      return ok(`Added medicine "${draft.displayName}" (${draft.timeHHMM} daily).`);
    }

    case 'add_vault_item': {
      const result = await createVaultItem({
        itemType: draft.itemType,
        title: draft.entryTitle,
        username: draft.username,
        secret: draft.secret,
      });
      if (!result.ok) return result;
      return ok(`Saved "${draft.entryTitle}" to Vault.`);
    }
  }
}
