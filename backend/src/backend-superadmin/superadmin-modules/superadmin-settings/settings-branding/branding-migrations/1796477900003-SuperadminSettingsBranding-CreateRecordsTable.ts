// RESPONSIBILITY: TypeORM migration creating public.superadmin_settings_branding_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSettingsBrandingCreateRecordsTable1796477900003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_settings_branding_records.
 */
export class SuperadminSettingsBrandingCreateRecordsTable1796477900003 implements MigrationInterface {
  name = 'SuperadminSettingsBrandingCreateRecordsTable1796477900003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_settings_branding_records (
        branding_key text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_settings_branding_records`);
  }
}
