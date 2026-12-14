// RESPONSIBILITY: TypeORM migration creating public.superadmin_integration_entitlements_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminIntegrationEntitlementsPlanAccessCreateRecordsTable1796477700003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_integration_entitlements_records.
 */
export class SuperadminIntegrationEntitlementsPlanAccessCreateRecordsTable1796477700003 implements MigrationInterface {
  name = 'SuperadminIntegrationEntitlementsPlanAccessCreateRecordsTable1796477700003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_integration_entitlements_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_integration_entitlements_records_deleted"
      ON public.superadmin_integration_entitlements_records (deleted_at)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_superadmin_integration_entitlements_records_deleted"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_integration_entitlements_records`);
  }
}
