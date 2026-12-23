import { Pressable, Text, View } from 'react-native';

import type { ScheduleViewMode } from '../logic/calendar/useScheduleCalendar';
import type { getCalendarStyles } from '../styles/calendar.styles';
import { AppIcon } from './AppIcon';

type CalendarStyles = ReturnType<typeof getCalendarStyles>;

const VIEW_MODES: { key: ScheduleViewMode; label: string }[] = [
  { key: 'week', label: 'Week' },
  { key: 'month', label: 'Month' },
  { key: 'year', label: 'Year' },
];

export type CalendarHeroProps = {
  viewMode: ScheduleViewMode;
  styles: CalendarStyles;
  primaryTextColor: string;
  onChangeViewMode: (mode: ScheduleViewMode) => void;
  onJumpToToday: () => void;
  onAddTask: () => void;
};

export function CalendarHero({
  viewMode,
  styles,
  primaryTextColor,
  onChangeViewMode,
  onJumpToToday,
  onAddTask,
}: CalendarHeroProps) {
  return (
    <View style={styles.topHeader}>
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={styles.headerTitle}>
          Calendar
        </Text>

        <View style={styles.headerRightCluster}>
          <Pressable
            accessibilityRole="button"
            onPress={onJumpToToday}
            style={({ pressed }) => [
              styles.todayPillBtn,
              pressed && styles.primaryActionPressed,
            ]}
          >
            <Text style={styles.todayPillText}>Today</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add task from calendar"
            onPress={onAddTask}
            style={({ pressed }) => [
              styles.addCircleBtn,
              pressed && styles.primaryActionPressed,
            ]}
          >
            <AppIcon name="plus" color={primaryTextColor} size={22} />
          </Pressable>
        </View>
      </View>

      <View style={styles.segmentedWrap}>
        {VIEW_MODES.map((m) => {
          const active = viewMode === m.key;
          return (
            <Pressable
              key={m.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChangeViewMode(m.key)}
              style={[
                styles.segmentedBtn,
                active && styles.segmentedBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.segmentedText,
                  active && styles.segmentedTextActive,
                ]}
              >
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
