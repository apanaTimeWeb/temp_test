// RESPONSIBILITY: TypeORM migration creating public.superadmin_messaging_wallets_credit_balances (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminMessagingWalletsCreditOverviewCreateRecordsTable1796477800001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_messaging_wallets_credit_balances.
 */
export class SuperadminMessagingWalletsCreditOverviewCreateRecordsTable1796477800001 implements MigrationInterface {
  name = 'SuperadminMessagingWalletsCreditOverviewCreateRecordsTable1796477800001';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_messaging_wallets_credit_balances (
        channel text PRIMARY KEY,
        available_credits integer NOT NULL DEFAULT 0,
        reserved_credits integer NOT NULL DEFAULT 0,
        low_balance_threshold integer NOT NULL DEFAULT 0,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_messaging_wallets_channel" CHECK (channel IN ('SMS', 'WHATSAPP', 'EMAIL')),
        CONSTRAINT "CHK_messaging_wallets_nonnegative" CHECK (available_credits >= 0 AND reserved_credits >= 0 AND low_balance_threshold >= 0)
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_messaging_wallets_credit_balances`);
  }
}
