// RESPONSIBILITY: TypeORM migration creating public.superadmin_features_overview_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminFeaturesOverviewCreateRecordsTable1796477300002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates the operational superadmin_features_overview_records table used by SuperadminFeaturesOverviewSearchRepository.
 */
export class SuperadminFeaturesOverviewCreateRecordsTable1796477300002 implements MigrationInterface {
  name = 'SuperadminFeaturesOverviewCreateRecordsTable1796477300002';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_features_overview_records (
        module_id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_features_overview_records_deleted_at"
      ON public.superadmin_features_overview_records (deleted_at)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_superadmin_features_overview_records_deleted_at"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_features_overview_records`);
  }
}
