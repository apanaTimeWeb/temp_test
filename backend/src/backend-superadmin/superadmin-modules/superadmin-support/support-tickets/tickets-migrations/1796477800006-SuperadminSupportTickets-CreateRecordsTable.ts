// RESPONSIBILITY: TypeORM migration creating public.superadmin_support_tickets_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSupportTicketsCreateRecordsTable1796477800006 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_support_tickets_records.
 */
export class SuperadminSupportTicketsCreateRecordsTable1796477800006 implements MigrationInterface {
  name = 'SuperadminSupportTicketsCreateRecordsTable1796477800006';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_support_tickets_records (
        id text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_support_tickets_records_updated"
      ON public.superadmin_support_tickets_records (updated_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_support_tickets_records_updated"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_support_tickets_records`);
  }
}
