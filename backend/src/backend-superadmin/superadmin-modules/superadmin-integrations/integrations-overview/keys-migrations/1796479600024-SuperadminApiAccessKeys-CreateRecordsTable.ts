// RESPONSIBILITY: TypeORM migration creating public.superadmin_api_access_keys_records operational table.
// FLOW: TypeORM migration runner -> SuperadminApiAccessKeysCreateRecordsTable1796479600024 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminApiAccessKeysCreateRecordsTable1796479600024
  implements MigrationInterface
{
  name = 'SuperadminApiAccessKeysCreateRecordsTable1796479600024';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_api_access_keys_records (
        id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_api_access_keys_records_active_updated"
      ON public.superadmin_api_access_keys_records (updated_at DESC)
      WHERE deleted_at IS NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS public."IDX_superadmin_api_access_keys_records_active_updated"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_api_access_keys_records`);
  }
}
