import { Pressable, Text, View } from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import {
  formatCompletedTimestamp,
  formatDueBadge,
  getPriorityLabel,
  isTaskOverdue,
  type TaskSummary,
} from '../logic/tasks/taskLogic';
import { getTasksStyles } from '../styles/tasks.styles';
import { AppIcon } from './AppIcon';

export type TaskItemProps = {
  task: TaskSummary;
  showDivider?: boolean;
  onEdit: (task: TaskSummary) => void;
  onToggle: (task: TaskSummary) => void;
  onDelete?: (task: TaskSummary) => void;
};

export function TaskItem({
  task,
  showDivider = false,
  onEdit,
  onToggle,
}: TaskItemProps) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getTasksStyles(palette, isDark, preferences.largeText);

  const completed = task.status === 'done';
  const dueBadge = formatDueBadge(task.dueAt);
  const overdue = isTaskOverdue(task.status, task.dueAt);

  const priorityDotStyle =
    task.priority === 'high'
      ? styles.priorityDotHigh
      : task.priority === 'medium'
        ? styles.priorityDotMedium
        : styles.priorityDotLow;

  return (
    <View>
      {showDivider ? <View style={styles.cardDivider} /> : null}
      <Pressable
        onPress={() => onEdit(task)}
        accessibilityRole="button"
        accessibilityLabel={`Edit task ${task.title}`}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        <Pressable
          onPress={() => onToggle(task)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: completed }}
          accessibilityLabel={
            completed ? `Reopen ${task.title}` : `Complete ${task.title}`
          }
          hitSlop={8}
          style={styles.checkboxButton}
        >
          <View style={[styles.checkbox, completed && styles.checkboxDone]}>
            {completed ? (
              <AppIcon
                name="check"
                color="#FFFFFF"
                size={13}
                strokeWidth={2.8}
              />
            ) : null}
          </View>
        </Pressable>

        <View style={styles.cardMainArea}>
          <Text
            style={[styles.cardTitle, completed && styles.cardTitleDone]}
            numberOfLines={2}
          >
            {task.title}
          </Text>

          {completed ? (
            <Text style={styles.completedTimeText}>
              {formatCompletedTimestamp(task.completedAt)}
            </Text>
          ) : task.description ? (
            <Text style={styles.cardDesc} numberOfLines={1}>
              {task.description}
            </Text>
          ) : null}

          <View style={styles.metaRow}>
            {dueBadge ? (
              <Text
                style={[styles.metaText, overdue && styles.metaTextOverdue]}
              >
                {dueBadge}
              </Text>
            ) : null}

            <View style={styles.metaInline}>
              <View style={priorityDotStyle} />
              <Text style={styles.metaText}>
                {getPriorityLabel(task.priority)}
              </Text>
            </View>

            {task.tags.slice(0, 2).map((tag) => (
              <Text key={tag} style={styles.tagInlineText}>
                #{tag}
              </Text>
            ))}
          </View>
        </View>

        <AppIcon name="chevron-right" color={palette.muted} size={15} />
      </Pressable>
    </View>
  );
}
