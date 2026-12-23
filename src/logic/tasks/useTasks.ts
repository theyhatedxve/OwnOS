import { router, useIsFocused } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';

import { createRecordId } from '../utils/id';
import {
  confirmTaskDelete,
  formatDateInput,
  getPresetDateString,
  parseDueDateTimeInput,
  parseTagsCsv,
  priorityToInt,
  type TaskPriority,
  type TaskSortBy,
  type TaskStatus,
  type TaskSummary,
} from './taskLogic';
import {
  getTaskDetail,
  listTasks,
  saveTaskWithChecklist,
  softDeleteTask,
  toggleTaskCompletion,
} from './taskRepository';

export function useTasks() {
  const isFocused = useIsFocused();
  const [tasks, setTasks] = useState<TaskSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<TaskSortBy>('due_date');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Add / Edit Task Pop-up Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formPriority, setFormPriority] = useState<TaskPriority>('medium');
  const [formStatus, setFormStatus] = useState<TaskStatus>('open');
  const [formTagsText, setFormTagsText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  async function refreshTasks() {
    const result = await listTasks();
    if (!result.ok) {
      setErrorMessage(result.error);
      setIsLoading(false);
      return;
    }

    setErrorMessage(null);
    setTasks(result.data);
    setIsLoading(false);
  }

  useEffect(() => {
    if (!isFocused) return;

    let isMounted = true;

    async function load() {
      const result = await listTasks();
      if (!isMounted) return;

      if (!result.ok) {
        setErrorMessage(result.error);
      } else {
        setErrorMessage(null);
        setTasks(result.data);
      }
      setIsLoading(false);
    }

    void load();

    return () => {
      isMounted = false;
    };
  }, [isFocused]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const t of tasks) {
      for (const tag of t.tags) set.add(tag);
    }
    return Array.from(set).sort();
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tasks.filter((task) => {
      if (selectedTag && !task.tags.includes(selectedTag)) return false;
      if (!q) return true;
      return (
        task.title.toLowerCase().includes(q) ||
        (task.description?.toLowerCase().includes(q) ?? false) ||
        task.tags.some((t) => t.includes(q))
      );
    });

    if (sortBy === 'priority') {
      return [...list].sort(
        (a, b) => priorityToInt(b.priority) - priorityToInt(a.priority)
      );
    }
    return list;
  }, [tasks, searchQuery, selectedTag, sortBy]);

  function openNewTaskModal(defaultStatus: TaskStatus = 'open') {
    setFormError(null);
    setEditingTaskId(null);
    setFormTitle('');
    setFormDescription('');
    setFormDueDate('');
    setFormPriority('medium');
    setFormStatus(defaultStatus);
    setFormTagsText('');
    setModalOpen(true);
  }

  function openEditTaskModal(task: TaskSummary) {
    setFormError(null);
    setEditingTaskId(task.id);
    setFormTitle(task.title);
    setFormDescription(task.description ?? '');
    setFormDueDate(task.dueAt ? formatDateInput(task.dueAt) : '');
    setFormPriority(task.priority);
    setFormStatus(task.status);
    setFormTagsText(task.tags.join(', '));
    setModalOpen(true);
  }

  function closeTaskModal() {
    setModalOpen(false);
    setEditingTaskId(null);
    setFormError(null);
  }

  function applyFormDatePreset(daysFromToday: number) {
    setFormDueDate(getPresetDateString(daysFromToday));
  }

  async function saveTaskModal() {
    if (isSaving) return;
    if (!formTitle.trim()) {
      setFormError('Enter a task title.');
      return;
    }

    const parsedDue = parseDueDateTimeInput(formDueDate, '');
    if (!parsedDue.ok) {
      setFormError(parsedDue.error);
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      let existingChecklist: {
        id: string;
        label: string;
        isDone: boolean;
        sortOrder: number;
      }[] = [];
      let existingReminder = false;

      if (editingTaskId) {
        const detail = await getTaskDetail(editingTaskId);
        if (detail.ok && detail.data) {
          existingChecklist = detail.data.checklist;
          existingReminder = detail.data.reminderEnabled;
        }
      }

      const result = await saveTaskWithChecklist({
        id: editingTaskId ?? createRecordId(),
        title: formTitle,
        description: formDescription,
        status: formStatus,
        priority: formPriority,
        tags: parseTagsCsv(formTagsText),
        dueAt: parsedDue.dueAt,
        checklist: existingChecklist,
        reminderEnabled: existingReminder,
      });

      if (!result.ok) {
        setFormError(result.error);
        return;
      }

      setModalOpen(false);
      setEditingTaskId(null);
      await refreshTasks();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleTask(task: TaskSummary) {
    const result = await toggleTaskCompletion(task);
    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }
    await refreshTasks();
  }

  function handleRequestDelete(task: TaskSummary) {
    confirmTaskDelete(task.title, async () => {
      const result = await softDeleteTask(task.id);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      if (editingTaskId === task.id) setModalOpen(false);
      await refreshTasks();
    });
  }

  function openTask(taskId: string) {
    router.push(`/tasks/${taskId}`);
  }

  const doneCount = tasks.filter((task) => task.status === 'done').length;
  const activeCount = tasks.length - doneCount;

  return {
    tasks: filteredTasks,
    totalTasksCount: tasks.length,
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
    doneCount,
    // Modal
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
    openTask,
    handleToggleTask,
    handleRequestDelete,
  };
}
