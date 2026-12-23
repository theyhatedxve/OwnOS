import { getActiveDatabase } from '../database/connection';

export type DashboardCounts = {
  openTasks: number;
  savedNotes: number;
  upcomingEvents: number;
  totalFolders: number;
  activeWallets: number;
  pendingBills: number;
  activeMedications: number;
  dosesDueToday: number;
  vaultItems: number;
  favoriteCount: number;
};

export const EMPTY_DASHBOARD_COUNTS: DashboardCounts = {
  openTasks: 0,
  savedNotes: 0,
  upcomingEvents: 0,
  totalFolders: 0,
  activeWallets: 0,
  pendingBills: 0,
  activeMedications: 0,
  dosesDueToday: 0,
  vaultItems: 0,
  favoriteCount: 0,
};

const DASHBOARD_COUNTS_SQL = `
  SELECT
    (SELECT COUNT(*) FROM tasks WHERE deleted_at IS NULL AND status IN ('open', 'in_progress')) AS openTasks,
    (SELECT COUNT(*) FROM notes WHERE deleted_at IS NULL) AS savedNotes,
    (SELECT COUNT(*) FROM calendar_events WHERE deleted_at IS NULL AND end_at >= ?) AS upcomingEvents,
    (SELECT COUNT(*) FROM folders WHERE deleted_at IS NULL) AS totalFolders,
    (SELECT COUNT(*) FROM financial_accounts WHERE deleted_at IS NULL AND is_archived = 0) AS activeWallets,
    (SELECT COUNT(*) FROM recurring_occurrences o
      JOIN recurring_rules r ON r.id = o.recurring_rule_id
      WHERE o.status = 'pending' AND o.deleted_at IS NULL AND r.deleted_at IS NULL) AS pendingBills,
    (SELECT COUNT(*) FROM medications WHERE deleted_at IS NULL AND is_active = 1) AS activeMedications,
    (SELECT COUNT(*) FROM dose_occurrences
      WHERE deleted_at IS NULL AND status = 'scheduled'
        AND scheduled_at >= ? AND scheduled_at <= ?) AS dosesDueToday,
    (SELECT COUNT(*) FROM vault_items WHERE deleted_at IS NULL) AS vaultItems,
    (SELECT COUNT(*) FROM favorites WHERE deleted_at IS NULL) AS favoriteCount;
`;

export async function loadDashboardCounts(): Promise<DashboardCounts> {
  const db = getActiveDatabase();
  if (!db) return EMPTY_DASHBOARD_COUNTS;

  const now = Date.now();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startMs = startOfToday.getTime();
  const endMs = startMs + 24 * 60 * 60 * 1000 - 1;

  try {
    const row = await db.getFirstAsync<DashboardCounts>(
      DASHBOARD_COUNTS_SQL,
      now,
      startMs,
      endMs
    );
    if (!row) return EMPTY_DASHBOARD_COUNTS;

    return {
      openTasks: Number(row.openTasks) || 0,
      savedNotes: Number(row.savedNotes) || 0,
      upcomingEvents: Number(row.upcomingEvents) || 0,
      totalFolders: Number(row.totalFolders) || 0,
      activeWallets: Number(row.activeWallets) || 0,
      pendingBills: Number(row.pendingBills) || 0,
      activeMedications: Number(row.activeMedications) || 0,
      dosesDueToday: Number(row.dosesDueToday) || 0,
      vaultItems: Number(row.vaultItems) || 0,
      favoriteCount: Number(row.favoriteCount) || 0,
    };
  } catch {
    return EMPTY_DASHBOARD_COUNTS;
  }
}
