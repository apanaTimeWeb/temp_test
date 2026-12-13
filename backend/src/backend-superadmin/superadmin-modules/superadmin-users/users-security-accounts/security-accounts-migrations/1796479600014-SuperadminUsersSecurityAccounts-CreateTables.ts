// RESPONSIBILITY: TypeORM migration for public.superadmin_security_account_locks and public.superadmin_security_account_elevations (Gate 5 Option B).

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminUsersSecurityAccountsCreateTables1796479600014 implements MigrationInterface {
  name = 'SuperadminUsersSecurityAccountsCreateTables1796479600014';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_account_locks (
        user_id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_account_elevations (
        user_id TEXT PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_security_account_elevations`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_security_account_locks`);
  }
}
