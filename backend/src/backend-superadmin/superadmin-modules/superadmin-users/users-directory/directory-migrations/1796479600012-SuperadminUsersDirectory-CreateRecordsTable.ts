// RESPONSIBILITY: TypeORM migration for public.superadmin_users_directory_records and public.users.is_temporary_password (Gate 5 Option B).

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminUsersDirectoryCreateRecordsTable1796479600012 implements MigrationInterface {
  name = 'SuperadminUsersDirectoryCreateRecordsTable1796479600012';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_users_directory_records (
        id TEXT PRIMARY KEY,
        username TEXT NOT NULL,
        email TEXT NOT NULL,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_users_directory_records_active_updated"
      ON public.superadmin_users_directory_records (updated_at DESC)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.users
      ADD COLUMN IF NOT EXISTS is_temporary_password BOOLEAN NOT NULL DEFAULT false
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS public."IDX_superadmin_users_directory_records_active_updated"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_users_directory_records`);
  }
}
