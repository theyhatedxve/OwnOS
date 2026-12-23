import { router } from 'expo-router';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import type { useScheduleCalendar } from '../logic/calendar/useScheduleCalendar';
import { formatMinorToMoney } from '../logic/finance/moneyMath';
import { getPriorityLabel } from '../logic/tasks/taskLogic';
import type { getCalendarStyles } from '../styles/calendar.styles';
import { AppIcon } from './AppIcon';

type CalendarData = ReturnType<typeof useScheduleCalendar>;
type CalendarStyles = ReturnType<typeof getCalendarStyles>;

function parseDateParts(dateKey: string) {
  const parsed = new Date(`${dateKey}T12:00:00`);
  if (!Number.isFinite(parsed.getTime())) {
    return { dayNum: '—', weekday: dateKey, monthYear: '', isToday: false };
  }
  const now = new Date();
  const isToday =
    parsed.getFullYear() === now.getFullYear() &&
    parsed.getMonth() === now.getMonth() &&
    parsed.getDate() === now.getDate();

  return {
    dayNum: String(parsed.getDate()),
    weekday: parsed.toLocaleDateString('en-US', { weekday: 'long' }),
    monthYear: parsed.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    }),
    isToday,
  };
}

function DayItemRow({
  dotColor,
  title,
  meta,
  metaStyle,
  done,
  showDivider,
  showChevron,
  mutedColor,
  styles,
  onPress,
}: {
  dotColor: string;
  title: string;
  meta: string;
  metaStyle?: object;
  done?: boolean;
  showDivider: boolean;
  showChevron?: boolean;
  mutedColor: string;
  styles: CalendarStyles;
  onPress: () => void;
}) {
  return (
    <View>
      {showDivider ? <View style={styles.dayItemDivider} /> : null}
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.dayItemRow,
          pressed && styles.primaryActionPressed,
        ]}
      >
        <View style={[styles.dayItemDot, { backgroundColor: dotColor }]} />
        <Text
          style={[styles.dayItemTitle, done && styles.dayItemTitleDone]}
          numberOfLines={1}
        >
          {title}
        </Text>
        <Text style={[styles.dayItemMeta, metaStyle]}>{meta}</Text>
        {showChevron ? (
          <AppIcon name="chevron-right" color={mutedColor} size={15} />
        ) : null}
      </Pressable>
    </View>
  );
}

export type CalendarDayModalProps = {
  visible: boolean;
  cal: CalendarData;
  mutedColor: string;
  styles: CalendarStyles;
  onClose: () => void;
  onAddTask: (dateKey: string) => void;
};

export function CalendarDayModal({
  visible,
  cal,
  mutedColor,
  styles,
  onClose,
  onAddTask,
}: CalendarDayModalProps) {
  const tasks = cal.tasksByDate.get(cal.selectedDateKey) ?? [];
  const incomes = cal.incomeByDate.get(cal.selectedDateKey) ?? [];
  const refills = cal.medicineRefillsByDate.get(cal.selectedDateKey) ?? [];
  const isEmpty =
    tasks.length === 0 && incomes.length === 0 && refills.length === 0;
  const dateParts = parseDateParts(cal.selectedDateKey);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.sheetHandle} />

          <View style={styles.modalHeader}>
            <View style={styles.dayHeaderLeft}>
              <View
                style={[
                  styles.dayBadge,
                  dateParts.isToday && styles.dayBadgeToday,
                ]}
              >
                <Text
                  style={[
                    styles.dayBadgeNumber,
                    dateParts.isToday && styles.dayBadgeNumberToday,
                  ]}
                >
                  {dateParts.dayNum}
                </Text>
              </View>

              <View style={styles.modalTitleWrap}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {dateParts.weekday}
                </Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>
                  {dateParts.monthYear}
                  {dateParts.isToday ? ' · Today' : ''}
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close day preview"
              hitSlop={6}
              onPress={onClose}
              style={styles.modalCloseBtn}
            >
              <AppIcon name="x" color={mutedColor} size={17} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={[styles.modalBody, { gap: 16 }]}>
            {isEmpty ? (
              <View style={styles.dayEmptyWrap}>
                <View style={styles.dayEmptyIconCircle}>
                  <AppIcon name="calendar" color={mutedColor} size={20} />
                </View>
                <Text style={styles.dayEmptyTitle}>Clear day</Text>
                <Text style={styles.dayEmptySubtitle}>
                  No tasks, income, or refills scheduled.
                </Text>
              </View>
            ) : (
              <>
                {tasks.length > 0 ? (
                  <View style={styles.daySection}>
                    <Text style={styles.daySectionLabel}>Tasks</Text>
                    <View style={styles.dayGroupCard}>
                      {tasks.map((task, idx) => {
                        const done = task.status === 'done';
                        const dotColor = done
                          ? '#16A34A'
                          : task.priority === 'high'
                            ? '#DC2626'
                            : task.priority === 'medium'
                              ? '#D97706'
                              : mutedColor;
                        return (
                          <DayItemRow
                            key={task.id}
                            dotColor={dotColor}
                            title={task.title}
                            meta={done ? 'Done' : getPriorityLabel(task.priority)}
                            metaStyle={
                              !done && task.priority === 'high'
                                ? styles.dayItemMetaHigh
                                : undefined
                            }
                            done={done}
                            showDivider={idx > 0}
                            showChevron
                            mutedColor={mutedColor}
                            styles={styles}
                            onPress={() => {
                              onClose();
                              router.push(`/tasks/${task.id}`);
                            }}
                          />
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                {incomes.length > 0 ? (
                  <View style={styles.daySection}>
                    <Text style={styles.daySectionLabel}>Income</Text>
                    <View style={styles.dayGroupCard}>
                      {incomes.map((inc, idx) => (
                        <DayItemRow
                          key={inc.id}
                          dotColor="#16A34A"
                          title={inc.memo || 'Income'}
                          meta={`+${formatMinorToMoney(inc.amountMinor, inc.currencyCode)}`}
                          metaStyle={styles.dayItemMetaIncome}
                          showDivider={idx > 0}
                          mutedColor={mutedColor}
                          styles={styles}
                          onPress={() => {
                            onClose();
                            router.push('/finance');
                          }}
                        />
                      ))}
                    </View>
                  </View>
                ) : null}

                {refills.length > 0 ? (
                  <View style={styles.daySection}>
                    <Text style={styles.daySectionLabel}>Refills</Text>
                    <View style={styles.dayGroupCard}>
                      {refills.map((medRefill, idx) => (
                        <DayItemRow
                          key={`med_${medRefill.id}`}
                          dotColor="#D97706"
                          title={`Buy ${medRefill.name}`}
                          meta={`${medRefill.stockUnits} left (~${medRefill.daysRemaining}d)`}
                          metaStyle={styles.dayItemMetaWarn}
                          showDivider={idx > 0}
                          mutedColor={mutedColor}
                          styles={styles}
                          onPress={() => {
                            onClose();
                            router.push('/medicine');
                          }}
                        />
                      ))}
                    </View>
                  </View>
                ) : null}
              </>
            )}
          </ScrollView>

          <View style={styles.modalFooter}>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>Close</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClose();
                onAddTask(cal.selectedDateKey);
              }}
              style={({ pressed }) => [
                styles.primaryAction,
                pressed && styles.primaryActionPressed,
              ]}
            >
              <Text style={styles.primaryActionLabel}>Add task</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
