import { Pressable, Text, View } from 'react-native';

import type { TaskSummary } from '../logic/tasks/taskLogic';
import type { getTasksStyles } from '../styles/tasks.styles';
import { AppIcon } from './AppIcon';
import { TaskItem } from './TaskItem';

type TasksStyles = ReturnType<typeof getTasksStyles>;

export type TasksHeroProps = {
  activeCount: number;
  donePct: number;
  styles: TasksStyles;
  primaryTextColor: string;
  onCreateTask: () => void;
};

export function TasksHero({
  activeCount,
  donePct,
  styles,
  primaryTextColor,
  onCreateTask,
}: TasksHeroProps) {
  return (
    <View style={styles.topHeader}>
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={styles.headerTitle}>
          Tasks
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create new task"
          onPress={onCreateTask}
          style={({ pressed }) => [
            styles.addCircleBtn,
            pressed && styles.newTaskButtonPressed,
          ]}
        >
          <AppIcon name="plus" color={primaryTextColor} size={22} />
        </Pressable>
      </View>

      <View style={styles.progressRow}>
        <Text style={styles.headerSubtitle}>
          {activeCount} open · {donePct}% done
        </Text>
        <View style={styles.heroProgressTrack}>
          <View style={[styles.heroProgressFill, { width: `${donePct}%` }]} />
        </View>
      </View>
    </View>
  );
}

export type TaskSectionCardProps = {
  title: string;
  dotStyle: object;
  items: TaskSummary[];
  expanded: boolean;
  onToggleExpand: () => void;
  onQuickAdd: () => void;
  onEdit: (task: TaskSummary) => void;
  onToggleTask: (task: TaskSummary) => void;
  styles: TasksStyles;
  mutedColor: string;
};

export function TaskSectionCard({
  title,
  dotStyle,
  items,
  expanded,
  onToggleExpand,
  onQuickAdd,
  onEdit,
  onToggleTask,
  styles,
  mutedColor,
}: TaskSectionCardProps) {
  return (
    <View style={styles.sectionBlock}>
      <View style={styles.sectionHeaderRow}>
        <Pressable
          accessibilityRole="button"
          onPress={onToggleExpand}
          style={styles.sectionHeaderLeft}
        >
          <View style={dotStyle} />
          <Text accessibilityRole="header" style={styles.sectionHeading}>
            {title}
          </Text>
          <Text style={styles.sectionCount}>{items.length}</Text>
          <AppIcon
            name={expanded ? 'chevron-down' : 'chevron-right'}
            color={mutedColor}
            size={14}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add task to ${title}`}
          hitSlop={6}
          onPress={onQuickAdd}
          style={({ pressed }) => [
            styles.sectionAddBtn,
            pressed && styles.newTaskButtonPressed,
          ]}
        >
          <AppIcon name="plus" color={mutedColor} size={17} />
        </Pressable>
      </View>

      {expanded ? (
        <View style={styles.sectionCard}>
          {items.length === 0 ? (
            <Text style={styles.sectionEmptyText}>No tasks yet.</Text>
          ) : (
            items.map((item, idx) => (
              <TaskItem
                key={item.id}
                task={item}
                showDivider={idx > 0}
                onEdit={onEdit}
                onToggle={onToggleTask}
              />
            ))
          )}
        </View>
      ) : null}
    </View>
  );
}
