// RESPONSIBILITY: Additive migration adding workflow metadata columns to superadmin_import_migration_batches and severity metadata to superadmin_import_migration_errors.
// FLOW: migration runner -> SuperadminImportMigrationAddBatchWorkflowColumns1796479600023 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminImportMigrationAddBatchWorkflowColumns1796479600023 implements MigrationInterface {
  public readonly name = 'SuperadminImportMigrationAddBatchWorkflowColumns1796479600023';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_import_migration_batches
        ADD COLUMN IF NOT EXISTS batch_number text NULL,
        ADD COLUMN IF NOT EXISTS original_file_name text NULL,
        ADD COLUMN IF NOT EXISTS file_size_bytes bigint NULL,
        ADD COLUMN IF NOT EXISTS duplicate_strategy text NULL,
        ADD COLUMN IF NOT EXISTS total_records integer NULL,
        ADD COLUMN IF NOT EXISTS imported_records integer NULL,
        ADD COLUMN IF NOT EXISTS failed_records integer NULL,
        ADD COLUMN IF NOT EXISTS duplicate_records integer NULL,
        ADD COLUMN IF NOT EXISTS rollback_snapshot_id uuid NULL,
        ADD COLUMN IF NOT EXISTS completed_at timestamptz NULL,
        ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_import_migration_batches_status_created"
      ON public.superadmin_import_migration_batches (status, created_at DESC)
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_import_migration_errors
        ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'ERROR',
        ADD COLUMN IF NOT EXISTS duplicate_identifier text NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_import_migration_errors
        DROP COLUMN IF EXISTS duplicate_identifier,
        DROP COLUMN IF EXISTS severity
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_superadmin_import_migration_batches_status_created"`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_import_migration_batches
        DROP COLUMN IF EXISTS metadata,
        DROP COLUMN IF EXISTS completed_at,
        DROP COLUMN IF EXISTS rollback_snapshot_id,
        DROP COLUMN IF EXISTS duplicate_records,
        DROP COLUMN IF EXISTS failed_records,
        DROP COLUMN IF EXISTS imported_records,
        DROP COLUMN IF EXISTS total_records,
        DROP COLUMN IF EXISTS duplicate_strategy,
        DROP COLUMN IF EXISTS file_size_bytes,
        DROP COLUMN IF EXISTS original_file_name,
        DROP COLUMN IF EXISTS batch_number
    `);
  }
}
