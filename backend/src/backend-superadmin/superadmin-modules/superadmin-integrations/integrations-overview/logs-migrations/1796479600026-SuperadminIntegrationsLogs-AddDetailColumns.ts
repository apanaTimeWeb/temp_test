// RESPONSIBILITY: TypeORM migration adding HTTP metadata columns to public.superadmin_integrations_logs_records.
// FLOW: TypeORM migration runner -> SuperadminIntegrationsLogsAddDetailColumns1796479600026 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminIntegrationsLogsAddDetailColumns1796479600026
  implements MigrationInterface
{
  name = 'SuperadminIntegrationsLogsAddDetailColumns1796479600026';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_integrations_logs_records
      ADD COLUMN IF NOT EXISTS category TEXT NULL,
      ADD COLUMN IF NOT EXISTS direction TEXT NULL,
      ADD COLUMN IF NOT EXISTS method TEXT NULL,
      ADD COLUMN IF NOT EXISTS endpoint TEXT NULL,
      ADD COLUMN IF NOT EXISTS request_id TEXT NULL,
      ADD COLUMN IF NOT EXISTS request_payload JSONB NULL,
      ADD COLUMN IF NOT EXISTS response_payload JSONB NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_integrations_logs_records
      DROP COLUMN IF EXISTS response_payload,
      DROP COLUMN IF EXISTS request_payload,
      DROP COLUMN IF EXISTS request_id,
      DROP COLUMN IF EXISTS endpoint,
      DROP COLUMN IF EXISTS method,
      DROP COLUMN IF EXISTS direction,
      DROP COLUMN IF EXISTS category
    `);
  }
}
