// RESPONSIBILITY: TypeORM migration for public.superadmin_users_roles_records (Gate 5 Option B).

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminUsersRolesPermissionsCreateRecordsTable1796479600013 implements MigrationInterface {
  name = 'SuperadminUsersRolesPermissionsCreateRecordsTable1796479600013';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_users_roles_records (
        role_key TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        deleted_at TIMESTAMPTZ NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_superadmin_users_roles_records_active_key"
      ON public.superadmin_users_roles_records (role_key ASC)
      WHERE deleted_at IS NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS public."IDX_superadmin_users_roles_records_active_key"`,
    );
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_users_roles_records`);
  }
}
