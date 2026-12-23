import * as Notifications from 'expo-notifications';

import { getActiveDatabase } from '../database/connection';
import {
  reconcileMissedDoses,
  syncUpcomingDoseOccurrences,
} from '../medicine/doseRepository';
import { loadAppPreferences } from '../settings/settingsRepository';
import {
  getNotificationPermissionStatus,
  type NotificationPermissionState,
} from './permissions';
import { scheduleLocalReminder } from './scheduler';

type PendingJobRow = {
  id: string;
  owner_type: string;
  fire_at: number;
  os_notification_id: string | null;
};

export type UnlockReconcileSummary = {
  permissionStatus: NotificationPermissionState;
  rescheduledCount: number;
};

// Rebuilds missing OS alarms after reboot/force-stop and reconciles due/missed medication doses.
export async function reconcileRemindersOnUnlock(): Promise<UnlockReconcileSummary> {
  const permissionStatus = await getNotificationPermissionStatus();

  await reconcileMissedDoses().catch(() => {});
  await syncUpcomingDoseOccurrences().catch(() => {});

  const db = getActiveDatabase();
  if (!db || permissionStatus !== 'granted') {
    return { permissionStatus, rescheduledCount: 0 };
  }

  try {
    const [scheduledInOs, dbJobs, prefs] = await Promise.all([
      Notifications.getAllScheduledNotificationsAsync(),
      db.getAllAsync<PendingJobRow>(
        `SELECT id, owner_type, fire_at, os_notification_id
         FROM notification_jobs
         WHERE deleted_at IS NULL
           AND state IN ('pending', 'scheduled')
           AND fire_at > ?;`,
        Date.now()
      ),
      loadAppPreferences(),
    ]);

    const activeOsIds = new Set(scheduledInOs.map((item) => item.identifier));
    let rescheduledCount = 0;

    for (const job of dbJobs) {
      if (job.os_notification_id && activeOsIds.has(job.os_notification_id)) {
        continue;
      }

      const channel =
        job.owner_type === 'dose_occurrence' ||
        job.owner_type === 'refill_rule' ||
        job.owner_type === 'medication_schedule'
          ? 'medication'
          : job.owner_type === 'recurring_occurrence'
            ? 'bills'
            : 'reminders';

      const rescheduled = await scheduleLocalReminder({
        channel,
        fireAtMs: job.fire_at,
        jobId: job.id,
        maskContent: prefs.maskNotifications,
      });

      if (rescheduled.ok) {
        await db.runAsync(
          `UPDATE notification_jobs
           SET os_notification_id = ?, state = 'scheduled',
               generation = generation + 1, updated_at = ?
           WHERE id = ?;`,
          rescheduled.data,
          Date.now(),
          job.id
        );
        rescheduledCount += 1;
      }
    }

    return { permissionStatus, rescheduledCount };
  } catch {
    return { permissionStatus, rescheduledCount: 0 };
  }
}
