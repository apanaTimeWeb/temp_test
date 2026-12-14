// RESPONSIBILITY: TypeORM migration creating public.superadmin_security_audit_logs_records (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSecurityAuditLogsCreateRecordsTable1796478000002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_security_audit_logs_records.
 */
export class SuperadminSecurityAuditLogsCreateRecordsTable1796478000002 implements MigrationInterface {
  name = 'SuperadminSecurityAuditLogsCreateRecordsTable1796478000002';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_security_audit_logs_records (
        id text PRIMARY KEY,
        actor_id text NOT NULL,
        operation text NOT NULL,
        resource_type text NOT NULL,
        resource_id text NOT NULL,
        occurred_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_security_audit_logs_occurred"
      ON public.superadmin_security_audit_logs_records (occurred_at DESC)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_security_audit_logs_operation_occurred"
      ON public.superadmin_security_audit_logs_records (operation, occurred_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_security_audit_logs_operation_occurred"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_security_audit_logs_occurred"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_security_audit_logs_records`);
  }
}
