import { getActiveDatabase } from '../database/connection';
import { runInTransaction } from '../database/transactions';
import {
  cancelOwnerReminders,
  hasActiveOwnerReminder,
  reconcileOwnerReminder,
} from '../notifications/reminderJobs';
import { createRecordId } from '../utils/id';
import { fail, ok, type ActionResult } from '../utils/result';
import {
  decodeDescriptionWithTags,
  encodeDescriptionWithTags,
  getDeviceTimezone,
  intToPriority,
  MAX_CHECKLIST_LABEL_LENGTH,
  MAX_TASK_DESCRIPTION_LENGTH,
  MAX_TASK_TITLE_LENGTH,
  priorityToInt,
  type TaskChecklistItem,
  type TaskDetail,
  type TaskPriority,
  type TaskSummary,
  type TaskStatus,
} from './taskLogic';

type TaskSummaryRow = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: number;
  due_at: number | null;
  due_timezone: string | null;
  completed_at: number | null;
  created_at: number;
  updated_at: number;
  checklist_total: number;
  checklist_done: number;
};

type TaskRow = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: number;
  due_at: number | null;
  due_timezone: string | null;
  completed_at: number | null;
};

type ChecklistRow = {
  id: string;
  label: string;
  is_done: number;
  sort_order: number;
};

export type SaveTaskInput = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority?: TaskPriority;
  tags?: string[];
  dueAt: number | null;
  checklist: TaskChecklistItem[];
  reminderEnabled: boolean;
};

export type SaveTaskOutput = {
  id: string;
  reminderWarning?: string;
};

function normalizeStatus(raw: string): TaskStatus {
  if (raw === 'in_progress') return 'in_progress';
  if (raw === 'done') return 'done';
  return 'open';
}

export async function listTasks(): Promise<ActionResult<TaskSummary[]>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const rows = await db.getAllAsync<TaskSummaryRow>(
      `SELECT
         t.id,
         t.title,
         t.description,
         t.status,
         t.priority,
         t.due_at,
         t.due_timezone,
         t.completed_at,
         t.created_at,
         t.updated_at,
         (SELECT COUNT(*) FROM task_checklist_items c
          WHERE c.task_id = t.id AND c.deleted_at IS NULL) AS checklist_total,
         (SELECT COUNT(*) FROM task_checklist_items c
          WHERE c.task_id = t.id AND c.deleted_at IS NULL AND c.is_done = 1) AS checklist_done
       FROM tasks t
       WHERE t.deleted_at IS NULL AND t.status != 'archived'
       ORDER BY
         CASE WHEN t.status = 'done' THEN 1 ELSE 0 END ASC,
         CASE WHEN t.due_at IS NULL THEN 1 ELSE 0 END ASC,
         t.due_at ASC,
         t.updated_at DESC;`
    );

    return ok(
      rows.map((row) => {
        const decoded = decodeDescriptionWithTags(row.description);
        return {
          id: row.id,
          title: row.title,
          description: decoded.description || null,
          status: normalizeStatus(row.status),
          priority: intToPriority(row.priority),
          tags: decoded.tags,
          dueAt: row.due_at,
          dueTimezone: row.due_timezone,
          completedAt: row.completed_at,
          checklistTotal: Number(row.checklist_total) || 0,
          checklistDone: Number(row.checklist_done) || 0,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        };
      })
    );
  } catch {
    return fail('Could not load tasks.');
  }
}

export async function getTaskDetail(
  id: string
): Promise<ActionResult<TaskDetail | null>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  try {
    const taskRow = await db.getFirstAsync<TaskRow>(
      `SELECT id, title, description, status, priority, due_at, due_timezone, completed_at
       FROM tasks
       WHERE id = ? AND deleted_at IS NULL AND status != 'archived'
       LIMIT 1;`,
      id
    );

    if (!taskRow) return ok(null);

    const checklistRows = await db.getAllAsync<ChecklistRow>(
      `SELECT id, label, is_done, sort_order
       FROM task_checklist_items
       WHERE task_id = ? AND deleted_at IS NULL
       ORDER BY sort_order ASC, created_at ASC;`,
      id
    );

    const reminderEnabled = await hasActiveOwnerReminder('task', id);
    const decoded = decodeDescriptionWithTags(taskRow.description);

    return ok({
      id: taskRow.id,
      title: taskRow.title,
      description: decoded.description,
      status: normalizeStatus(taskRow.status),
      priority: intToPriority(taskRow.priority),
      tags: decoded.tags,
      dueAt: taskRow.due_at,
      dueTimezone: taskRow.due_timezone,
      completedAt: taskRow.completed_at,
      checklist: checklistRows.map((item) => ({
        id: item.id,
        label: item.label,
        isDone: item.is_done === 1,
        sortOrder: item.sort_order,
      })),
      reminderEnabled,
    });
  } catch {
    return fail('Could not load task details.');
  }
}

export async function saveTaskWithChecklist(
  input: SaveTaskInput
): Promise<ActionResult<SaveTaskOutput>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const cleanTitle = input.title.trim();
  if (!cleanTitle || cleanTitle.length > MAX_TASK_TITLE_LENGTH) {
    return fail(`Task title must be 1–${MAX_TASK_TITLE_LENGTH} characters.`);
  }

  const encodedDescription = encodeDescriptionWithTags(
    input.description,
    input.tags ?? []
  ).slice(0, MAX_TASK_DESCRIPTION_LENGTH);

  const priorityInt = priorityToInt(input.priority ?? 'medium');

  const cleanChecklist = input.checklist
    .map((item, index) => ({
      id: item.id || createRecordId(),
      label: item.label.trim().slice(0, MAX_CHECKLIST_LABEL_LENGTH),
      isDone: item.isDone,
      sortOrder: index,
    }))
    .filter((item) => item.label.length > 0);

  const now = Date.now();
  const timezone = input.dueAt !== null ? getDeviceTimezone() : null;
  const completedAt = input.status === 'done' ? now : null;

  const txResult = await runInTransaction(db, async (txn) => {
    await txn.runAsync(
      `INSERT INTO tasks (
         id, created_at, updated_at, deleted_at,
         title, description, status, priority,
         due_at, due_timezone, completed_at, sort_order, parent_task_id
       ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, 0, NULL)
       ON CONFLICT(id) DO UPDATE SET
         updated_at = excluded.updated_at,
         deleted_at = NULL,
         title = excluded.title,
         description = excluded.description,
         status = excluded.status,
         priority = excluded.priority,
         due_at = excluded.due_at,
         due_timezone = excluded.due_timezone,
         completed_at = CASE
           WHEN excluded.status = 'done' THEN COALESCE(tasks.completed_at, excluded.completed_at)
           ELSE NULL
         END;`,
      input.id,
      now,
      now,
      cleanTitle,
      encodedDescription || null,
      input.status,
      priorityInt,
      input.dueAt,
      timezone,
      completedAt
    );

    // Soft-delete removed checklist items, then upsert active checklist rows in order.
    await txn.runAsync(
      `UPDATE task_checklist_items
       SET deleted_at = ?, updated_at = ?
       WHERE task_id = ? AND deleted_at IS NULL;`,
      now,
      now,
      input.id
    );

    for (const item of cleanChecklist) {
      await txn.runAsync(
        `INSERT INTO task_checklist_items (
           id, created_at, updated_at, deleted_at,
           task_id, label, is_done, sort_order
         ) VALUES (?, ?, ?, NULL, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           updated_at = excluded.updated_at,
           deleted_at = NULL,
           label = excluded.label,
           is_done = excluded.is_done,
           sort_order = excluded.sort_order;`,
        item.id,
        now,
        now,
        input.id,
        item.label,
        item.isDone ? 1 : 0,
        item.sortOrder
      );
    }
  });

  if (!txResult.ok) return txResult;

  const shouldScheduleReminder =
    input.reminderEnabled && input.status !== 'done' && input.dueAt !== null;

  const reminderResult = await reconcileOwnerReminder({
    ownerType: 'task',
    ownerId: input.id,
    kind: 'due_reminder',
    fireAtMs: input.dueAt,
    timezone: timezone ?? getDeviceTimezone(),
    enabled: shouldScheduleReminder,
  });

  if (!reminderResult.ok) {
    return ok({ id: input.id, reminderWarning: reminderResult.error });
  }

  return ok({
    id: input.id,
    reminderWarning: reminderResult.data.warning,
  });
}

export async function toggleTaskCompletion(
  task: TaskSummary
): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const nextStatus: TaskStatus = task.status === 'done' ? 'open' : 'done';
  const now = Date.now();
  const completedAt = nextStatus === 'done' ? now : null;

  try {
    await db.runAsync(
      `UPDATE tasks
       SET status = ?, completed_at = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL;`,
      nextStatus,
      completedAt,
      now,
      task.id
    );

    if (nextStatus === 'done') {
      await cancelOwnerReminders('task', task.id);
    }

    return ok();
  } catch {
    return fail('Could not update task status.');
  }
}

export async function softDeleteTask(id: string): Promise<ActionResult<void>> {
  const db = getActiveDatabase();
  if (!db) return fail('Database is locked.');

  const now = Date.now();
  try {
    await db.runAsync(
      'UPDATE tasks SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL;',
      now,
      now,
      id
    );
    await cancelOwnerReminders('task', id);
    return ok();
  } catch {
    return fail('Could not delete task.');
  }
}
