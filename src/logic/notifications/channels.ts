import {
  AndroidImportance,
  AndroidNotificationVisibility,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

export const NOTIFICATION_CHANNELS = {
  reminders: 'ownos-reminders',
  medication: 'ownos-medication',
  bills: 'ownos-bills',
} as const;

export type NotificationChannelKey = keyof typeof NOTIFICATION_CHANNELS;

export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  const baseConfig = {
    importance: AndroidImportance.HIGH,
    lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    vibrationPattern: [0, 200, 150, 200],
  };

  await setNotificationChannelAsync(NOTIFICATION_CHANNELS.reminders, {
    ...baseConfig,
    name: 'Tasks & Calendar Reminders',
  });

  await setNotificationChannelAsync(NOTIFICATION_CHANNELS.medication, {
    ...baseConfig,
    name: 'Medication Reminders',
  });

  await setNotificationChannelAsync(NOTIFICATION_CHANNELS.bills, {
    ...baseConfig,
    name: 'Recurring Bill Reminders',
  });
}
