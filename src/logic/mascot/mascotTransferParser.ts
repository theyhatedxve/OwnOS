// Transfer, cash-out/withdraw, and savings transfer parser for the mascot.

import { formatMinorToMoney } from '../finance/moneyMath';
import {
  extractMoneyMinor,
  findEntityInSentence,
  normalizeText,
} from './mascotMatch';
import type { MascotContextSnapshot, MascotParseResult } from './mascotTypes';

type Wallet = MascotContextSnapshot['wallets'][number];

const CASHOUT_RE =
  /\b(cash\s*out|cashed\s*out|cashing\s*out|withdraw|withdrew|withdrawal)\b/i;
const TRANSFER_RE =
  /\b(transfer|transferred|transferring|sent|send|move|moved)\b/i;
const SAVINGS_RE = /\b(savings?|gsave|save)\b/i;
const KNOWN_PROVIDERS = /\b(gcash|maya|maribank|bdo|bpi|unionbank|gotyme|seabank)\b/i;

function findWalletsInOrder(sentence: string, wallets: readonly Wallet[]): Wallet[] {
  const lower = normalizeText(sentence);
  const hits: { wallet: Wallet; index: number; len: number }[] = [];

  for (const wallet of wallets) {
    const name = normalizeText(wallet.name);
    if (name.length < 2) continue;
    const index = lower.indexOf(name);
    if (index !== -1) {
      hits.push({ wallet, index, len: name.length });
    }
  }

  hits.sort((a, b) => a.index - b.index || b.len - a.len);
  const seen = new Set<string>();
  const unique: Wallet[] = [];
  for (const hit of hits) {
    if (!seen.has(hit.wallet.id)) {
      seen.add(hit.wallet.id);
      unique.push(hit.wallet);
    }
  }
  return unique;
}

function buildTransferDraft(
  amountMinor: number,
  fromWallet: Wallet,
  toWallet: Wallet,
  memo: string,
  title: string,
  prompt: string
): MascotParseResult {
  return {
    kind: 'draft',
    intent: 'transfer_wallet',
    mood: 'idle',
    text: prompt,
    draft: {
      kind: 'transfer_wallet',
      title,
      amountMinor,
      currencyCode: fromWallet.currencyCode,
      fromAccountId: fromWallet.id,
      fromAccountName: fromWallet.name,
      toAccountId: toWallet.id,
      toAccountName: toWallet.name,
      memo,
    },
  };
}

export function parseTransferIntent(
  raw: string,
  lower: string,
  context: MascotContextSnapshot
): MascotParseResult | null {
  const isCashout = CASHOUT_RE.test(lower);
  const isTransfer = TRANSFER_RE.test(lower);
  if (!isCashout && !isTransfer) return null;

  const money = extractMoneyMinor(raw, context.currencyCode);
  // Strip cash-out verb phrase first so "cash" in "cash out" is never matched as the Cash wallet.
  const searchText = isCashout ? raw.replace(CASHOUT_RE, ' ') : raw;
  const mentioned = findWalletsInOrder(searchText, context.wallets);

  if (isCashout) {
    const fromWallet = mentioned[0];
    const cashWallet =
      context.wallets.find((w) => /\bcash\b/i.test(w.name) && w.id !== fromWallet?.id) ??
      context.wallets.find((w) => w.id !== fromWallet?.id);

    if (!money || !fromWallet || !cashWallet) {
      return {
        kind: 'reply',
        intent: 'transfer_wallet',
        mood: 'warning',
        text: 'Try: "Cashed out 200 GCash" (needs an active source & Cash wallet).',
      };
    }
    const label = formatMinorToMoney(money.amountMinor, fromWallet.currencyCode);
    return buildTransferDraft(
      money.amountMinor,
      fromWallet,
      cashWallet,
      'Cash out',
      'Cash Out',
      `Cash out ${label}?`
    );
  }

  const isSavings = SAVINGS_RE.test(lower);
  let fromWallet: Wallet | undefined;
  let toWallet: Wallet | undefined;

  const fromTo = /from\s+([a-z0-9 ]+?)\s+to\s+([a-z0-9 ]+)/i.exec(raw);
  if (fromTo?.[1] && fromTo?.[2]) {
    fromWallet = findEntityInSentence(fromTo[1], context.wallets);
    toWallet = findEntityInSentence(fromTo[2], context.wallets);
  } else if (isSavings) {
    const provider = KNOWN_PROVIDERS.exec(lower)?.[1];
    const savingsWallet =
      context.wallets.find(
        (w) =>
          SAVINGS_RE.test(w.name) &&
          (!provider || normalizeText(w.name).includes(provider))
      ) ?? context.wallets.find((w) => SAVINGS_RE.test(w.name));

    if (savingsWallet) {
      toWallet = savingsWallet;
      fromWallet = mentioned.find((w) => w.id !== savingsWallet.id);
    }
  }

  if (!fromWallet || !toWallet) {
    fromWallet = mentioned[0];
    toWallet = mentioned[1];
  }

  if (!money || !fromWallet || !toWallet || fromWallet.id === toWallet.id) {
    return {
      kind: 'reply',
      intent: 'transfer_wallet',
      mood: 'warning',
      text: 'Include an amount and two wallets, e.g. "Transfer 500 Cash to GCash".',
    };
  }

  const label = formatMinorToMoney(money.amountMinor, fromWallet.currencyCode);
  return buildTransferDraft(
    money.amountMinor,
    fromWallet,
    toWallet,
    isSavings ? 'Transfer to savings' : 'Transfer',
    isSavings ? 'Transfer to Savings' : 'Transfer Between Wallets',
    isSavings ? `Transfer ${label} to savings?` : `Transfer ${label}?`
  );
}
