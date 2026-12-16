// RESPONSIBILITY: TypeORM migration creating public.superadmin_messaging_tenant_wallets (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminMessagingWalletsCreditOverviewCreateTenantWalletsTable1796479600019 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational table superadmin_messaging_tenant_wallets for persistent tenant WhatsApp/SMS escrow balances.
 */
export class SuperadminMessagingWalletsCreditOverviewCreateTenantWalletsTable1796479600019
  implements MigrationInterface
{
  name = 'SuperadminMessagingWalletsCreditOverviewCreateTenantWalletsTable1796479600019';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_messaging_tenant_wallets (
        library_id uuid PRIMARY KEY,
        balance_inr integer NOT NULL DEFAULT 0,
        wa_credits integer NOT NULL DEFAULT 0,
        sms_credits integer NOT NULL DEFAULT 0,
        monthly_spend_inr integer NOT NULL DEFAULT 0,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL,
        CONSTRAINT "FK_msg_wallets_library_id" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
        CONSTRAINT "CHK_msg_wallets_nonneg" CHECK (
          balance_inr >= 0 AND wa_credits >= 0 AND sms_credits >= 0 AND monthly_spend_inr >= 0
        )
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_msg_wallets_updated"
      ON public.superadmin_messaging_tenant_wallets (updated_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_msg_wallets_updated"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.superadmin_messaging_tenant_wallets`);
  }
}
