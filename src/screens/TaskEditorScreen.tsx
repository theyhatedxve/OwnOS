import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { AppIcon } from '../components/AppIcon';
import { RelatedRecordsSection } from '../components/RelatedRecordsSection';
import { usePreferences } from '../context/PreferencesContext';
import { getStatusLabel, type TaskStatus } from '../logic/tasks/taskLogic';
import { useTaskEditor } from '../logic/tasks/useTaskEditor';
import { getTasksStyles } from '../styles/tasks.styles';

export type TaskEditorScreenProps = {
  taskId?: string;
};

const STATUS_OPTIONS: TaskStatus[] = ['open', 'in_progress', 'done'];

function formatDueSummary(dateText: string, timeText: string): string {
  const cleanDate = dateText.trim();
  if (!cleanDate) return 'Add due date (optional)';

  const parsed = new Date(`${cleanDate}T12:00:00`);
  if (!Number.isFinite(parsed.getTime())) return cleanDate;

  const today = new Date();
  const isToday =
    parsed.getFullYear() === today.getFullYear() &&
    parsed.getMonth() === today.getMonth() &&
    parsed.getDate() === today.getDate();

  const shortDate = parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
  const base = isToday ? `Today · ${shortDate}` : shortDate;
  return timeText.trim() ? `${base} · ${timeText.trim()}` : base;
}

export function TaskEditorScreen({ taskId }: TaskEditorScreenProps) {
  const { palette, isDark, preferences } = usePreferences();
  const insets = useSafeAreaInsets();
  const styles = getTasksStyles(palette, isDark, preferences.largeText);

  const {
    isCreatingNew,
    title,
    setTitle,
    description,
    setDescription,
    status,
    setStatus,
    dueDateText,
    setDueDateText,
    dueTimeText,
    setDueTimeText,
    reminderEnabled,
    setReminderEnabled,
    checklist,
    newStepText,
    setNewStepText,
    isLoading,
    isSaving,
    notFound,
    errorMessage,
    applyDatePreset,
    clearDueDate,
    handleAddChecklistStep,
    handleToggleChecklistStep,
    handleRemoveChecklistStep,
    handleSave,
    handleDelete,
    goBackToList,
  } = useTaskEditor(taskId);

  const [showDueSection, setShowDueSection] = useState(false);
  const [showChecklistSection, setShowChecklistSection] = useState(false);

  const readyToSave = title.trim().length > 0;

  if (isLoading) {
    return (
      <View
        style={[styles.safeArea, { paddingTop: Math.max(insets.top, 12) + 8 }]}
      >
        <View style={styles.centerState}>
          <ActivityIndicator color={palette.primary} size="large" />
        </View>
      </View>
    );
  }

  if (notFound) {
    return (
      <View
        style={[styles.safeArea, { paddingTop: Math.max(insets.top, 12) + 8 }]}
      >
        <View style={styles.centerState}>
          <Text style={styles.emptyTitle}>Task not found</Text>
          <Text style={styles.emptyMessage}>
            This task may have been deleted.
          </Text>
          <AppButton title="Back to Tasks" onPress={goBackToList} />
        </View>
      </View>
    );
  }

  return (
    <View
      style={[styles.safeArea, { paddingTop: Math.max(insets.top, 12) + 8 }]}
    >
      <KeyboardAvoidingView
        style={styles.editorKeyboardWrap}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.editorHeaderRow}>
          <View style={styles.editorHeaderLeft}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to Tasks"
              onPress={goBackToList}
              style={styles.backIconButton}
            >
              <AppIcon name="arrow-left" color={palette.text} size={20} />
            </Pressable>
            <Text accessibilityRole="header" style={styles.editorTitle}>
              {isCreatingNew ? 'New task' : 'Edit task'}
            </Text>
          </View>

          {!isCreatingNew ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Delete task"
              onPress={handleDelete}
              style={styles.deleteActionButton}
            >
              <Text style={styles.deleteActionLabel}>Delete</Text>
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          contentContainerStyle={styles.editorScrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {isCreatingNew ? (
            <Text style={styles.editorIntro}>
              Give your task a title to get started.
            </Text>
          ) : null}

          {errorMessage ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Title (required)</Text>
            <TextInput
              accessibilityLabel="Task title"
              onChangeText={setTitle}
              placeholder="Enter task title"
              placeholderTextColor={palette.muted}
              style={styles.textInput}
              value={title}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>Details (optional)</Text>
            <TextInput
              accessibilityLabel="Task details"
              multiline
              onChangeText={setDescription}
              placeholder="Enter details"
              placeholderTextColor={palette.muted}
              style={[styles.textInput, styles.descriptionInput]}
              value={description}
            />
          </View>

          <Text style={styles.fieldLabel}>Status</Text>
          <View style={styles.statusRow}>
            {STATUS_OPTIONS.map((option) => {
              const selected = status === option;
              return (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setStatus(option)}
                  style={[
                    styles.filterChip,
                    selected && styles.filterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipLabel,
                      selected && styles.filterChipLabelActive,
                    ]}
                  >
                    {getStatusLabel(option)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.expandCard}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowDueSection((open) => !open)}
              style={styles.expandCardHeader}
            >
              <View style={styles.expandIconTile}>
                <AppIcon name="calendar" color={palette.primary} size={20} />
              </View>
              <View style={styles.expandHeaderTextWrap}>
                <Text style={styles.expandTitle}>Due date</Text>
                <Text style={styles.expandSubtitle}>
                  {formatDueSummary(dueDateText, dueTimeText)}
                </Text>
              </View>
              <AppIcon
                name={showDueSection ? 'chevron-down' : 'chevron-right'}
                color={palette.muted}
                size={18}
              />
            </Pressable>

            {showDueSection ? (
              <View style={styles.expandBody}>
                <View style={styles.presetRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => applyDatePreset(0)}
                    style={styles.presetButton}
                  >
                    <Text style={styles.presetButtonLabel}>Today</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => applyDatePreset(1)}
                    style={styles.presetButton}
                  >
                    <Text style={styles.presetButtonLabel}>Tomorrow</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => applyDatePreset(7)}
                    style={styles.presetButton}
                  >
                    <Text style={styles.presetButtonLabel}>+7 Days</Text>
                  </Pressable>
                  {dueDateText || dueTimeText ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={clearDueDate}
                      style={styles.presetButton}
                    >
                      <Text style={styles.presetButtonLabel}>Clear</Text>
                    </Pressable>
                  ) : null}
                </View>

                <View style={styles.dueInputsRow}>
                  <View style={styles.dueDateCol}>
                    <Text style={styles.fieldLabel}>Date (YYYY-MM-DD)</Text>
                    <TextInput
                      accessibilityLabel="Due date YYYY-MM-DD"
                      autoCapitalize="none"
                      autoCorrect={false}
                      onChangeText={setDueDateText}
                      placeholder="2026-12-05"
                      placeholderTextColor={palette.muted}
                      style={styles.textInput}
                      value={dueDateText}
                    />
                  </View>

                  <View style={styles.dueTimeCol}>
                    <Text style={styles.fieldLabel}>Time (24h)</Text>
                    <TextInput
                      accessibilityLabel="Due time HH:MM"
                      autoCapitalize="none"
                      autoCorrect={false}
                      onChangeText={setDueTimeText}
                      placeholder="09:00"
                      placeholderTextColor={palette.muted}
                      style={styles.textInput}
                      value={dueTimeText}
                    />
                  </View>
                </View>

                {dueDateText.trim() ? (
                  <View style={styles.reminderRow}>
                    <View style={styles.reminderTextWrap}>
                      <Text style={styles.reminderTitle}>
                        Local due reminder
                      </Text>
                      <Text style={styles.reminderHint}>
                        Sends a private masked notification at due time.
                      </Text>
                    </View>
                    <Switch
                      accessibilityLabel="Enable local due reminder"
                      onValueChange={setReminderEnabled}
                      trackColor={{
                        false: palette.border,
                        true: palette.primary,
                      }}
                      value={reminderEnabled}
                    />
                  </View>
                ) : null}
              </View>
            ) : null}
          </View>

          <View style={styles.expandCard}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowChecklistSection((open) => !open)}
              style={styles.expandCardHeader}
            >
              <View style={styles.expandIconTile}>
                <AppIcon name="tasks" color={palette.primary} size={20} />
              </View>
              <View style={styles.expandHeaderTextWrap}>
                <Text style={styles.expandTitle}>Checklist</Text>
                <Text style={styles.expandSubtitle}>
                  {checklist.length > 0
                    ? `${checklist.length} ${checklist.length === 1 ? 'step' : 'steps'}`
                    : 'Add steps (optional)'}
                </Text>
              </View>
              <AppIcon
                name={showChecklistSection ? 'minus' : 'plus'}
                color={palette.muted}
                size={18}
              />
            </Pressable>

            {showChecklistSection || checklist.length > 0 ? (
              <View style={styles.expandBody}>
                <View style={styles.checklistAddRow}>
                  <TextInput
                    accessibilityLabel="New checklist step"
                    onChangeText={setNewStepText}
                    onSubmitEditing={handleAddChecklistStep}
                    placeholder="Add a step..."
                    placeholderTextColor={palette.muted}
                    returnKeyType="done"
                    style={styles.checklistInput}
                    value={newStepText}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Add checklist step"
                    onPress={handleAddChecklistStep}
                    style={({ pressed }) => [
                      styles.newTaskButton,
                      pressed && styles.newTaskButtonPressed,
                    ]}
                  >
                    <Text style={styles.newTaskButtonLabel}>Add</Text>
                  </Pressable>
                </View>

                {checklist.map((step) => (
                  <View key={step.id} style={styles.checklistRow}>
                    <Pressable
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: step.isDone }}
                      accessibilityLabel={step.label}
                      onPress={() => handleToggleChecklistStep(step.id)}
                      style={styles.checklistToggleArea}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          step.isDone && styles.checkboxDone,
                        ]}
                      >
                        {step.isDone ? (
                          <AppIcon
                            name="check"
                            color={palette.success}
                            size={14}
                            strokeWidth={2.5}
                          />
                        ) : null}
                      </View>
                      <Text
                        style={[
                          styles.checklistLabel,
                          step.isDone && styles.completedStepLabel,
                        ]}
                      >
                        {step.label}
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove step ${step.label}`}
                      onPress={() => handleRemoveChecklistStep(step.id)}
                      style={styles.checklistRemoveBtn}
                    >
                      <AppIcon name="x" color={palette.danger} size={16} />
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}
          </View>

          <RelatedRecordsSection
            recordType="task"
            recordId={taskId ?? ''}
            enabled={!isCreatingNew && Boolean(taskId)}
          />
        </ScrollView>

        <View style={styles.editorFooter}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isSaving }}
            disabled={isSaving}
            onPress={() => {
              void handleSave();
            }}
            style={({ pressed }) => [
              readyToSave ? styles.saveButtonReady : styles.saveButtonIdle,
              pressed && styles.newTaskButtonPressed,
            ]}
          >
            <Text
              style={
                readyToSave
                  ? styles.saveButtonReadyLabel
                  : styles.saveButtonIdleLabel
              }
            >
              {isSaving ? 'Saving task…' : 'Save task'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
