// RESPONSIBILITY: TypeORM migration creating public.superadmin_security_login_policy_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSecurityLoginSecurityCreateRecordsTable1796477400003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_security_login_policy_records.
 */
export class SuperadminSecurityLoginSecurityCreateRecordsTable1796477400003 implements MigrationInterface {
  name = 'SuperadminSecurityLoginSecurityCreateRecordsTable1796477400003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_login_policy_records (
        policy_key text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_security_login_policy_records`);
  }
}
