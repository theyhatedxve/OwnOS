import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import type { useScheduleCalendar } from '../logic/calendar/useScheduleCalendar';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import { formatDueBadge, isTaskOverdue } from '../logic/tasks/taskLogic';
import type { getCalendarStyles } from '../styles/calendar.styles';

type CalendarData = ReturnType<typeof useScheduleCalendar>;
type CalendarStyles = ReturnType<typeof getCalendarStyles>;

export type CalendarSnapshotsProps = {
  cal: CalendarData;
  snapshotTitle: string;
  styles: CalendarStyles;
};

export function CalendarSnapshots({
  cal,
  snapshotTitle,
  styles,
}: CalendarSnapshotsProps) {
  return (
    <>
      <View style={styles.snapshotBlock}>
        <Text style={styles.snapshotTitle}>{snapshotTitle}</Text>
        <View style={styles.snapshotCard}>
          <View style={styles.snapshotRow}>
            <Text style={styles.snapshotLabel}>Open tasks</Text>
            <Text style={styles.snapshotValue}>
              {cal.periodStats.openCount}
            </Text>
          </View>
          <View style={[styles.snapshotRow, styles.rowDivider]}>
            <Text style={styles.snapshotLabel}>Completed</Text>
            <Text style={styles.snapshotValue}>
              {cal.periodStats.completedCount}
            </Text>
          </View>
          <View style={[styles.snapshotRow, styles.rowDivider]}>
            <Text style={styles.snapshotLabel}>Income</Text>
            <Text style={styles.snapshotValue}>
              {formatMinorToMoney(
                cal.periodStats.incomeMinor,
                cal.periodStats.currencyCode
              )}
            </Text>
          </View>
          <View style={[styles.snapshotRow, styles.rowDivider]}>
            <Text style={styles.snapshotLabel}>Overdue</Text>
            <Text
              style={
                cal.periodStats.overdueCount > 0
                  ? styles.snapshotDangerValue
                  : styles.snapshotValue
              }
            >
              {cal.periodStats.overdueCount}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.snapshotBlock}>
        <Text style={styles.snapshotTitle}>Upcoming tasks</Text>
        <View style={styles.snapshotCard}>
          {cal.periodStats.upcomingTasks.length === 0 ? (
            <Text style={styles.emptySnapshotText}>
              No upcoming due tasks.
            </Text>
          ) : (
            cal.periodStats.upcomingTasks.map((task, idx) => {
              const overdue = isTaskOverdue(task.status, task.dueAt);
              return (
                <Pressable
                  key={task.id}
                  accessibilityRole="button"
                  onPress={() => router.push(`/tasks/${task.id}`)}
                  style={[styles.upcomingRow, idx > 0 && styles.rowDivider]}
                >
                  <View
                    style={
                      overdue || task.priority === 'high'
                        ? styles.dotTaskHigh
                        : styles.dotTaskMed
                    }
                  />
                  <Text style={styles.upcomingTitle} numberOfLines={1}>
                    {task.title}
                  </Text>
                  <Text style={styles.upcomingDate}>
                    {formatDueBadge(task.dueAt) ?? ''}
                  </Text>
                </Pressable>
              );
            })
          )}
        </View>
      </View>
    </>
  );
}
