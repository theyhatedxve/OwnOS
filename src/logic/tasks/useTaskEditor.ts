import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { createRecordId } from '../utils/id';
import {
  confirmTaskDelete,
  formatDateInput,
  formatTimeInput,
  getPresetDateString,
  MAX_TASK_TITLE_LENGTH,
  parseDueDateTimeInput,
  type TaskChecklistItem,
  type TaskStatus,
} from './taskLogic';
import {
  getTaskDetail,
  saveTaskWithChecklist,
  softDeleteTask,
} from './taskRepository';

function navigateBackToTasks() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/(tabs)/tasks');
  }
}

export function useTaskEditor(routeTaskId?: string) {
  const isCreatingNew = !routeTaskId || routeTaskId === 'new';
  const [taskId] = useState<string>(() =>
    isCreatingNew ? createRecordId() : routeTaskId
  );

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('open');
  const [dueDateText, setDueDateText] = useState('');
  const [dueTimeText, setDueTimeText] = useState('');
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [checklist, setChecklist] = useState<TaskChecklistItem[]>([]);
  const [newStepText, setNewStepText] = useState('');

  const [isLoading, setIsLoading] = useState(!isCreatingNew);
  const [isSaving, setIsSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isCreatingNew) return;

    let isMounted = true;

    async function loadTask() {
      const result = await getTaskDetail(taskId);
      if (!isMounted) return;

      if (!result.ok) {
        setErrorMessage(result.error);
        setIsLoading(false);
        return;
      }

      if (!result.data) {
        setNotFound(true);
        setIsLoading(false);
        return;
      }

      setTitle(result.data.title);
      setDescription(result.data.description);
      setStatus(result.data.status);
      setChecklist(result.data.checklist);
      setReminderEnabled(result.data.reminderEnabled);

      if (result.data.dueAt !== null) {
        setDueDateText(formatDateInput(result.data.dueAt));
        setDueTimeText(formatTimeInput(result.data.dueAt));
      }

      setIsLoading(false);
    }

    loadTask();

    return () => {
      isMounted = false;
    };
  }, [isCreatingNew, taskId]);

  function applyDatePreset(daysFromToday: number) {
    setDueDateText(getPresetDateString(daysFromToday));
    if (!dueTimeText.trim()) {
      setDueTimeText('09:00');
    }
  }

  function clearDueDate() {
    setDueDateText('');
    setDueTimeText('');
    setReminderEnabled(false);
  }

  function handleAddChecklistStep() {
    const cleanLabel = newStepText.trim();
    if (!cleanLabel) return;

    const newItem: TaskChecklistItem = {
      id: createRecordId(),
      label: cleanLabel,
      isDone: false,
      sortOrder: checklist.length,
    };

    setChecklist((current) => [...current, newItem]);
    setNewStepText('');
  }

  function handleToggleChecklistStep(stepId: string) {
    setChecklist((current) =>
      current.map((item) =>
        item.id === stepId ? { ...item, isDone: !item.isDone } : item
      )
    );
  }

  function handleRemoveChecklistStep(stepId: string) {
    setChecklist((current) => current.filter((item) => item.id !== stepId));
  }

  async function handleSave() {
    if (isSaving) return;
    setErrorMessage(null);

    const cleanTitle = title.trim();
    if (!cleanTitle || cleanTitle.length > MAX_TASK_TITLE_LENGTH) {
      setErrorMessage(
        `Enter a task title (1–${MAX_TASK_TITLE_LENGTH} characters).`
      );
      return;
    }

    const parsedDue = parseDueDateTimeInput(dueDateText, dueTimeText);
    if (!parsedDue.ok) {
      setErrorMessage(parsedDue.error);
      return;
    }

    // Include any typed checklist step the user has not pressed "Add" on yet.
    const pendingLabel = newStepText.trim();
    const fullChecklist = pendingLabel
      ? [
          ...checklist,
          {
            id: createRecordId(),
            label: pendingLabel,
            isDone: false,
            sortOrder: checklist.length,
          },
        ]
      : checklist;

    setIsSaving(true);
    const result = await saveTaskWithChecklist({
      id: taskId,
      title: cleanTitle,
      description,
      status,
      dueAt: parsedDue.dueAt,
      checklist: fullChecklist,
      reminderEnabled: reminderEnabled && parsedDue.dueAt !== null,
    });
    setIsSaving(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    if (result.data.reminderWarning) {
      Alert.alert('Task saved', result.data.reminderWarning, [
        { text: 'OK', onPress: navigateBackToTasks },
      ]);
      return;
    }

    navigateBackToTasks();
  }

  function handleDelete() {
    if (isCreatingNew) {
      navigateBackToTasks();
      return;
    }

    confirmTaskDelete(title.trim() || 'this task', async () => {
      const result = await softDeleteTask(taskId);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      navigateBackToTasks();
    });
  }

  return {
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
    goBackToList: navigateBackToTasks,
  };
}
