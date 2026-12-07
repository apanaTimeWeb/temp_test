// RESPONSIBILITY: ADDITIVE MASTER_DB index migration for platform outbox dispatch polling.
import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Adds composite polling index `(status, available_at)` to `public.outbox_events`.
 */
export class CoreEventInfrastructureAddOutboxPollIndex1796479600013 implements MigrationInterface {
  readonly name = 'CoreEventInfrastructureAddOutboxPollIndex1796479600013';

  async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('EVENT_INFRA.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_outbox_events_status_available" ON "outbox_events" ("status", "available_at")',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('EVENT_INFRA.MIGRATION.TRANSACTION_REQUIRED');
    await queryRunner.query('DROP INDEX IF EXISTS "IDX_outbox_events_status_available"');
  }
}
