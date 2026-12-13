// RESPONSIBILITY: TypeORM migration creating public.superadmin_settings_library_config_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSettingsLibraryConfigurationCreateRecordsTable1796477900005 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_settings_library_config_records.
 */
export class SuperadminSettingsLibraryConfigurationCreateRecordsTable1796477900005
  implements MigrationInterface
{
  name = 'SuperadminSettingsLibraryConfigurationCreateRecordsTable1796477900005';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_settings_library_config_records (
        config_key text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP TABLE IF EXISTS public.superadmin_settings_library_config_records`,
    );
  }
}
