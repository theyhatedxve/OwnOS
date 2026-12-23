import { router, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';

import {
  clearActivityLog,
  listActivityLog,
  type ActivityCategory,
  type ActivityLogEntry,
} from './activityLogRepository';

export function formatRelativeTime(timestampMs: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - timestampMs) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(timestampMs).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function useActivityLog() {
  const focused = useIsFocused();
  const [entries, setEntries] = useState<ActivityLogEntry[]>([]);
  const [filter, setFilter] = useState<ActivityCategory>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    const res = await listActivityLog();
    if (res.ok) {
      setEntries(res.data);
      setError(null);
    } else {
      setError(res.error);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!focused) return;
    const t = setTimeout(() => {
      void reload();
    }, 0);
    return () => clearTimeout(t);
  }, [focused, reload]);

  const filteredEntries = useMemo(() => {
    if (filter === 'all') return entries;
    return entries.filter((e) => e.category === filter);
  }, [entries, filter]);

  function confirmClear() {
    Alert.alert(
      'Clear Activity Log?',
      'This hides all current local activity entries. Your notes, tasks, vault items, and backups stay untouched.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Log',
          style: 'destructive',
          onPress: async () => {
            const res = await clearActivityLog();
            if (!res.ok) {
              setError(res.error);
              return;
            }
            await reload();
          },
        },
      ]
    );
  }

  return {
    entries: filteredEntries,
    totalCount: entries.length,
    filter,
    setFilter,
    isLoading,
    error,
    confirmClear,
    goBack: () => {
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)');
    },
  };
}
