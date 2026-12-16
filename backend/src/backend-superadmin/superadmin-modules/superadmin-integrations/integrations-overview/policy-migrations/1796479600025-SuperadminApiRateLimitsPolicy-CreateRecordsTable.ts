// RESPONSIBILITY: TypeORM migration creating public.superadmin_api_rate_limits_records operational table.
// FLOW: TypeORM migration runner -> SuperadminApiRateLimitsPolicyCreateRecordsTable1796479600025 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminApiRateLimitsPolicyCreateRecordsTable1796479600025
  implements MigrationInterface
{
  name = 'SuperadminApiRateLimitsPolicyCreateRecordsTable1796479600025';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_api_rate_limits_records (
        plan_code TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_api_rate_limits_records_active"
      ON public.superadmin_api_rate_limits_records (plan_code)
      WHERE deleted_at IS NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS public."IDX_superadmin_api_rate_limits_records_active"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_api_rate_limits_records`);
  }
}
