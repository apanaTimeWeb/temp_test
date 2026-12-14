// RESPONSIBILITY: TypeORM migration creating public.superadmin_security_active_sessions_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSecurityActiveSessionsCreateRecordsTable1796478000001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_security_active_sessions_records.
 */
export class SuperadminSecurityActiveSessionsCreateRecordsTable1796478000001 implements MigrationInterface {
  name = 'SuperadminSecurityActiveSessionsCreateRecordsTable1796478000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_active_sessions_records (
        session_id text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_security_active_sessions_updated"
      ON public.superadmin_security_active_sessions_records (updated_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_security_active_sessions_updated"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_security_active_sessions_records`);
  }
}
