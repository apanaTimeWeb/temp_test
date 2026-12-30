// RESPONSIBILITY: Forward-only migration adding revision integer column to public.manager_payment_promises (fixes BUG-12 HTTP 500 across 7 writers).
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinancePaymentPromisesAddRevisionColumn1796600000184 implements MigrationInterface {
  name = 'ManagerFinancePaymentPromisesAddRevisionColumn1796600000184';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_payment_promises
        ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0
    `);
  }

  public async down(): Promise<void> {
    // Irreversible forward-only migration (preserve concurrency revision counters).
  }
}
