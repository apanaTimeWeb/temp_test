// RESPONSIBILITY: Creates MASTER_DB table superadmin_backup_operations_records used by backup-operations and data-resilience-posture.
// FLOW: migration runner -> SuperadminBackupOperationsCreateRecordsTable1796479600019 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBackupOperationsCreateRecordsTable1796479600019 implements MigrationInterface {
  public readonly name = 'SuperadminBackupOperationsCreateRecordsTable1796479600019';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public."superadmin_backup_operations_records" (
        "id" text PRIMARY KEY,
        "payload" jsonb NOT NULL,
        "updated_at" timestamptz NOT NULL DEFAULT NOW(),
        "deleted_at" timestamptz
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_backup_ops_records_updated"
      ON public."superadmin_backup_operations_records" ("updated_at" DESC)
      WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_backup_ops_records_updated"');
    await queryRunner.query('DROP TABLE IF EXISTS public."superadmin_backup_operations_records"');
  }
}
