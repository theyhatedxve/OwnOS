import type { Href } from 'expo-router';
import type { AppIconName } from '../../components/AppIcon';
import type { DashboardCounts } from './dashboardCounts';

export type DashboardModuleKey =
  | 'tasks'
  | 'notes'
  | 'calendar'
  | 'folders'
  | 'budget'
  | 'medicine'
  | 'vault'
  | 'favorites';

export type DashboardModule = {
  key: DashboardModuleKey;
  icon: AppIconName;
  title: string;
  description: string;
  route?: Href;
};

export const dashboardModules: DashboardModule[] = [
  {
    key: 'tasks',
    icon: 'tasks',
    title: 'Tasks',
    description: 'Things to do',
    route: '/(tabs)/tasks',
  },
  {
    key: 'notes',
    icon: 'notes',
    title: 'Notes',
    description: 'Your thoughts',
    route: '/(tabs)/notes',
  },
  {
    key: 'calendar',
    icon: 'calendar',
    title: 'Calendar',
    description: 'Your schedule',
    route: '/(tabs)/calendar',
  },
  {
    key: 'folders',
    icon: 'folders',
    title: 'Folders',
    description: 'Organized files',
    route: '/(tabs)/folders',
  },
  {
    key: 'budget',
    icon: 'budget',
    title: 'Budget',
    description: 'Wallets and transactions',
    route: '/finance',
  },
  {
    key: 'medicine',
    icon: 'medicine',
    title: 'Medicine',
    description: 'Health reminders',
    route: '/medicine',
  },
  {
    key: 'vault',
    icon: 'vault',
    title: 'Vault',
    description: 'Private records',
    route: '/vault',
  },
  {
    key: 'favorites',
    icon: 'favorites',
    title: 'Favorites',
    description: 'Pinned items',
    route: '/favorites',
  },
];

export function formatModuleStatus(
  key: DashboardModuleKey,
  counts: DashboardCounts
): string {
  if (key === 'tasks') {
    return `${counts.openTasks} open`;
  }
  if (key === 'notes') {
    return counts.savedNotes === 1 ? '1 note' : `${counts.savedNotes} notes`;
  }
  if (key === 'calendar') {
    return `${counts.upcomingEvents} upcoming`;
  }
  if (key === 'folders') {
    return counts.totalFolders === 1
      ? '1 folder'
      : `${counts.totalFolders} folders`;
  }
  if (key === 'budget') {
    if (counts.pendingBills > 0) {
      return counts.pendingBills === 1
        ? '1 bill due'
        : `${counts.pendingBills} bills due`;
    }
    if (counts.activeWallets > 0) {
      return counts.activeWallets === 1
        ? '1 wallet'
        : `${counts.activeWallets} wallets`;
    }
    return 'Open Finance';
  }
  if (key === 'medicine') {
    if (counts.activeMedications > 0) {
      return counts.activeMedications === 1
        ? '1 active med'
        : `${counts.activeMedications} active meds`;
    }
    return 'Open Medicine';
  }
  if (key === 'vault') {
    if (counts.vaultItems > 0) {
      return counts.vaultItems === 1
        ? '1 record'
        : `${counts.vaultItems} records`;
    }
    return 'Open Vault';
  }
  if (key === 'favorites') {
    return counts.favoriteCount === 1
      ? '1 pinned'
      : `${counts.favoriteCount} pinned`;
  }
  return 'Coming soon';
}
