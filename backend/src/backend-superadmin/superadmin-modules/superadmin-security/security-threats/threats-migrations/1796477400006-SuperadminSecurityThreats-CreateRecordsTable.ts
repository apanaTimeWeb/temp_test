// RESPONSIBILITY: TypeORM migration creating public.superadmin_security_threats_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSecurityThreatsCreateRecordsTable1796477400006 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_security_threats_records.
 */
export class SuperadminSecurityThreatsCreateRecordsTable1796477400006 implements MigrationInterface {
  name = 'SuperadminSecurityThreatsCreateRecordsTable1796477400006';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_threats_records (
        id text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_security_threats_updated"
      ON public.superadmin_security_threats_records (updated_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_security_threats_updated"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_security_threats_records`);
  }
}
