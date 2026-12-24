// RESPONSIBILITY: Drops 9 empty redundant conditional placeholder tables across superadmin-data (safety-checks row count = 0 before dropping; child-before-parent order).
// FLOW: run-master-migrations -> up() -> safety check -> DROP TABLE IF EXISTS (9 empty duplicates)

import type { MigrationInterface, QueryRunner } from 'typeorm';

const UNUSED_EMPTY_DUPLICATE_TABLES = [
  'superadmin_import_validation_issues',
  'superadmin_import_batches',
  'superadmin_import_preflights',
  'superadmin_restore_drills',
  'superadmin_restore_executions',
  'superadmin_backup_snapshots',
  'superadmin_backup_executions',
  'superadmin_backup_schedules',
  'superadmin_export_jobs',
] as const;

export class SuperadminBackupOperationsDropUnusedDataDuplicateTables1796600000081 implements MigrationInterface {
  name = 'SuperadminBackupOperationsDropUnusedDataDuplicateTables1796600000081';

  public async up(q: QueryRunner): Promise<void> {
    for (const table of UNUSED_EMPTY_DUPLICATE_TABLES) {
      const exists = (await q.query(
        `SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = $1 LIMIT 1`,
        [table],
      )) as Array<unknown>;
      if (exists.length === 0) continue;
      const rows = (await q.query(`SELECT COUNT(*)::int AS cnt FROM public."${table}"`)) as Array<{ cnt: number }>;
      const count = Number(rows[0]?.cnt ?? 0);
      if (count > 0) {
        throw new Error(`Refusing to drop non-empty table public.${table} (rows=${count})`);
      }
      await q.query(`DROP TABLE IF EXISTS public."${table}"`);
    }
  }

  public async down(): Promise<void> {
    // Intentionally no-op: original conditional CREATE TABLE migrations remain intact in history for fresh rollbacks.
  }
}
