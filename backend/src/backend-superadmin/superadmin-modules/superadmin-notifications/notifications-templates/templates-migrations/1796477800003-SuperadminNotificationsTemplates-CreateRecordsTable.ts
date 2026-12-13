// RESPONSIBILITY: TypeORM migration creating public.superadmin_notifications_templates_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminNotificationsTemplatesCreateRecordsTable1796477800003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_notifications_templates_records.
 */
export class SuperadminNotificationsTemplatesCreateRecordsTable1796477800003 implements MigrationInterface {
  name = 'SuperadminNotificationsTemplatesCreateRecordsTable1796477800003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_notifications_templates_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_notifications_templates_records_updated"
      ON public.superadmin_notifications_templates_records (updated_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_notifications_templates_records_updated"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_notifications_templates_records`);
  }
}
