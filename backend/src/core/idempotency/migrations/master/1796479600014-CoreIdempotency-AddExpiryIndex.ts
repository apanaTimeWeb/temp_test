// RESPONSIBILITY: ADDITIVE MASTER_DB index migration for durable idempotency expiry cleanup.
import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds expiration sweep index `(expires_at)` to `public.idempotency_keys`.
 */
export class CoreIdempotencyAddExpiryIndex1796479600014 implements MigrationInterface {
  readonly name = 'CoreIdempotencyAddExpiryIndex1796479600014';

  async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('IDEMPOTENCY.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_idempotency_keys_expires_at" ON "idempotency_keys" ("expires_at")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('IDEMPOTENCY.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_idempotency_keys_expires_at"');
  }
}
