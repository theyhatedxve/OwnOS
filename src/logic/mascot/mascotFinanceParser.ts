// Finance intent parsing helpers for the local hybrid mascot engine.

import { formatMinorToMoney } from '../finance/moneyMath';
import { extractMoneyMinor, findEntityInSentence } from './mascotMatch';
import { parseTransferIntent } from './mascotTransferParser';
import type { MascotContextSnapshot, MascotParseResult } from './mascotTypes';

export function pickWallet(text: string, context: MascotContextSnapshot) {
  return findEntityInSentence(text, context.wallets) ?? context.wallets[0];
}

export function pickCategory(
  text: string,
  kind: 'expense' | 'income',
  context: MascotContextSnapshot
) {
  const list =
    kind === 'expense' ? context.expenseCategories : context.incomeCategories;
  return findEntityInSentence(text, list) ?? list[0];
}

function stripNoise(text: string, phrases: string[]): string {
  let result = text;
  for (const phrase of phrases) {
    result = result.replace(new RegExp(`\\b${phrase}\\b`, 'gi'), ' ');
  }
  return result.replace(/\s+/g, ' ').trim();
}

export function parseFinanceIntent(
  raw: string,
  lower: string,
  context: MascotContextSnapshot
): MascotParseResult | null {
  if (
    /summar(?:y|ize).*\b(?:expense|expenses|spending|spent)\b/.test(lower) ||
    /\b(?:today'?s?|today)\s+(?:expense|expenses|spending)\b/.test(lower) ||
    /\b(?:expense|expenses|spending)\s+today\b/.test(lower) ||
    /(?:what|how much)\s+did\s+i\s+spend\s+today/.test(lower)
  ) {
    return { kind: 'query_expenses_today' };
  }

  if (/can i afford|enough for|afford to buy|should i buy/.test(lower)) {
    const money = extractMoneyMinor(raw, context.currencyCode);
    if (!money) {
      return {
        kind: 'reply',
        intent: 'can_afford',
        mood: 'warning',
        text: 'Tell me the price, e.g. "Can I afford 500 for shoes?"',
      };
    }
    const afterFor = /\bfor\s+([^?.!]+)/i.exec(raw)?.[1]?.trim() ?? '';
    const wallet = findEntityInSentence(raw, context.wallets);
    return {
      kind: 'query_afford',
      amountMinor: money.amountMinor,
      currencyCode: wallet?.currencyCode ?? context.currencyCode,
      itemLabel: afterFor,
      walletName: wallet?.name,
    };
  }

  const transferResult = parseTransferIntent(raw, lower, context);
  if (transferResult) return transferResult;

  if (/\bbudget\b|\benvelope\b/.test(lower)) {
    const money = extractMoneyMinor(raw, context.currencyCode);
    const nameMatch = /\bfor\s+([a-z0-9 &_-]+)/i.exec(raw)?.[1]?.trim();
    const cleaned =
      nameMatch ??
      stripNoise(raw.replace(money?.rawMatch ?? '', ''), [
        'add', 'set', 'create', 'budget', 'envelope', 'a', 'my',
      ]);
    const name = cleaned.slice(0, 60);
    if (!money || !name) {
      return {
        kind: 'reply',
        intent: 'add_budget',
        mood: 'warning',
        text: 'Specify an amount and name, e.g. "Budget 3000 for Food".',
      };
    }
    const existing = findEntityInSentence(name, context.envelopes);
    return {
      kind: 'draft',
      intent: 'add_budget',
      mood: 'idle',
      text: existing
        ? `Confirm allocating to "${existing.name}" budget:`
        : `Confirm creating "${name}" budget envelope:`,
      draft: {
        kind: 'add_budget',
        title: existing ? 'Allocate Budget' : 'Add Budget',
        name: existing?.name ?? name,
        amountMinor: money.amountMinor,
        currencyCode: existing?.currencyCode ?? context.currencyCode,
        existingEnvelopeId: existing?.id,
      },
    };
  }

  const isExpense =
    /\b(spent|spend|paid|pay|bought|buy|expense|log|cost|costs|costing|ate|drank|ordered|purchased|purchase|billed|charged|tipped|donated|rode|commuted|grabbed|checkout|checked out|worth|total|pesos?|dollars?|bucks?)\b/.test(
      lower
    );
  const isIncome =
    /\b(earned|earn|received|receive|income|salary|got paid|deposited|deposit|refund|refunded)\b/.test(
      lower
    );
  if (!isExpense && !isIncome) return null;

  const money = extractMoneyMinor(raw, context.currencyCode);
  const memo = stripNoise(
    raw
      .replace(money?.rawMatch ?? '', '')
      .replace(/[.,!?]+$/g, '')
      .replace(/[.,!?]/g, ' '),
    [
      'spent', 'spend', 'paid', 'pay', 'bought', 'buy', 'expense', 'log',
      'cost', 'costs', 'costing', 'ate', 'drank', 'ordered', 'purchased',
      'purchase', 'billed', 'charged', 'tipped', 'donated', 'rode', 'commuted',
      'grabbed', 'checkout', 'checked', 'out', 'worth', 'total',
      'earned', 'earn', 'received', 'receive', 'income', 'deposited', 'deposit',
      'pesos', 'peso', 'php', 'dollars', 'dollar', 'bucks', 'buck',
      'i', 'my', 'me', 'it', 'and', 'was', 'were', 'is', 'on', 'for', 'from',
      'to', 'in', 'at', 'with', 'of', 'a', 'an', 'the', 'just',
    ]
  ).slice(0, 100);

  if (!money) {
    return {
      kind: 'reply',
      intent: isIncome ? 'log_income' : 'log_expense',
      mood: 'warning',
      text: 'What amount should I log?',
      pendingSlot: {
        intent: isIncome ? 'log_income' : 'log_expense',
        partial: { memo: memo || 'Logged via assistant' },
        missingSlot: 'amount',
      },
    };
  }

  const wallet = pickWallet(raw, context);
  const kind = isIncome ? 'income' : 'expense';
  const category = pickCategory(raw, kind, context);
  if (!wallet || !category) {
    return {
      kind: 'reply',
      intent: kind === 'expense' ? 'log_expense' : 'log_income',
      mood: 'warning',
      text: `Create an active ${kind} category and wallet in Finance first.`,
    };
  }
  const envelope =
    kind === 'expense' ? findEntityInSentence(raw, context.envelopes) : undefined;
  return {
    kind: 'draft',
    intent: kind === 'expense' ? 'log_expense' : 'log_income',
    mood: 'idle',
    text: `Log ${formatMinorToMoney(money.amountMinor, wallet.currencyCode)}?`,
    draft:
      kind === 'expense'
        ? {
            kind: 'log_expense',
            title: 'Log Expense',
            amountMinor: money.amountMinor,
            currencyCode: wallet.currencyCode,
            accountId: wallet.id,
            accountName: wallet.name,
            categoryId: category.id,
            categoryName: category.name,
            envelopeId: envelope?.id,
            envelopeName: envelope?.name,
            memo: memo || category.name,
          }
        : {
            kind: 'log_income',
            title: 'Log Income',
            amountMinor: money.amountMinor,
            currencyCode: wallet.currencyCode,
            accountId: wallet.id,
            accountName: wallet.name,
            categoryId: category.id,
            categoryName: category.name,
            memo: memo || category.name,
          },
  };
}
