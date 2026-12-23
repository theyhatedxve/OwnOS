import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { fail, ok, type ActionResult } from '../utils/result';
import {
  ensureAndroidNotificationChannels,
  NOTIFICATION_CHANNELS,
  type NotificationChannelKey,
} from './channels';
import { getNotificationPermissionStatus } from './permissions';

export type ScheduleReminderInput = {
  channel: NotificationChannelKey;
  fireAtMs: number;
  jobId: string;
  title?: string;
  body?: string;
  maskContent?: boolean;
};

const MASKED_TITLE = 'OwnOS Reminder';
const MASKED_BODY = 'Open OwnOS to view your reminder.';

export async function scheduleLocalReminder(
  input: ScheduleReminderInput
): Promise<ActionResult<string>> {
  if (input.fireAtMs <= Date.now()) {
    return fail('Reminder time must be in the future.');
  }

  const permission = await getNotificationPermissionStatus();
  if (permission !== 'granted') {
    return fail('Notification permission is not granted.');
  }

  try {
    await ensureAndroidNotificationChannels();

    const shouldMask = input.maskContent ?? true;
    const channelId = NOTIFICATION_CHANNELS[input.channel];

    const osNotificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: shouldMask ? MASKED_TITLE : (input.title ?? MASKED_TITLE),
        body: shouldMask ? MASKED_BODY : (input.body ?? MASKED_BODY),
        data: { jobId: input.jobId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(input.fireAtMs),
        ...(Platform.OS === 'android' ? { channelId } : {}),
      },
    });

    return ok(osNotificationId);
  } catch {
    return fail('Could not schedule local reminder.');
  }
}

export async function cancelLocalReminder(
  osNotificationId: string
): Promise<ActionResult<void>> {
  try {
    await Notifications.cancelScheduledNotificationAsync(osNotificationId);
    return ok();
  } catch {
    return fail('Could not cancel scheduled reminder.');
  }
}
