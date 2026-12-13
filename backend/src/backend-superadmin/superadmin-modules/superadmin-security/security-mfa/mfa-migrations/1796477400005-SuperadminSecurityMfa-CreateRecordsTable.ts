// RESPONSIBILITY: TypeORM migration creating public.superadmin_security_mfa_policy_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSecurityMfaCreateRecordsTable1796477400005 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_security_mfa_policy_records.
 */
export class SuperadminSecurityMfaCreateRecordsTable1796477400005 implements MigrationInterface {
  name = 'SuperadminSecurityMfaCreateRecordsTable1796477400005';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_mfa_policy_records (
        policy_key text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_security_mfa_policy_records`);
  }
}
