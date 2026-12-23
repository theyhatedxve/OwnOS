import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';

import { useAuth } from '../../context/AuthContext';
import { usePreferences } from '../../context/PreferencesContext';
import {
  EMPTY_DASHBOARD_COUNTS,
  loadDashboardCounts,
  type DashboardCounts,
} from './dashboardCounts';
import { dashboardModules, formatModuleStatus } from './dashboardModules';
import {
  EMPTY_DASHBOARD_OVERVIEW,
  loadDashboardOverview,
  type DashboardOverviewData,
} from './dashboardOverview';
import {
  DEFAULT_WORLD_CLOCKS,
  EXTRA_WORLD_CLOCKS,
  formatWorldClockReading,
  type WorldClockCity,
} from './worldClocks';

function getGreeting(displayName?: string): string {
  const hour = new Date().getHours();
  const base =
    hour < 12
      ? 'Good morning'
      : hour < 18
        ? 'Good afternoon'
        : 'Good evening';
  const cleanName = displayName?.trim();
  if (cleanName && cleanName !== 'OwnOS User') {
    return `${base}, ${cleanName}.`;
  }
  return `${base}.`;
}

export function useDashboard() {
  const { lockNow } = useAuth();
  const { preferences } = usePreferences();
  const isFocused = useIsFocused();
  const [counts, setCounts] = useState<DashboardCounts>(EMPTY_DASHBOARD_COUNTS);
  const [overview, setOverview] = useState<DashboardOverviewData>(
    EMPTY_DASHBOARD_OVERVIEW
  );
  const [now, setNow] = useState<Date>(() => new Date());
  const [clockCities, setClockCities] = useState<WorldClockCity[]>(
    DEFAULT_WORLD_CLOCKS
  );
  const [showCityPicker, setShowCityPicker] = useState(false);

  useEffect(() => {
    if (!isFocused) return;

    let isMounted = true;

    async function refreshDashboard() {
      const [latestCounts, latestOverview] = await Promise.all([
        loadDashboardCounts(),
        loadDashboardOverview(),
      ]);
      if (isMounted) {
        setCounts(latestCounts);
        setOverview(latestOverview);
      }
    }

    void refreshDashboard();

    return () => {
      isMounted = false;
    };
  }, [isFocused]);

  // Live 1-second tick for World Clocks while Dashboard is focused.
  useEffect(() => {
    if (!isFocused) return;
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, [isFocused]);

  function addClockCity(city: WorldClockCity) {
    setClockCities((prev) => {
      if (prev.some((c) => c.id === city.id)) return prev;
      return [...prev, city];
    });
    setShowCityPicker(false);
  }

  function removeClockCity(cityId: string) {
    setClockCities((prev) =>
      prev.filter((c) => c.id !== cityId || c.isLocal)
    );
  }

  const availableCities = EXTRA_WORLD_CLOCKS.filter(
    (extra) => !clockCities.some((c) => c.id === extra.id)
  );

  const worldClocks = clockCities.map((city) =>
    formatWorldClockReading(city, now)
  );

  function formatBackupDetail(
    lastBackupAt: number | null,
    nowMs: number
  ): string {
    if (!lastBackupAt) return 'Not backed up yet';
    const diffDays = Math.max(
      0,
      Math.floor((nowMs - lastBackupAt) / (24 * 60 * 60 * 1000))
    );
    if (diffDays === 0) return 'Backed up today';
    if (diffDays === 1) return 'Backed up 1 day ago';
    return `Backed up ${diffDays} days ago`;
  }

  const autoLockMins = preferences.autoLockMinutes ?? 5;
  const protectionChecks = [
    {
      label: 'Backup',
      detail: formatBackupDetail(overview.lastBackupAt, now.getTime()),
      ready: overview.lastBackupAt !== null,
      onPress: () => router.push('/settings/backup'),
    },
    {
      label: 'Auto-lock',
      detail: `Locks after ${autoLockMins} ${autoLockMins === 1 ? 'min' : 'mins'}`,
      ready: autoLockMins > 0,
      onPress: () => router.push('/settings/security'),
    },
    {
      label: 'Recovery',
      detail: overview.hasRecoveryCode ? 'Code is ready' : 'Not set up yet',
      ready: overview.hasRecoveryCode,
      onPress: () => router.push('/settings/security'),
    },
  ];
  const readyCheckCount = protectionChecks.filter((c) => c.ready).length;

  const cards = dashboardModules.map((module) => {
    const targetRoute = module.route;
    return {
      key: module.key,
      icon: module.icon,
      title: module.title,
      description: module.description,
      statusText: formatModuleStatus(module.key, counts),
      onPress: targetRoute ? () => router.navigate(targetRoute) : undefined,
    };
  });

  return {
    greeting: getGreeting(preferences.displayName),
    counts,
    overview,
    worldClocks,
    availableCities,
    showCityPicker,
    setShowCityPicker,
    addClockCity,
    removeClockCity,
    protectionChecks,
    readyCheckCount,
    cards,
    openTasks: () => router.navigate('/(tabs)/tasks'),
    openNotes: () => router.navigate('/(tabs)/notes'),
    openVault: () => router.push('/vault'),
    openFinance: () => router.push('/finance'),
    openRecurring: () => router.push('/finance/recurring'),
    openMedicine: () => router.push('/medicine'),
    openPasswordGenerator: () => router.push('/password-generator'),
    openBackup: () => router.push('/settings/backup'),
    openSettings: () => router.push('/settings'),
    openTaskById: (id: string) => router.push(`/tasks/${id}`),
    lockNow,
  };
}
