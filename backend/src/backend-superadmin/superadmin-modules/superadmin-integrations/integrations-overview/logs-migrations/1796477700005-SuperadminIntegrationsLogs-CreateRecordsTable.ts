// RESPONSIBILITY: TypeORM migration creating public.superadmin_integrations_logs_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminIntegrationsLogsCreateRecordsTable1796477700005 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_integrations_logs_records.
 */
export class SuperadminIntegrationsLogsCreateRecordsTable1796477700005 implements MigrationInterface {
  name = 'SuperadminIntegrationsLogsCreateRecordsTable1796477700005';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_integrations_logs_records (
        id text PRIMARY KEY,
        provider_key text NOT NULL,
        status_code integer NOT NULL,
        latency_ms integer NOT NULL,
        occurred_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_integrations_logs_records_occurred"
      ON public.superadmin_integrations_logs_records (occurred_at DESC)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_integrations_logs_records_provider"
      ON public.superadmin_integrations_logs_records (provider_key, occurred_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_superadmin_integrations_logs_records_provider"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_superadmin_integrations_logs_records_occurred"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_integrations_logs_records`);
  }
}
