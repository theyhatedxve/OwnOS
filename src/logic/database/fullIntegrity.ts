import { getActiveDatabase } from './connection';
import { verifyDatabaseIntegrity } from './integrity';
import { verifyFinanceIntegrity } from '../finance/financeIntegrity';
import { verifyMedicineIntegrity } from '../medicine/medicineIntegrity';
import { fail, ok, type ActionResult } from '../utils/result';

export const EXPECTED_SCHEMA_VERSION = 4;

export type IntegrityCheckItem = {
  name: string;
  passed: boolean;
  detail: string;
};

export type FullIntegrityReport = {
  allPassed: boolean;
  schemaVersion: number;
  checks: IntegrityCheckItem[];
};

// Runs all SQLite, migration, Finance, and Medicine integrity checks read-only.
export async function runFullIntegrityCheck(): Promise<
  ActionResult<FullIntegrityReport>
> {
  const db = getActiveDatabase();
  if (!db) return fail('Unlock OwnOS first.');

  const checks: IntegrityCheckItem[] = [];
  let schemaVersion = 0;

  try {
    const versionRow = await db.getFirstAsync<{ maxVersion: number | null }>(
      'SELECT MAX(version) AS maxVersion FROM schema_migrations;'
    );
    schemaVersion = Number(versionRow?.maxVersion) || 0;
    const versionOk = schemaVersion === EXPECTED_SCHEMA_VERSION;
    checks.push({
      name: 'Schema migrations',
      passed: versionOk,
      detail: versionOk
        ? `Schema v${schemaVersion} verified`
        : `Expected schema v${EXPECTED_SCHEMA_VERSION}, found v${schemaVersion}`,
    });

    const sqliteCheck = await verifyDatabaseIntegrity(db);
    checks.push({
      name: 'SQLite & foreign keys',
      passed: sqliteCheck.ok,
      detail: sqliteCheck.ok ? 'PRAGMA integrity & FK checks passed' : sqliteCheck.error,
    });

    const financeCheck = await verifyFinanceIntegrity(db);
    checks.push({
      name: 'Finance ledger invariants',
      passed: financeCheck.ok,
      detail: financeCheck.ok ? 'Transfers, splits & currencies balanced' : financeCheck.error,
    });

    const medicineCheck = await verifyMedicineIntegrity(db);
    checks.push({
      name: 'Medication invariants',
      passed: medicineCheck.ok,
      detail: medicineCheck.ok ? 'Schedules, doses & stock valid' : medicineCheck.error,
    });

    return ok({
      allPassed: checks.every((item) => item.passed),
      schemaVersion,
      checks,
    });
  } catch {
    return fail('Could not complete full integrity check.');
  }
}
