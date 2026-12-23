// Central config for the OwnOS mascot.
// Swap the name, greeting, or artwork mapping here whenever needed.

import type { ImageSourcePropType } from 'react-native';

import type { MascotMood } from './mascotTypes';

export const MASCOT_IMAGES = {
  peekRight: require('../../../assets/Mascot/OwnOS-peek-right.png') as ImageSourcePropType,
  welcome: require('../../../assets/Mascot/welcome.png') as ImageSourcePropType,
  celebrate: require('../../../assets/Mascot/celebrate.png') as ImageSourcePropType,
  planning: require('../../../assets/Mascot/planning.png') as ImageSourcePropType,
  rest: require('../../../assets/Mascot/rest.png') as ImageSourcePropType,
  savings: require('../../../assets/Mascot/savings.png') as ImageSourcePropType,
  search: require('../../../assets/Mascot/search.png') as ImageSourcePropType,
} as const;

export function getMascotImageForMood(mood: MascotMood): ImageSourcePropType {
  switch (mood) {
    case 'happy':
      return MASCOT_IMAGES.celebrate;
    case 'thinking':
      return MASCOT_IMAGES.search;
    case 'warning':
      return MASCOT_IMAGES.planning;
    case 'idle':
    default:
      return MASCOT_IMAGES.welcome;
  }
}

export const MASCOT_CONFIG = {
  name: 'OwnOS',
  statusLabel: 'Offline',
  headline: 'How can I help today?',
  greeting: 'Ask about income, balance, or expenses—or add notes, tasks, and new vault entries.',
  inputPlaceholder: 'Ask or tell me what to log…',
} as const;

export type MascotQuickAction = {
  id: string;
  label: string;
  hint: string;
  icon: 'budget' | 'trending-down' | 'clock' | 'notes' | 'medicine' | 'vault';
  mode: 'send' | 'prefill';
  prompt: string;
};

export const MASCOT_PRIMARY_ACTIONS: readonly MascotQuickAction[] = [
  {
    id: 'afford',
    label: 'Can I afford…',
    hint: 'Check wallet & budget',
    icon: 'budget',
    mode: 'prefill',
    prompt: 'Can I afford ',
  },
  {
    id: 'expense',
    label: 'Log expense',
    hint: 'e.g. 150 on coffee',
    icon: 'trending-down',
    mode: 'prefill',
    prompt: 'Spent ',
  },
  {
    id: 'remind',
    label: 'Remind task',
    hint: 'Set a due reminder',
    icon: 'clock',
    mode: 'prefill',
    prompt: 'Remind me to ',
  },
  {
    id: 'note',
    label: 'Quick note',
    hint: 'Jot something down',
    icon: 'notes',
    mode: 'prefill',
    prompt: 'Note: ',
  },
];

export const MASCOT_SECONDARY_ACTIONS: readonly MascotQuickAction[] = [
  {
    id: 'vault',
    label: 'Add to vault',
    hint: 'Encrypted login',
    icon: 'vault',
    mode: 'prefill',
    prompt: 'Save to vault ',
  },
];

export const MASCOT_HELP_TEXT =
  'I can help with:\n' +
  '• "What\'s my balance?" / "GCash balance"\n' +
  '• "Summarize my expenses today"\n' +
  '• "How\'s my budget?" / "Can I afford 500?"\n' +
  '• "Spent 150 on coffee" / "Received 5000 salary"\n' +
  '• "Add task: Pay bills tomorrow 9am"\n' +
  '• "Note: Buy groceries"\n' +
  '• "Save to vault me@email.com pass: secret"\n\n' +
  'For privacy, I never show passwords or Vault contents.';
