// Local hybrid parser implementing MascotEngine (no external network or LLM).
// Supports multi-turn slot filling, fuzzy entity matching, and vault secret redaction.

import { MASCOT_HELP_TEXT } from './mascotConfig';
import {
  parseFinanceIntent,
  pickCategory,
  pickWallet,
} from './mascotFinanceParser';
import {
  extractDueTimestamp,
  extractMoneyMinor,
  formatShortDue,
  normalizeText,
} from './mascotMatch';
import type {
  MascotContextSnapshot,
  MascotEngine,
  MascotParseResult,
  PendingSlotState,
} from './mascotTypes';
import {
  isAddToVaultCommand,
  isSensitiveVaultQuery,
  parseVaultCommand,
  parseVaultFollowUp,
} from './mascotVaultParser';

function parsePendingFollowUp(
  raw: string,
  context: MascotContextSnapshot,
  pending: PendingSlotState
): MascotParseResult | null {
  if (pending.intent === 'add_vault_item' && pending.missingSlot === 'secret') {
    return parseVaultFollowUp(raw, pending);
  }

  if (
    (pending.intent === 'log_expense' || pending.intent === 'log_income') &&
    pending.missingSlot === 'amount'
  ) {
    const money = extractMoneyMinor(raw, context.currencyCode);
    if (!money) return null;
    const memo = String(pending.partial.memo ?? 'Logged via assistant');
    const wallet = pickWallet(raw, context);
    const categoryKind = pending.intent === 'log_expense' ? 'expense' : 'income';
    const category = pickCategory(memo, categoryKind, context);
    if (!wallet || !category) return null;
    return {
      kind: 'draft',
      intent: pending.intent,
      mood: 'idle',
      text: 'Log this transaction?',
      draft: {
        kind: pending.intent,
        title: pending.intent === 'log_expense' ? 'Log Expense' : 'Log Income',
        amountMinor: money.amountMinor,
        currencyCode: wallet.currencyCode,
        accountId: wallet.id,
        accountName: wallet.name,
        categoryId: category.id,
        categoryName: category.name,
        memo,
      },
    };
  }

  return null;
}

export function createHybridMascotEngine(): MascotEngine {
  return {
    id: 'hybrid-local-v1',
    parse(input, context, pending) {
      const raw = input.trim();
      const lower = normalizeText(raw);
      if (!raw || /^(help|what can you do|\?)$/.test(lower)) {
        return { kind: 'reply', intent: 'help', mood: 'idle', text: MASCOT_HELP_TEXT };
      }

      if (pending) {
        const followUp = parsePendingFollowUp(raw, context, pending);
        if (followUp) return followUp;
      }

      // Allow ONLY explicit write-only "add/save to vault" commands.
      // Never reply with, read, or reveal passwords or anything inside the Vault.
      if (isAddToVaultCommand(raw)) {
        return parseVaultCommand(raw);
      }
      if (isSensitiveVaultQuery(raw)) {
        return {
          kind: 'reply',
          intent: 'unknown',
          mood: 'warning',
          text: 'For your privacy, I never answer questions about passwords or anything stored in your Vault. I can only help you add new entries.',
        };
      }

      if (
        /\b(my balance|wallet balance|total balance|how much money|check balance|balance of)\b/.test(
          lower
        ) ||
        /\bbalance\b\??$/.test(lower)
      ) {
        return { kind: 'query_balances', raw };
      }

      if (
        /\b(budget status|remaining budget|budget summary|how'?s my budget|my budget|check budget)\b/.test(
          lower
        )
      ) {
        return { kind: 'query_budget' };
      }

      if (/^(note|add note|save note|jot down)\b/i.test(lower)) {
        const content = raw
          .replace(/^(add note|save note|jot down|note)\s*:?\s*/i, '')
          .trim();
        if (!content) {
          return {
            kind: 'reply',
            intent: 'add_note',
            mood: 'warning',
            text: 'What should I write in the note? Example: "Note: Buy groceries".',
          };
        }
        return {
          kind: 'draft',
          intent: 'add_note',
          mood: 'idle',
          text: 'Save this note?',
          draft: {
            kind: 'add_note',
            title: 'Add Note',
            noteTitle: content.slice(0, 48),
            body: content,
          },
        };
      }

      if (/^(add task|new task|remind|reminder|task|todo|don'?t forget)\b/i.test(lower)) {
        const { dueAt } = extractDueTimestamp(raw);
        const taskTitle = raw
          .replace(/^(add task|new task|remind me to|remind me|remind|reminder|task|todo|don'?t forget to|don'?t forget)\s*:?\s*/i, '')
          .trim()
          .slice(0, 120);
        if (!taskTitle) {
          return {
            kind: 'reply',
            intent: 'remind_task',
            mood: 'warning',
            text: 'Tell me the task, e.g. "Add task: Pay bills tomorrow 9am".',
          };
        }
        return {
          kind: 'draft',
          intent: 'remind_task',
          mood: 'idle',
          text: `Add task (${formatShortDue(dueAt)})?`,
          draft: {
            kind: 'remind_task',
            title: 'Add Task Reminder',
            taskTitle,
            dueAt,
            reminderEnabled: dueAt !== null,
          },
        };
      }

      const financeResult = parseFinanceIntent(raw, lower, context);
      if (financeResult) return financeResult;

      return {
        kind: 'reply',
        intent: 'unknown',
        mood: 'warning',
        text: 'I can only help with income, balance, expenses, adding notes, adding tasks, or adding new entries to your Vault. Type "help" for examples.',
      };
    },
  };
}
