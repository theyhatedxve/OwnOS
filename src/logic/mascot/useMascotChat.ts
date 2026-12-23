import { useCallback, useMemo, useState } from 'react';

import { createRecordId } from '../utils/id';
import { evaluateAffordability } from './mascotAfford';
import { MASCOT_CONFIG } from './mascotConfig';
import { summarizeTodayExpenses } from './mascotExpenseSummary';
import { createHybridMascotEngine } from './mascotParser';
import {
  queryBudgetStatus,
  queryOpenTasks,
  queryTodayMeds,
  queryWalletBalances,
} from './mascotQueries';
import { executeMascotDraft, loadMascotContext } from './mascotTools';
import type {
  ChatMessage,
  MascotEngine,
  MascotMood,
  PendingSlotState,
} from './mascotTypes';

function createGreeting(): ChatMessage {
  return {
    id: 'mascot-greeting',
    role: 'assistant',
    text: MASCOT_CONFIG.greeting,
    mood: 'idle',
    createdAt: Date.now(),
  };
}

export function useMascotChat(engineOverride?: MascotEngine) {
  const engine = useMemo(
    () => engineOverride ?? createHybridMascotEngine(),
    [engineOverride]
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createGreeting(),
  ]);
  const [mood, setMood] = useState<MascotMood>('idle');
  const [busy, setBusy] = useState(false);
  const [pendingSlot, setPendingSlot] = useState<PendingSlotState | null>(null);

  const sendMessage = useCallback(
    async (rawInput: string) => {
      const trimmed = rawInput.trim();
      if (!trimmed || busy) return;

      setBusy(true);
      setMood('thinking');

      try {
        const context = await loadMascotContext();
        const parsed = engine.parse(trimmed, context, pendingSlot);

        const userText =
          parsed.kind === 'draft' && parsed.redactedUserText
            ? parsed.redactedUserText
            : trimmed;

        const userMessage: ChatMessage = {
          id: createRecordId(),
          role: 'user',
          text: userText,
          createdAt: Date.now(),
        };

        if (
          parsed.kind === 'query_afford' ||
          parsed.kind === 'query_expenses_today' ||
          parsed.kind === 'query_balances' ||
          parsed.kind === 'query_tasks' ||
          parsed.kind === 'query_meds' ||
          parsed.kind === 'query_budget'
        ) {
          setPendingSlot(null);
          const answer =
            parsed.kind === 'query_afford'
              ? await evaluateAffordability(parsed)
              : parsed.kind === 'query_expenses_today'
                ? await summarizeTodayExpenses()
                : parsed.kind === 'query_balances'
                  ? await queryWalletBalances(parsed.raw)
                  : parsed.kind === 'query_tasks'
                    ? await queryOpenTasks()
                    : parsed.kind === 'query_meds'
                      ? await queryTodayMeds()
                      : await queryBudgetStatus();
          const assistantMessage: ChatMessage = {
            id: createRecordId(),
            role: 'assistant',
            text: answer.text,
            mood: answer.mood,
            createdAt: Date.now(),
          };
          setMessages((prev) => [...prev, userMessage, assistantMessage]);
          setMood(answer.mood);
          return;
        }

        if (parsed.kind === 'draft') {
          setPendingSlot(null);
          const assistantMessage: ChatMessage = {
            id: createRecordId(),
            role: 'assistant',
            text: parsed.text,
            mood: parsed.mood,
            createdAt: Date.now(),
            draft: parsed.draft,
            draftStatus: 'pending',
          };
          setMessages((prev) => [...prev, userMessage, assistantMessage]);
          setMood(parsed.mood);
          return;
        }

        setPendingSlot(parsed.pendingSlot ?? null);
        const assistantMessage: ChatMessage = {
          id: createRecordId(),
          role: 'assistant',
          text: parsed.text,
          mood: parsed.mood,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, userMessage, assistantMessage]);
        setMood(parsed.mood);
      } catch {
        setMood('warning');
        setMessages((prev) => [
          ...prev,
          {
            id: createRecordId(),
            role: 'assistant',
            text: 'Something went wrong while processing that message.',
            mood: 'warning',
            createdAt: Date.now(),
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [busy, engine, pendingSlot]
  );

  const confirmDraft = useCallback(
    async (messageId: string) => {
      const target = messages.find((m) => m.id === messageId);
      if (!target?.draft || target.draftStatus !== 'pending' || busy) return;

      setBusy(true);
      setMood('thinking');

      const result = await executeMascotDraft(target.draft);
      setMessages((prev) => {
        const updated = prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                draftStatus: result.ok ? ('confirmed' as const) : ('failed' as const),
                errorText: result.ok ? undefined : result.error,
              }
            : m
        );
        return [
          ...updated,
          {
            id: createRecordId(),
            role: 'assistant' as const,
            text: result.ok ? result.data : result.error,
            mood: result.ok ? ('happy' as const) : ('warning' as const),
            createdAt: Date.now(),
          },
        ];
      });
      setMood(result.ok ? 'happy' : 'warning');
      setBusy(false);
    },
    [busy, messages]
  );

  const cancelDraft = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId && m.draftStatus === 'pending'
          ? { ...m, draftStatus: 'cancelled' }
          : m
      )
    );
    setMood('idle');
  }, []);

  const clearChat = useCallback(() => {
    setMessages([createGreeting()]);
    setPendingSlot(null);
    setMood('idle');
  }, []);

  return {
    messages,
    mood,
    busy,
    sendMessage,
    confirmDraft,
    cancelDraft,
    clearChat,
  };
}
