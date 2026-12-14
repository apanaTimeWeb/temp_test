// RESPONSIBILITY: TypeORM migration creating public.superadmin_security_password_policy_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSecurityPasswordPolicyCreateRecordsTable1796477400004 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_security_password_policy_records.
 */
export class SuperadminSecurityPasswordPolicyCreateRecordsTable1796477400004 implements MigrationInterface {
  name = 'SuperadminSecurityPasswordPolicyCreateRecordsTable1796477400004';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_password_policy_records (
        policy_key text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_security_password_policy_records`);
  }
}
