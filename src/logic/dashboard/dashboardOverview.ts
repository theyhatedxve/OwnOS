import { getActiveDatabase } from '../database/connection';
import { DEFAULT_CURRENCY_CODE } from '../finance/moneyMath';
import { listVaultItems } from '../vault/vaultRepository';

export type IncomeMonthPoint = {
  key: string;
  label: string;
  amountMinor: number;
};

export type DashboardCredentialPreview = {
  id: string;
  title: string;
  typeLabel: string;
};

export type DashboardUpcomingTask = {
  id: string;
  title: string;
  dueDateLabel: string;
  urgency: 'overdue' | 'soon' | 'normal';
};

export type DashboardOverviewData = {
  overdueTaskCount: number;
  incomeCurrency: string;
  thisMonthIncomeMinor: number;
  allTimeIncomeMinor: number;
  monthlyIncomeSeries: IncomeMonthPoint[];
  recentCredentials: DashboardCredentialPreview[];
  upcomingTasks: DashboardUpcomingTask[];
  lastBackupAt: number | null;
  hasRecoveryCode: boolean;
};

const TYPE_LABELS: Record<string, string> = {
  login: 'Login · Hidden',
  secure_note: 'Secure note · Hidden',
  card: 'Card · Hidden',
  other: 'Private record · Hidden',
};

function buildLastSixMonths(now: Date): IncomeMonthPoint[] {
  const points: IncomeMonthPoint[] = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    points.push({ key, label, amountMinor: 0 });
  }
  return points;
}

export const EMPTY_DASHBOARD_OVERVIEW: DashboardOverviewData = {
  overdueTaskCount: 0,
  incomeCurrency: DEFAULT_CURRENCY_CODE,
  thisMonthIncomeMinor: 0,
  allTimeIncomeMinor: 0,
  monthlyIncomeSeries: buildLastSixMonths(new Date()),
  recentCredentials: [],
  upcomingTasks: [],
  lastBackupAt: null,
  hasRecoveryCode: false,
};

function formatIsoDate(timestampMs: number): string {
  const d = new Date(timestampMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function loadDashboardOverview(): Promise<DashboardOverviewData> {
  const db = getActiveDatabase();
  const now = new Date();
  const nowMs = now.getTime();
  const series = buildLastSixMonths(now);

  if (!db) {
    return {
      ...EMPTY_DASHBOARD_OVERVIEW,
      monthlyIncomeSeries: series,
    };
  }

  try {
    const startOfMonthMs = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    ).getTime();
    const sixMonthsAgoMs = new Date(
      now.getFullYear(),
      now.getMonth() - 5,
      1
    ).getTime();
    const soonThresholdMs = nowMs + 3 * 24 * 60 * 60 * 1000;

    const [
      overdueRow,
      upcomingRows,
      incomeRows,
      vaultRes,
    ] = await Promise.all([
      db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) AS count
         FROM tasks
         WHERE deleted_at IS NULL
           AND status IN ('open', 'in_progress')
           AND due_at IS NOT NULL
           AND due_at < ?;`,
        nowMs
      ),
      db.getAllAsync<{ id: string; title: string; dueAt: number | null }>(
        `SELECT id, title, due_at AS dueAt
         FROM tasks
         WHERE deleted_at IS NULL
           AND status IN ('open', 'in_progress')
         ORDER BY due_at IS NULL, due_at ASC, created_at DESC
         LIMIT 4;`
      ),
      db.getAllAsync<{
        amountMinor: number;
        currencyCode: string;
        occurredAt: number;
        sourceKind: string;
      }>(
        `SELECT amount_minor AS amountMinor,
                currency_code AS currencyCode,
                occurred_at AS occurredAt,
                source_kind AS sourceKind
         FROM financial_transactions
         WHERE deleted_at IS NULL
           AND status = 'posted'
           AND transaction_type = 'income'
         ORDER BY occurred_at DESC;`
      ),
      listVaultItems(),
    ]);

    const incomeCurrency =
      incomeRows[0]?.currencyCode ?? DEFAULT_CURRENCY_CODE;
    let thisMonthIncomeMinor = 0;
    let allTimeIncomeMinor = 0;

    const bucketMap = new Map<string, IncomeMonthPoint>();
    for (const point of series) {
      bucketMap.set(point.key, point);
    }

    for (const row of incomeRows) {
      if (row.currencyCode !== incomeCurrency) continue;
      const signed =
        row.sourceKind === 'reversal' ? -row.amountMinor : row.amountMinor;
      allTimeIncomeMinor += signed;
      if (row.occurredAt >= startOfMonthMs) {
        thisMonthIncomeMinor += signed;
      }
      if (row.occurredAt >= sixMonthsAgoMs) {
        const d = new Date(row.occurredAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const bucket = bucketMap.get(key);
        if (bucket) {
          bucket.amountMinor += signed;
        }
      }
    }

    const monthlyIncomeSeries = series.map((pt) => ({
      ...pt,
      amountMinor: Math.max(0, pt.amountMinor),
    }));

    const recentCredentials: DashboardCredentialPreview[] = vaultRes.ok
      ? vaultRes.data.slice(0, 3).map((item) => ({
          id: item.id,
          title: item.title,
          typeLabel: TYPE_LABELS[item.itemType] ?? 'Protected record',
        }))
      : [];

    const upcomingTasks: DashboardUpcomingTask[] = upcomingRows.map((task) => {
      let urgency: 'overdue' | 'soon' | 'normal' = 'normal';
      if (task.dueAt !== null) {
        if (task.dueAt < nowMs) urgency = 'overdue';
        else if (task.dueAt <= soonThresholdMs) urgency = 'soon';
      }
      return {
        id: task.id,
        title: task.title,
        dueDateLabel: task.dueAt !== null ? formatIsoDate(task.dueAt) : 'No date',
        urgency,
      };
    });

    const [lastBackupRow, recoveryRow] = await Promise.all([
      db.getFirstAsync<{ ts: number | null }>(
        `SELECT MAX(COALESCE(completed_at, created_at)) AS ts
         FROM backup_history
         WHERE result = 'succeeded' AND deleted_at IS NULL;`
      ),
      db.getFirstAsync<{ key: string }>(
        `SELECT key FROM app_settings WHERE key = 'recovery_code_hash_v1' LIMIT 1;`
      ),
    ]);

    return {
      overdueTaskCount: Number(overdueRow?.count) || 0,
      incomeCurrency,
      thisMonthIncomeMinor: Math.max(0, thisMonthIncomeMinor),
      allTimeIncomeMinor: Math.max(0, allTimeIncomeMinor),
      monthlyIncomeSeries,
      recentCredentials,
      upcomingTasks,
      lastBackupAt: lastBackupRow?.ts ?? null,
      hasRecoveryCode: Boolean(recoveryRow),
    };
  } catch {
    return {
      ...EMPTY_DASHBOARD_OVERVIEW,
      monthlyIncomeSeries: series,
    };
  }
}
