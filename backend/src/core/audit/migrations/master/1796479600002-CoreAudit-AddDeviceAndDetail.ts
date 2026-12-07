// RESPONSIBILITY: Add nullable audit display metadata columns (device, detail) without rewriting immutable audit rows.
// FLOW: TypeORM master migration -> audit_logs table -> CoreAuditLogsEntity parity.
import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds nullable display metadata columns (`device`, `detail`) to `public.audit_logs`.
 * Preserves immutable historical audit records with NULL defaults and guarded reversible rollback.
 */
export class CoreAuditAddDeviceAndDetail1796479600002 implements MigrationInterface {
  readonly name = 'CoreAuditAddDeviceAndDetail1796479600002';

  async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw Error('AUDIT.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query(
      'ALTER TABLE "audit_logs" ADD COLUMN "device" text, ADD COLUMN "detail" text',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw Error('AUDIT.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query('LOCK TABLE "audit_logs" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query(
      "DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"audit_logs\" WHERE device IS NOT NULL OR detail IS NOT NULL) THEN RAISE EXCEPTION 'Refusing to drop nonempty audit device or detail'; END IF; END $$",
    );
    await queryRunner.query('ALTER TABLE "audit_logs" DROP COLUMN "device", DROP COLUMN "detail"');
  }
}
