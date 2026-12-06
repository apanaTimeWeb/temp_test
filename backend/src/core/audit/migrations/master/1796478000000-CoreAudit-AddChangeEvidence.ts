// RESPONSIBILITY: Add Rule 30 fields without rewriting immutable historical audit rows.
// Nullable fields preserve legacy data; new owner append boundary validates its inputs.
import type { MigrationInterface, QueryRunner } from 'typeorm';
export class CoreAuditAddChangeEvidence1796478000000 implements MigrationInterface {
  readonly name = 'CoreAuditAddChangeEvidence1796478000000';
  async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw Error('AUDIT.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query('ALTER TABLE "audit_logs" ADD COLUMN "actor_role" text, ADD COLUMN "old_value" jsonb, ADD COLUMN "new_value" jsonb, ADD COLUMN "ip_address" inet');
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw Error('AUDIT.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query('LOCK TABLE "audit_logs" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM \"audit_logs\" WHERE actor_role IS NOT NULL OR old_value IS NOT NULL OR new_value IS NOT NULL OR ip_address IS NOT NULL) THEN RAISE EXCEPTION 'Refusing to drop nonempty audit change evidence'; END IF; END $$");
    await queryRunner.query('ALTER TABLE "audit_logs" DROP COLUMN "actor_role", DROP COLUMN "old_value", DROP COLUMN "new_value", DROP COLUMN "ip_address"');
  }
}
