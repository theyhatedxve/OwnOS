import { useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { getActiveDatabase } from '../database/connection';
import { DEFAULT_CURRENCY_CODE } from '../finance/moneyMath';
import { listMedicationsWithSchedules } from '../medicine/medicineRepository';
import { calculateMedicineSupply } from '../medicine/medicineRules';
import { createRecordId } from '../utils/id';
import {
  formatDateInput,
  getPresetDateString,
  isTaskOverdue,
  parseDueDateTimeInput,
  parseTagsCsv,
  type TaskPriority,
  type TaskStatus,
  type TaskSummary,
} from '../tasks/taskLogic';
import { listTasks, saveTaskWithChecklist } from '../tasks/taskRepository';

export type ScheduleViewMode = 'week' | 'month' | 'year';

export type CalendarIncomeItem = {
  id: string;
  amountMinor: number;
  currencyCode: string;
  occurredAt: number;
  memo: string | null;
};

export type CalendarMedicineRefill = {
  id: string;
  name: string;
  stockUnits: number;
  daysRemaining: number;
  buyDateIso: string;
};

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getStartOfWeek(anchor: Date): Date {
  const d = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  d.setDate(d.getDate() - d.getDay()); // Sunday start
  return d;
}

export type MonthCell = {
  date: Date;
  dateKey: string;
  inCurrentMonth: boolean;
  isToday: boolean;
};

export function buildMonthGrid(anchor: Date): MonthCell[] {
  const todayKey = toDateKey(new Date());
  const firstOfMonth = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(
    anchor.getFullYear(),
    anchor.getMonth(),
    1 - startOffset
  );

  const cells: MonthCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    const key = toDateKey(d);
    cells.push({
      date: d,
      dateKey: key,
      inCurrentMonth: d.getMonth() === anchor.getMonth(),
      isToday: key === todayKey,
    });
  }
  return cells;
}

export function buildWeekDays(anchor: Date): MonthCell[] {
  const todayKey = toDateKey(new Date());
  const start = getStartOfWeek(anchor);
  const cells: MonthCell[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + i
    );
    const key = toDateKey(d);
    cells.push({
      date: d,
      dateKey: key,
      inCurrentMonth: true,
      isToday: key === todayKey,
    });
  }
  return cells;
}

async function loadPostedIncomeItems(): Promise<CalendarIncomeItem[]> {
  const db = getActiveDatabase();
  if (!db) return [];
  try {
    const rows = await db.getAllAsync<{
      id: string;
      amountMinor: number;
      currencyCode: string;
      occurredAt: number;
      memo: string | null;
      sourceKind: string;
    }>(
      `SELECT id, amount_minor AS amountMinor, currency_code AS currencyCode,
              occurred_at AS occurredAt, memo, source_kind AS sourceKind
       FROM financial_transactions
       WHERE deleted_at IS NULL
         AND status = 'posted'
         AND transaction_type = 'income'
       ORDER BY occurred_at DESC;`
    );
    return rows.map((r) => ({
      id: r.id,
      amountMinor: r.sourceKind === 'reversal' ? -r.amountMinor : r.amountMinor,
      currencyCode: r.currencyCode,
      occurredAt: r.occurredAt,
      memo: r.memo,
    }));
  } catch {
    return [];
  }
}

export function useScheduleCalendar() {
  const isFocused = useIsFocused();
  const [viewMode, setViewMode] = useState<ScheduleViewMode>('month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    toDateKey(new Date())
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [tasks, setTasks] = useState<TaskSummary[]>([]);
  const [incomes, setIncomes] = useState<CalendarIncomeItem[]>([]);
  const [medicineRefills, setMedicineRefills] = useState<
    CalendarMedicineRefill[]
  >([]);
  const [isLoading, setIsLoading] = useState(true);

  // Add Task Pop-up Modal state (identical to TasksScreen)
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formDueDate, setFormDueDate] = useState('');
  const [formPriority, setFormPriority] = useState<TaskPriority>('medium');
  const [formStatus, setFormStatus] = useState<TaskStatus>('open');
  const [formTagsText, setFormTagsText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const [tasksRes, incomeList, medsRes] = await Promise.all([
      listTasks(),
      loadPostedIncomeItems(),
      listMedicationsWithSchedules(),
    ]);
    if (tasksRes.ok) setTasks(tasksRes.data);
    setIncomes(incomeList);
    if (medsRes.ok) {
      const refills: CalendarMedicineRefill[] = medsRes.data
        .filter((m) => m.isActive === 1)
        .map((m) => {
          const supply = calculateMedicineSupply(
            m.stockUnits,
            m.refillThreshold,
            m.schedules
          );
          return {
            id: m.id,
            name: m.displayName,
            stockUnits: m.stockUnits,
            daysRemaining: supply.daysRemaining,
            buyDateIso: supply.buyDateIso,
          };
        });
      setMedicineRefills(refills);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (!isFocused) return;
    const t = setTimeout(() => {
      void refresh();
    }, 0);
    return () => clearTimeout(t);
  }, [isFocused, refresh]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.description?.toLowerCase().includes(q) ?? false) ||
        t.tags.some((tag) => tag.includes(q))
    );
  }, [tasks, searchQuery]);

  const filteredIncomes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return incomes;
    return incomes.filter((inc) =>
      (inc.memo?.toLowerCase().includes(q) ?? false) ||
      inc.currencyCode.toLowerCase().includes(q)
    );
  }, [incomes, searchQuery]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskSummary[]>();
    for (const task of filteredTasks) {
      if (task.dueAt === null) continue;
      const key = toDateKey(new Date(task.dueAt));
      const arr = map.get(key) ?? [];
      arr.push(task);
      map.set(key, arr);
    }
    return map;
  }, [filteredTasks]);

  const incomeByDate = useMemo(() => {
    const map = new Map<string, CalendarIncomeItem[]>();
    for (const item of filteredIncomes) {
      const key = toDateKey(new Date(item.occurredAt));
      const arr = map.get(key) ?? [];
      arr.push(item);
      map.set(key, arr);
    }
    return map;
  }, [filteredIncomes]);

  const medicineRefillsByDate = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, CalendarMedicineRefill[]>();
    for (const refill of medicineRefills) {
      if (q && !refill.name.toLowerCase().includes(q)) continue;
      const arr = map.get(refill.buyDateIso) ?? [];
      arr.push(refill);
      map.set(refill.buyDateIso, arr);
    }
    return map;
  }, [medicineRefills, searchQuery]);

  // Period range for summary cards
  const periodStats = useMemo(() => {
    let startMs = 0;
    let endMs = 0;

    if (viewMode === 'week') {
      const s = getStartOfWeek(anchorDate);
      startMs = s.getTime();
      endMs = new Date(
        s.getFullYear(),
        s.getMonth(),
        s.getDate() + 7
      ).getTime();
    } else if (viewMode === 'month') {
      startMs = new Date(
        anchorDate.getFullYear(),
        anchorDate.getMonth(),
        1
      ).getTime();
      endMs = new Date(
        anchorDate.getFullYear(),
        anchorDate.getMonth() + 1,
        1
      ).getTime();
    } else {
      startMs = new Date(anchorDate.getFullYear(), 0, 1).getTime();
      endMs = new Date(anchorDate.getFullYear() + 1, 0, 1).getTime();
    }

    const periodTasks = filteredTasks.filter(
      (t) => t.dueAt !== null && t.dueAt >= startMs && t.dueAt < endMs
    );
    const openCount = periodTasks.filter((t) => t.status !== 'done').length;
    const completedCount = periodTasks.filter(
      (t) => t.status === 'done'
    ).length;

    const currencyCode =
      filteredIncomes[0]?.currencyCode ?? DEFAULT_CURRENCY_CODE;
    const incomeMinor = filteredIncomes
      .filter((i) => i.occurredAt >= startMs && i.occurredAt < endMs)
      .reduce((sum, i) => sum + i.amountMinor, 0);

    const overdueCount = filteredTasks.filter((t) =>
      isTaskOverdue(t.status, t.dueAt)
    ).length;

    const upcomingTasks = filteredTasks
      .filter((t) => t.status !== 'done' && t.dueAt !== null)
      .slice(0, 4);

    return {
      openCount,
      completedCount,
      incomeMinor: Math.max(0, incomeMinor),
      currencyCode,
      overdueCount,
      upcomingTasks,
    };
  }, [anchorDate, viewMode, filteredTasks, filteredIncomes]);

  // Year 12-month summaries
  const yearMonths = useMemo(() => {
    const year = anchorDate.getFullYear();
    const currencyCode =
      filteredIncomes[0]?.currencyCode ?? DEFAULT_CURRENCY_CODE;
    const list = [];
    for (let m = 0; m < 12; m += 1) {
      const startMs = new Date(year, m, 1).getTime();
      const endMs = new Date(year, m + 1, 1).getTime();
      const openTasks = filteredTasks.filter(
        (t) =>
          t.status !== 'done' &&
          t.dueAt !== null &&
          t.dueAt >= startMs &&
          t.dueAt < endMs
      ).length;
      const incomeMinor = filteredIncomes
        .filter((i) => i.occurredAt >= startMs && i.occurredAt < endMs)
        .reduce((sum, i) => sum + i.amountMinor, 0);
      const label = new Date(year, m, 1).toLocaleDateString('en-US', {
        month: 'long',
      });
      list.push({
        monthIndex: m,
        label,
        openTasks,
        incomeMinor: Math.max(0, incomeMinor),
        currencyCode,
      });
    }
    return list;
  }, [anchorDate, filteredTasks, filteredIncomes]);

  function stepPeriod(direction: -1 | 1) {
    setAnchorDate((prev) => {
      if (viewMode === 'week') {
        return new Date(
          prev.getFullYear(),
          prev.getMonth(),
          prev.getDate() + direction * 7
        );
      }
      if (viewMode === 'month') {
        return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
      }
      return new Date(prev.getFullYear() + direction, prev.getMonth(), 1);
    });
  }

  function jumpToToday() {
    const now = new Date();
    setAnchorDate(now);
    setSelectedDateKey(toDateKey(now));
  }

  function openMonthFromYear(monthIndex: number) {
    const next = new Date(anchorDate.getFullYear(), monthIndex, 1);
    setAnchorDate(next);
    setSelectedDateKey(toDateKey(next));
    setViewMode('month');
  }

  function openAddTaskModal(presetDateKey?: string) {
    setFormError(null);
    setFormTitle('');
    setFormDescription('');
    setFormDueDate(presetDateKey ?? selectedDateKey ?? formatDateInput(Date.now()));
    setFormPriority('medium');
    setFormStatus('open');
    setFormTagsText('');
    setTaskModalOpen(true);
  }

  async function saveNewTaskFromCalendar() {
    if (isSavingTask) return;
    if (!formTitle.trim()) {
      setFormError('Enter a task title.');
      return;
    }
    const parsedDue = parseDueDateTimeInput(formDueDate, '');
    if (!parsedDue.ok) {
      setFormError(parsedDue.error);
      return;
    }

    setIsSavingTask(true);
    setFormError(null);
    try {
      const res = await saveTaskWithChecklist({
        id: createRecordId(),
        title: formTitle,
        description: formDescription,
        status: formStatus,
        priority: formPriority,
        tags: parseTagsCsv(formTagsText),
        dueAt: parsedDue.dueAt,
        checklist: [],
        reminderEnabled: false,
      });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
      setTaskModalOpen(false);
      await refresh();
    } finally {
      setIsSavingTask(false);
    }
  }

  const periodHeading = useMemo(() => {
    if (viewMode === 'year') return String(anchorDate.getFullYear());
    if (viewMode === 'month') {
      return anchorDate.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      });
    }
    const start = getStartOfWeek(anchorDate);
    const end = new Date(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + 6
    );
    const s = start.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const e = end.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${s} – ${e}`;
  }, [anchorDate, viewMode]);

  return {
    viewMode,
    setViewMode,
    anchorDate,
    selectedDateKey,
    setSelectedDateKey,
    searchQuery,
    setSearchQuery,
    isLoading,
    monthCells: useMemo(() => buildMonthGrid(anchorDate), [anchorDate]),
    weekCells: useMemo(() => buildWeekDays(anchorDate), [anchorDate]),
    yearMonths,
    tasksByDate,
    incomeByDate,
    medicineRefillsByDate,
    periodHeading,
    periodStats,
    stepPeriod,
    jumpToToday,
    openMonthFromYear,
    // Add Task Modal
    taskModalOpen,
    setTaskModalOpen,
    isSavingTask,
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
    openAddTaskModal,
    applyFormDatePreset: (days: number) =>
      setFormDueDate(getPresetDateString(days)),
    saveNewTaskFromCalendar,
  };
}
