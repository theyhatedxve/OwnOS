import type { AppIconName } from '../../components/AppIcon';

export type TabScreenItem = {
  name: string;
  title: string;
  icon: AppIconName;
};

export const TAB_SCREENS: TabScreenItem[] = [
  { name: 'tasks', title: 'Tasks', icon: 'tasks' },
  { name: 'notes', title: 'Notes', icon: 'notes' },
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'calendar', title: 'Calendar', icon: 'calendar' },
  { name: 'folders', title: 'Folders', icon: 'folders' },
];

export function getTabIcon(routeName: string): AppIconName {
  const match = TAB_SCREENS.find((tab) => tab.name === routeName);
  return match ? match.icon : 'home';
}
