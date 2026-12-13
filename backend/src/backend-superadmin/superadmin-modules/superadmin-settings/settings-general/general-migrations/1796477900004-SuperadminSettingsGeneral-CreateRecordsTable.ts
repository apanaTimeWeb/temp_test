// RESPONSIBILITY: TypeORM migration creating public.superadmin_settings_general_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSettingsGeneralCreateRecordsTable1796477900004 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_settings_general_records.
 */
export class SuperadminSettingsGeneralCreateRecordsTable1796477900004 implements MigrationInterface {
  name = 'SuperadminSettingsGeneralCreateRecordsTable1796477900004';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_settings_general_records (
        settings_key text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_settings_general_records`);
  }
}
