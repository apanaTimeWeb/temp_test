// RESPONSIBILITY: TypeORM migration creating public.superadmin_features_tenant_overrides_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminFeaturesTenantOverridesCreateRecordsTable1796477200004 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates the operational superadmin_features_tenant_overrides_records table used by SuperadminFeaturesTenantOverridesSearchRepository.
 */
export class SuperadminFeaturesTenantOverridesCreateRecordsTable1796477200004 implements MigrationInterface {
  name = 'SuperadminFeaturesTenantOverridesCreateRecordsTable1796477200004';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_features_tenant_overrides_records (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_features_tenant_overrides_records_tenant"
      ON public.superadmin_features_tenant_overrides_records (tenant_id, deleted_at)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_superadmin_features_tenant_overrides_records_tenant"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_features_tenant_overrides_records`);
  }
}
