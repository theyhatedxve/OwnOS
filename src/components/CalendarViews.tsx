import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import type { useScheduleCalendar } from '../logic/calendar/useScheduleCalendar';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import { getPriorityLabel } from '../logic/tasks/taskLogic';
import type { getCalendarStyles } from '../styles/calendar.styles';

const WEEKDAY_LABELS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

type CalendarData = ReturnType<typeof useScheduleCalendar>;
type CalendarStyles = ReturnType<typeof getCalendarStyles>;

export type CalendarViewsProps = {
  cal: CalendarData;
  styles: CalendarStyles;
  primaryColor: string;
  onSelectDay: (dateKey: string) => void;
};

export function CalendarViews({
  cal,
  styles,
  primaryColor,
  onSelectDay,
}: CalendarViewsProps) {
  if (cal.viewMode === 'month') {
    return (
      <>
        <View style={styles.weekdayRow}>
          {WEEKDAY_LABELS.map((day) => (
            <Text key={day} style={styles.weekdayLabel}>
              {day}
            </Text>
          ))}
        </View>

        <View style={styles.monthGrid}>
          {cal.monthCells.map((cell) => {
            const dayTasks = cal.tasksByDate.get(cell.dateKey) ?? [];
            const dayInc = cal.incomeByDate.get(cell.dateKey) ?? [];
            const refills =
              cal.medicineRefillsByDate.get(cell.dateKey)?.length ?? 0;
            const selected = cal.selectedDateKey === cell.dateKey;
            const hasDots =
              dayTasks.length > 0 || dayInc.length > 0 || refills > 0;

            return (
              <Pressable
                key={cell.dateKey}
                accessibilityRole="button"
                onPress={() => onSelectDay(cell.dateKey)}
                style={[styles.dayCell, selected && styles.dayCellSelected]}
              >
                <View
                  style={[
                    styles.dayNumberCircle,
                    cell.isToday && styles.dayNumberCircleToday,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumberText,
                      !cell.inCurrentMonth && styles.dayNumberMuted,
                      cell.isToday && styles.dayNumberTodayText,
                    ]}
                  >
                    {cell.date.getDate()}
                  </Text>
                </View>

                {hasDots ? (
                  <View style={styles.dotsRow}>
                    {dayTasks.slice(0, 2).map((t) => (
                      <View
                        key={t.id}
                        style={
                          t.status === 'done'
                            ? styles.dotTaskDone
                            : t.priority === 'high'
                              ? styles.dotTaskHigh
                              : styles.dotTaskMed
                        }
                      />
                    ))}
                    {dayInc.length > 0 ? (
                      <View style={styles.dotIncome} />
                    ) : null}
                    {refills > 0 ? (
                      <View
                        style={[
                          styles.dotTaskMed,
                          { backgroundColor: primaryColor },
                        ]}
                      />
                    ) : null}
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </>
    );
  }

  if (cal.viewMode === 'week') {
    return (
      <View style={styles.weekList}>
        {cal.weekCells.map((cell, idx) => {
          const dayTasks = cal.tasksByDate.get(cell.dateKey) ?? [];
          const dayInc = cal.incomeByDate.get(cell.dateKey) ?? [];
          const dayRefills = cal.medicineRefillsByDate.get(cell.dateKey) ?? [];
          const dayName = WEEKDAY_LABELS[cell.date.getDay()];
          const isEmpty =
            dayTasks.length === 0 &&
            dayInc.length === 0 &&
            dayRefills.length === 0;

          return (
            <View
              key={cell.dateKey}
              style={[styles.weekDayRow, idx > 0 && styles.weekDayDivider]}
            >
              <View style={styles.weekDayCol}>
                <Text style={styles.weekDayName}>{dayName}</Text>
                <View
                  style={[
                    styles.dayNumberCircle,
                    cell.isToday && styles.dayNumberCircleToday,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayNumberText,
                      cell.isToday && styles.dayNumberTodayText,
                    ]}
                  >
                    {cell.date.getDate()}
                  </Text>
                </View>
              </View>

              <View style={styles.weekDayItems}>
                {isEmpty ? (
                  <Text style={styles.weekEmptyText}>No plans</Text>
                ) : (
                  <>
                    {dayTasks.map((task) => {
                      const done = task.status === 'done';
                      return (
                        <Pressable
                          key={task.id}
                          accessibilityRole="button"
                          onPress={() => router.push(`/tasks/${task.id}`)}
                          style={[
                            styles.scheduleItemPill,
                            !done &&
                              task.priority === 'high' &&
                              styles.scheduleItemPillHigh,
                            !done &&
                              task.priority === 'medium' &&
                              styles.scheduleItemPillMed,
                          ]}
                        >
                          <Text
                            style={[
                              styles.scheduleItemTitle,
                              done && styles.scheduleItemTitleDone,
                            ]}
                            numberOfLines={1}
                          >
                            {task.title}
                          </Text>
                          <Text style={styles.scheduleItemBadge}>
                            {done ? 'Done' : getPriorityLabel(task.priority)}
                          </Text>
                        </Pressable>
                      );
                    })}

                    {dayInc.map((inc) => (
                      <Pressable
                        key={inc.id}
                        accessibilityRole="button"
                        onPress={() => router.push('/finance')}
                        style={[
                          styles.scheduleItemPill,
                          styles.scheduleItemPillIncome,
                        ]}
                      >
                        <Text
                          style={styles.scheduleItemTitle}
                          numberOfLines={1}
                        >
                          {inc.memo || 'Income'}
                        </Text>
                        <Text
                          style={[
                            styles.scheduleItemBadge,
                            styles.scheduleItemBadgeIncome,
                          ]}
                        >
                          +{formatMinorToMoney(inc.amountMinor, inc.currencyCode)}
                        </Text>
                      </Pressable>
                    ))}

                    {dayRefills.map((medRefill) => (
                      <Pressable
                        key={`wk_med_${medRefill.id}`}
                        accessibilityRole="button"
                        onPress={() => router.push('/medicine')}
                        style={[
                          styles.scheduleItemPill,
                          styles.scheduleItemPillMed,
                        ]}
                      >
                        <Text
                          style={styles.scheduleItemTitle}
                          numberOfLines={1}
                        >
                          Buy {medRefill.name}
                        </Text>
                        <Text
                          style={[
                            styles.scheduleItemBadge,
                            styles.scheduleItemBadgeMed,
                          ]}
                        >
                          ~{medRefill.daysRemaining}d left
                        </Text>
                      </Pressable>
                    ))}
                  </>
                )}
              </View>
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={styles.yearGrid}>
      {cal.yearMonths.map((month) => (
        <Pressable
          key={month.monthIndex}
          accessibilityRole="button"
          onPress={() => cal.openMonthFromYear(month.monthIndex)}
          style={({ pressed }) => [
            styles.yearMonthCard,
            pressed && styles.cardPressed,
          ]}
        >
          <Text style={styles.yearMonthTitle}>{month.label}</Text>
          <Text style={styles.yearMonthSub}>
            {month.openTasks} open {month.openTasks === 1 ? 'task' : 'tasks'}
          </Text>
          <Text style={styles.yearMonthIncome}>
            {formatMinorToMoney(month.incomeMinor, month.currencyCode)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
