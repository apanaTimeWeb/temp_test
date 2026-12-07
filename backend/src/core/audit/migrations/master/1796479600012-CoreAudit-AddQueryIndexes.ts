// RESPONSIBILITY: ADDITIVE MASTER_DB index migration for platform audit query filters.
import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds operation, resource, and request correlation indexes to `public.audit_logs`.
 * Append-only rows remain untouched; rollback drops indexes cleanly within transaction guard.
 */
export class CoreAuditAddQueryIndexes1796479600012 implements MigrationInterface {
  readonly name = 'CoreAuditAddQueryIndexes1796479600012';

  async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('AUDIT.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_audit_logs_operation_occurred" ON "audit_logs" ("operation", "occurred_at")',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_audit_logs_resource_type_id" ON "audit_logs" ("resource_type", "resource_id")',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_audit_logs_request_id" ON "audit_logs" ("request_id")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('AUDIT.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_audit_logs_request_id"');
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_audit_logs_resource_type_id"');
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_audit_logs_operation_occurred"');
  }
}
