import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';

import { usePreferences } from '../context/PreferencesContext';
import type { TaskPriority, TaskStatus } from '../logic/tasks/taskLogic';
import { getTasksStyles } from '../styles/tasks.styles';
import { AppIcon } from './AppIcon';

const PRIORITY_OPTIONS: { id: TaskPriority; label: string; dot: string }[] = [
  { id: 'low', label: 'Low', dot: '#16A34A' },
  { id: 'medium', label: 'Medium', dot: '#D97706' },
  { id: 'high', label: 'High', dot: '#DC2626' },
];

const STATUS_OPTIONS: { id: TaskStatus; label: string }[] = [
  { id: 'open', label: 'To Do' },
  { id: 'in_progress', label: 'Doing' },
  { id: 'done', label: 'Done' },
];

const DATE_PRESETS = [
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: '+7 days', days: 7 },
];

export type TaskFormModalProps = {
  visible: boolean;
  isEditing: boolean;
  isSaving: boolean;
  title: string;
  onChangeTitle: (val: string) => void;
  description: string;
  onChangeDescription: (val: string) => void;
  dueDate: string;
  onChangeDueDate: (val: string) => void;
  onApplyDatePreset: (daysFromToday: number) => void;
  priority: TaskPriority;
  onChangePriority: (val: TaskPriority) => void;
  status: TaskStatus;
  onChangeStatus: (val: TaskStatus) => void;
  tagsText: string;
  onChangeTagsText: (val: string) => void;
  errorMessage: string | null;
  onClose: () => void;
  onSave: () => void;
  onDelete?: () => void;
};

export function TaskFormModal(props: TaskFormModalProps) {
  const { palette, isDark, preferences } = usePreferences();
  const styles = getTasksStyles(palette, isDark, preferences.largeText);
  const canSave = !props.isSaving && Boolean(props.title.trim());

  return (
    <Modal
      visible={props.visible}
      transparent
      animationType="slide"
      onRequestClose={props.onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <View style={styles.modalCard}>
          <View style={styles.sheetHandle} />

          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {props.isEditing ? 'Task details' : 'New task'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={6}
              onPress={props.onClose}
              style={styles.modalCloseCircle}
            >
              <AppIcon name="x" color={palette.muted} size={17} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.modalBody}
            keyboardShouldPersistTaps="handled"
          >
            {props.errorMessage ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorBannerText}>{props.errorMessage}</Text>
              </View>
            ) : null}

            <View>
              <TextInput
                accessibilityLabel="Task title"
                value={props.title}
                onChangeText={props.onChangeTitle}
                placeholder="What needs doing?"
                placeholderTextColor={palette.muted}
                maxLength={200}
                style={styles.titleHeroInput}
              />
              <TextInput
                accessibilityLabel="Task description"
                value={props.description}
                onChangeText={props.onChangeDescription}
                placeholder="Add notes or context (optional)"
                placeholderTextColor={palette.muted}
                multiline
                maxLength={1500}
                style={styles.descHeroInput}
              />
            </View>

            <View style={styles.modalGroupCard}>
              <View style={styles.modalGroupRow}>
                <Text style={styles.fieldEyebrow}>Status</Text>
                <View style={styles.segmentedRow}>
                  {STATUS_OPTIONS.map((opt) => {
                    const active = props.status === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        onPress={() => props.onChangeStatus(opt.id)}
                        style={[
                          styles.segmentPill,
                          active && styles.segmentPillActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.segmentLabel,
                            active && styles.segmentLabelActive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.modalGroupRow, styles.modalGroupDivider]}>
                <Text style={styles.fieldEyebrow}>Priority</Text>
                <View style={styles.segmentedRow}>
                  {PRIORITY_OPTIONS.map((opt) => {
                    const active = props.priority === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        onPress={() => props.onChangePriority(opt.id)}
                        style={[
                          styles.segmentPill,
                          active && styles.segmentPillActive,
                        ]}
                      >
                        <View
                          style={[
                            styles.priorityDot,
                            { backgroundColor: active ? '#FFFFFF' : opt.dot },
                          ]}
                        />
                        <Text
                          style={[
                            styles.segmentLabel,
                            active && styles.segmentLabelActive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={[styles.modalGroupRow, styles.modalGroupDivider]}>
                <Text style={styles.fieldEyebrow}>Due date</Text>
                <TextInput
                  accessibilityLabel="Due date YYYY-MM-DD"
                  value={props.dueDate}
                  onChangeText={props.onChangeDueDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={palette.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={10}
                  style={styles.modalInput}
                />
                <View style={styles.presetRow}>
                  {DATE_PRESETS.map((preset) => (
                    <Pressable
                      key={preset.label}
                      accessibilityRole="button"
                      onPress={() => props.onApplyDatePreset(preset.days)}
                      style={styles.presetButton}
                    >
                      <Text style={styles.presetButtonLabel}>
                        {preset.label}
                      </Text>
                    </Pressable>
                  ))}
                  {props.dueDate ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => props.onChangeDueDate('')}
                      style={styles.presetButton}
                    >
                      <Text style={styles.presetButtonLabel}>Clear</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>

              <View style={[styles.modalGroupRow, styles.modalGroupDivider]}>
                <Text style={styles.fieldEyebrow}>Tags</Text>
                <TextInput
                  accessibilityLabel="Task tags"
                  value={props.tagsText}
                  onChangeText={props.onChangeTagsText}
                  placeholder="dev, finance (max 5)"
                  placeholderTextColor={palette.muted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={120}
                  style={styles.modalInput}
                />
              </View>
            </View>

            {props.isEditing && props.onDelete ? (
              <Pressable
                accessibilityRole="button"
                onPress={props.onDelete}
                style={styles.dangerTextBtn}
              >
                <Text style={styles.dangerTextLabel}>Delete task</Text>
              </Pressable>
            ) : null}
          </ScrollView>

          <View style={styles.modalFooter}>
            <Pressable
              accessibilityRole="button"
              onPress={props.onClose}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={!canSave}
              onPress={props.onSave}
              style={({ pressed }) => [
                styles.primaryBtn,
                pressed && styles.newTaskButtonPressed,
                !canSave && { opacity: 0.5 },
              ]}
            >
              <Text style={styles.primaryBtnText}>
                {props.isSaving
                  ? 'Saving…'
                  : props.isEditing
                    ? 'Save changes'
                    : 'Add task'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
