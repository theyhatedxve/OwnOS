import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '../components/AppIcon';
import { TaskFormModal } from '../components/TaskFormModal';
import { TaskSectionCard, TasksHero } from '../components/TaskSectionCard';
import { usePreferences } from '../context/PreferencesContext';
import { useTasks } from '../logic/tasks/useTasks';
import { getTasksStyles } from '../styles/tasks.styles';

export function TasksScreen() {
  const { palette, isDark, preferences } = usePreferences();
  const insets = useSafeAreaInsets();
  const styles = getTasksStyles(palette, isDark, preferences.largeText);

  const {
    tasks,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    selectedTag,
    setSelectedTag,
    allTags,
    isLoading,
    isSaving,
    errorMessage,
    activeCount,
    modalOpen,
    editingTaskId,
    formTitle,
    setFormTitle,
    formDescription,
    setFormDescription,
    formDueDate,
    setFormDueDate,
    formPriority,
    setFormPriority,
    formStatus,
    setFormStatus,
    formTagsText,
    setFormTagsText,
    formError,
    openNewTaskModal,
    openEditTaskModal,
    closeTaskModal,
    applyFormDatePreset,
    saveTaskModal,
    handleToggleTask,
    handleRequestDelete,
  } = useTasks();

  const [expandTodo, setExpandTodo] = useState(true);
  const [expandProgress, setExpandProgress] = useState(true);
  const [expandDone, setExpandDone] = useState(false);

  const todoTasks = tasks.filter((item) => item.status === 'open');
  const inProgressTasks = tasks.filter((item) => item.status === 'in_progress');
  const completedTasks = tasks.filter((item) => item.status === 'done');
  const donePct =
    tasks.length > 0
      ? Math.round((completedTasks.length / tasks.length) * 100)
      : 0;

  const editingTaskObj = editingTaskId
    ? tasks.find((t) => t.id === editingTaskId) ?? null
    : null;

  return (
    <View
      style={[
        styles.safeArea,
        { paddingTop: Math.max(insets.top, 12) + 12 },
      ]}
    >
      <View style={styles.screenContainer}>
        <TasksHero
          activeCount={activeCount}
          donePct={donePct}
          styles={styles}
          primaryTextColor={palette.primaryText}
          onCreateTask={() => openNewTaskModal('open')}
        />

        {/* Soft Search Bar with Integrated Sort Toggle */}
        <View style={styles.toolbarRow}>
          <View style={styles.searchBox}>
            <AppIcon name="search" color={palette.muted} size={17} />
            <TextInput
              accessibilityLabel="Search tasks"
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search tasks"
              placeholderTextColor={palette.muted}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.searchInput}
            />
            {searchQuery ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                hitSlop={6}
                onPress={() => setSearchQuery('')}
              >
                <AppIcon name="x" color={palette.muted} size={16} />
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={() =>
                setSortBy((prev) =>
                  prev === 'due_date' ? 'priority' : 'due_date'
                )
              }
              style={({ pressed }) => [
                styles.inlineSortBtn,
                pressed && styles.newTaskButtonPressed,
              ]}
            >
              <Text style={styles.sortChipText}>
                {sortBy === 'due_date' ? 'Due' : 'Priority'}
              </Text>
              <AppIcon name="chevron-down" color={palette.primary} size={13} />
            </Pressable>
          </View>
        </View>

        {/* High-Contrast Tag Filter Pills */}
        {allTags.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tagsScroll}
            style={{ flexGrow: 0 }}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() => setSelectedTag(null)}
              style={[
                styles.filterChip,
                selectedTag === null && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipLabel,
                  selectedTag === null && styles.filterChipLabelActive,
                ]}
              >
                All
              </Text>
            </Pressable>
            {allTags.map((tag) => {
              const active = selectedTag === tag;
              return (
                <Pressable
                  key={tag}
                  accessibilityRole="button"
                  onPress={() => setSelectedTag(active ? null : tag)}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                >
                  <Text
                    style={[
                      styles.filterChipLabel,
                      active && styles.filterChipLabelActive,
                    ]}
                  >
                    #{tag}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {errorMessage ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator color={palette.primary} size="large" />
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <TaskSectionCard
              title="To Do"
              dotStyle={styles.statusDotTodo}
              items={todoTasks}
              expanded={expandTodo}
              onToggleExpand={() => setExpandTodo((v) => !v)}
              onQuickAdd={() => openNewTaskModal('open')}
              onEdit={openEditTaskModal}
              onToggleTask={handleToggleTask}
              styles={styles}
              mutedColor={palette.muted}
            />

            <TaskSectionCard
              title="In Progress"
              dotStyle={styles.statusDotProgress}
              items={inProgressTasks}
              expanded={expandProgress}
              onToggleExpand={() => setExpandProgress((v) => !v)}
              onQuickAdd={() => openNewTaskModal('in_progress')}
              onEdit={openEditTaskModal}
              onToggleTask={handleToggleTask}
              styles={styles}
              mutedColor={palette.muted}
            />

            <TaskSectionCard
              title="Completed"
              dotStyle={styles.statusDotDone}
              items={completedTasks}
              expanded={expandDone}
              onToggleExpand={() => setExpandDone((v) => !v)}
              onQuickAdd={() => openNewTaskModal('done')}
              onEdit={openEditTaskModal}
              onToggleTask={handleToggleTask}
              styles={styles}
              mutedColor={palette.muted}
            />
          </ScrollView>
        )}
      </View>

      <TaskFormModal
        visible={modalOpen}
        isEditing={Boolean(editingTaskId)}
        isSaving={isSaving}
        title={formTitle}
        onChangeTitle={setFormTitle}
        description={formDescription}
        onChangeDescription={setFormDescription}
        dueDate={formDueDate}
        onChangeDueDate={setFormDueDate}
        onApplyDatePreset={applyFormDatePreset}
        priority={formPriority}
        onChangePriority={setFormPriority}
        status={formStatus}
        onChangeStatus={setFormStatus}
        tagsText={formTagsText}
        onChangeTagsText={setFormTagsText}
        errorMessage={formError}
        onClose={closeTaskModal}
        onSave={() => {
          void saveTaskModal();
        }}
        onDelete={
          editingTaskObj ? () => handleRequestDelete(editingTaskObj) : undefined
        }
      />
    </View>
  );
}
