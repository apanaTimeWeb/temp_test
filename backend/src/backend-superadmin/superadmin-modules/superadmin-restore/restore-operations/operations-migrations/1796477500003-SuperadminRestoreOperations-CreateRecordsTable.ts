// RESPONSIBILITY: TypeORM migration creating public.superadmin_restore_operations_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminRestoreOperationsCreateRecordsTable1796477500003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_restore_operations_records.
 */
export class SuperadminRestoreOperationsCreateRecordsTable1796477500003 implements MigrationInterface {
  name = 'SuperadminRestoreOperationsCreateRecordsTable1796477500003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_restore_operations_records (
        id text PRIMARY KEY,
        snapshot_id uuid NOT NULL,
        target_library_id uuid NULL,
        operation_type text NOT NULL,
        status text NOT NULL,
        reason text NOT NULL,
        actor_id text NOT NULL,
        checksum_verified boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_restore_operations_type" CHECK (operation_type IN ('RESTORE', 'SANDBOX_DRILL')),
        CONSTRAINT "CHK_restore_operations_status" CHECK (status IN ('PENDING_VERIFICATION', 'QUEUED', 'RUNNING', 'COMPLETED', 'FAILED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_restore_operations_records_created"
      ON public.superadmin_restore_operations_records (created_at DESC)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_restore_operations_records_snapshot"
      ON public.superadmin_restore_operations_records (snapshot_id)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_restore_operations_records_snapshot"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_restore_operations_records_created"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_restore_operations_records`);
  }
}
