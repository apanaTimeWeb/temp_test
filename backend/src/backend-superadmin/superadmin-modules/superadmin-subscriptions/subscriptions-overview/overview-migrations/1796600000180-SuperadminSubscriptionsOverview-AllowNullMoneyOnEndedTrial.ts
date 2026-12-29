// RESPONSIBILITY: Forward migration allowing NULL recurring_amount_minor/currency when TRIAL/DRAFT subscriptions transition to EXPIRED/CANCELLED (BUG-0074).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> SuperadminSubscriptionsOverviewAllowNullMoneyOnEndedTrial1796600000180 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSubscriptionsOverviewAllowNullMoneyOnEndedTrial1796600000180 implements MigrationInterface {
  name = 'SuperadminSubscriptionsOverviewAllowNullMoneyOnEndedTrial1796600000180';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = 'superadmin_saas_subscriptions'
        ) THEN
          ALTER TABLE public.superadmin_saas_subscriptions
            DROP CONSTRAINT IF EXISTS "CHK_superadmin_saas_subscriptions_money";
          ALTER TABLE public.superadmin_saas_subscriptions
            ADD CONSTRAINT "CHK_superadmin_saas_subscriptions_money" CHECK (
              (recurring_amount_minor IS NULL AND currency IS NULL AND status IN ('DRAFT','TRIAL','EXPIRED','CANCELLED'))
              OR (recurring_amount_minor IS NOT NULL AND recurring_amount_minor >= 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$')
            );
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = 'superadmin_saas_subscriptions'
        ) THEN
          ALTER TABLE public.superadmin_saas_subscriptions
            DROP CONSTRAINT IF EXISTS "CHK_superadmin_saas_subscriptions_money";
          ALTER TABLE public.superadmin_saas_subscriptions
            ADD CONSTRAINT "CHK_superadmin_saas_subscriptions_money" CHECK (
              (recurring_amount_minor IS NULL AND currency IS NULL AND status IN ('DRAFT','TRIAL'))
              OR (recurring_amount_minor IS NOT NULL AND recurring_amount_minor >= 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$')
            );
        END IF;
      END $$;
    `);
  }
}
