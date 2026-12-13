// RESPONSIBILITY: TypeORM migration creating public.superadmin_notifications_dispatch_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminNotificationsOverviewDispatchCreateRecordsTable1796479500003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_notifications_dispatch_records.
 */
export class SuperadminNotificationsOverviewDispatchCreateRecordsTable1796479500003 implements MigrationInterface {
  name = 'SuperadminNotificationsOverviewDispatchCreateRecordsTable1796479500003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_notifications_dispatch_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_notifications_dispatch_records_updated"
      ON public.superadmin_notifications_dispatch_records (updated_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_notifications_dispatch_records_updated"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_notifications_dispatch_records`);
  }
}
