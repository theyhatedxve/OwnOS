// Vault intent parsing and secret-safe follow-up helpers for the mascot parser.

import { redactVaultText } from './mascotMatch';
import type { MascotParseResult, PendingSlotState } from './mascotTypes';

const VAULT_PREFIX_RE =
  /^(?:add|save|store)\s+(?:(?:to|in|into)\s+)?(?:(?:my|the)\s+)?vault\s*:?\s*/i;
const VAULT_ADD_INTENT_RE =
  /^(?:add|save|store|put|create)\s+(?:(?:a|new|an)\s+)?(?:login|account|credential|entry)?\s*(?:to|in|into)\s+(?:(?:my|the)\s+)?vault\b/i;
const SENSITIVE_VAULT_RE =
  /\b(vault|password|passwords|passcode|pin|secret|secrets|token|credential|credentials|logins?)\b/i;
const USER_RE = /(?:user|username|email|login)\s*(?:is|:|=)\s*(\S+)/i;
const PASS_RE = /(?:password|pass|pw|secret|pin|token)\s*(?:is|:|=)\s*(\S+)/i;
const LABELED_FIELDS_RE =
  /(?:user|username|email|login|password|pass|pw|secret|pin|token)\s*(?:is|:|=)\s*\S+/gi;
const BARE_EMAIL_RE = /\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/;

export function isAddToVaultCommand(raw: string): boolean {
  return VAULT_ADD_INTENT_RE.test(raw.trim());
}

export function isSensitiveVaultQuery(raw: string): boolean {
  return SENSITIVE_VAULT_RE.test(raw);
}

export function parseVaultCommand(raw: string): MascotParseResult {
  const body = raw.replace(VAULT_PREFIX_RE, '').trim();
  const userMatch = USER_RE.exec(body);
  const passMatch = PASS_RE.exec(body);
  const withoutLabels = body
    .replace(LABELED_FIELDS_RE, '')
    .replace(/\s+/g, ' ')
    .trim();
  const bareEmail = BARE_EMAIL_RE.exec(withoutLabels)?.[1];
  const username = userMatch?.[1] ?? bareEmail;
  const cleanedTitle = (
    bareEmail ? withoutLabels.replace(bareEmail, '') : withoutLabels
  )
    .replace(/^[:\-–,\s]+|[:\-–,\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  const entryTitle = cleanedTitle || bareEmail || '';

  if (!entryTitle) {
    return {
      kind: 'reply',
      intent: 'add_vault_item',
      mood: 'warning',
      text: 'Send a name/email and "pass: <secret>".',
    };
  }
  if (!passMatch?.[1]) {
    return {
      kind: 'reply',
      intent: 'add_vault_item',
      mood: 'warning',
      text: `Reply "pass: <secret>" for "${entryTitle}".`,
      pendingSlot: {
        intent: 'add_vault_item',
        partial: { entryTitle, username },
        missingSlot: 'secret',
      },
    };
  }

  return {
    kind: 'draft',
    intent: 'add_vault_item',
    mood: 'idle',
    redactedUserText: redactVaultText(raw),
    text: 'Save to Vault?',
    draft: {
      kind: 'add_vault_item',
      title: 'Add to Vault',
      itemType: 'login',
      entryTitle,
      username,
      secret: passMatch[1],
    },
  };
}

export function parseVaultFollowUp(
  raw: string,
  pending: PendingSlotState
): MascotParseResult | null {
  const trimmed = raw.trim();
  // Never treat a fresh vault command as a raw password.
  if (/\bvault\b/i.test(trimmed)) {
    return parseVaultCommand(trimmed);
  }
  const explicitPass = PASS_RE.exec(trimmed)?.[1];
  const singleToken =
    !/\s/.test(trimmed) && trimmed.length > 0 ? trimmed : undefined;
  const secret = explicitPass ?? singleToken;
  const entryTitle = String(pending.partial.entryTitle ?? '').trim();
  if (!secret || !entryTitle) return null;

  return {
    kind: 'draft',
    intent: 'add_vault_item',
    mood: 'idle',
    redactedUserText: 'pass: [redacted]',
    text: 'Save to Vault?',
    draft: {
      kind: 'add_vault_item',
      title: 'Add to Vault',
      itemType: 'login',
      entryTitle,
      username: pending.partial.username
        ? String(pending.partial.username)
        : undefined,
      secret,
    },
  };
}
