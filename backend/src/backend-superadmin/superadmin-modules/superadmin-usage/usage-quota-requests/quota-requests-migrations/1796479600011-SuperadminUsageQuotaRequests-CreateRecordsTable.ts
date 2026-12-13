// RESPONSIBILITY: TypeORM migration for public.superadmin_usage_quota_requests_records (Gate 5 Option B).

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminUsageQuotaRequestsCreateRecordsTable1796479600011 implements MigrationInterface {
  name = 'SuperadminUsageQuotaRequestsCreateRecordsTable1796479600011';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_usage_quota_requests_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_usage_quota_requests_records_active_updated"
      ON public.superadmin_usage_quota_requests_records (updated_at DESC)
      WHERE deleted_at IS NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS public."IDX_superadmin_usage_quota_requests_records_active_updated"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_usage_quota_requests_records`);
  }
}
