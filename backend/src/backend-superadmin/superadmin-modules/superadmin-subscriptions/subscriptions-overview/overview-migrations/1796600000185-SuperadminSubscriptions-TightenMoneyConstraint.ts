// RESPONSIBILITY: Forward-only migration tightening CHK_superadmin_saas_subscriptions_money so TRIAL/DRAFT rows reject recurring amounts (fixes BUG-03).
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSubscriptionsTightenMoneyConstraint1796600000185 implements MigrationInterface {
  name = 'SuperadminSubscriptionsTightenMoneyConstraint1796600000185';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE public.superadmin_saas_subscriptions
         SET recurring_amount_minor = NULL, currency = NULL
       WHERE status IN ('DRAFT', 'TRIAL') AND (recurring_amount_minor IS NOT NULL OR currency IS NOT NULL)
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_superadmin_saas_subscriptions_money'
             AND conrelid = 'public.superadmin_saas_subscriptions'::regclass
        ) THEN
          ALTER TABLE public.superadmin_saas_subscriptions
            DROP CONSTRAINT "CHK_superadmin_saas_subscriptions_money";
        END IF;
        ALTER TABLE public.superadmin_saas_subscriptions
          ADD CONSTRAINT "CHK_superadmin_saas_subscriptions_money" CHECK (
            (status IN ('DRAFT', 'TRIAL') AND recurring_amount_minor IS NULL AND currency IS NULL)
            OR (status IN ('EXPIRED', 'CANCELLED') AND recurring_amount_minor IS NULL AND currency IS NULL)
            OR (status NOT IN ('DRAFT', 'TRIAL') AND recurring_amount_minor IS NOT NULL AND recurring_amount_minor >= 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$')
          );
      END $$;
    `);
  }

  public async down(): Promise<void> {
    // Irreversible forward-only data-integrity constraint migration.
  }
}
