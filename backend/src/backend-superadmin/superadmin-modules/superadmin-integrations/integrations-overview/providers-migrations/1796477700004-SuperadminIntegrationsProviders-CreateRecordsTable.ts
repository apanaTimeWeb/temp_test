// RESPONSIBILITY: TypeORM migration creating public.superadmin_integrations_providers_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminIntegrationsProvidersCreateRecordsTable1796477700004 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_integrations_providers_records.
 */
export class SuperadminIntegrationsProvidersCreateRecordsTable1796477700004 implements MigrationInterface {
  name = 'SuperadminIntegrationsProvidersCreateRecordsTable1796477700004';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_integrations_providers_records (
        provider_key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_integrations_providers_records_deleted"
      ON public.superadmin_integrations_providers_records (deleted_at)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_superadmin_integrations_providers_records_deleted"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_integrations_providers_records`);
  }
}
