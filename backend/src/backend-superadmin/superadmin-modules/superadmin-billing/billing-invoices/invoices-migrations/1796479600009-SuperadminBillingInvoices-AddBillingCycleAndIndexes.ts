// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration adding billing_cycle and active query indexes to superadmin_billing_invoices.
// FLOW: migration runner -> SuperadminBillingInvoicesAddBillingCycleAndIndexes1796479600009 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBillingInvoicesAddBillingCycleAndIndexes1796479600009 implements MigrationInterface {
  public readonly name = 'SuperadminBillingInvoicesAddBillingCycleAndIndexes1796479600009';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(
      'ALTER TABLE public."superadmin_billing_invoices" ADD COLUMN IF NOT EXISTS "billing_cycle" text',
    );
    await queryRunner.query(
      'DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = \'CHK_sa_invoices_billing_cycle\') THEN ALTER TABLE public."superadmin_billing_invoices" ADD CONSTRAINT "CHK_sa_invoices_billing_cycle" CHECK (billing_cycle IS NULL OR billing_cycle IN (\'MONTHLY\',\'HALF_YEARLY\',\'YEARLY\')); END IF; END $$',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_invoices_due_date_active" ON public."superadmin_billing_invoices" ("due_date") WHERE deleted_at IS NULL',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_invoices_library_created_active" ON public."superadmin_billing_invoices" ("library_id", "created_at") WHERE deleted_at IS NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('LOCK TABLE public."superadmin_billing_invoices" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query(
      'DO $$ BEGIN IF EXISTS (SELECT 1 FROM public."superadmin_billing_invoices" WHERE billing_cycle IS NOT NULL LIMIT 1) THEN RAISE EXCEPTION \'Refusing to drop populated billing_cycle from superadmin_billing_invoices; approved recovery required\'; END IF; END $$',
    );
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_invoices_library_created_active"');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_invoices_due_date_active"');
    await queryRunner.query('ALTER TABLE public."superadmin_billing_invoices" DROP CONSTRAINT IF EXISTS "CHK_sa_invoices_billing_cycle"');
    await queryRunner.query('ALTER TABLE public."superadmin_billing_invoices" DROP COLUMN IF EXISTS "billing_cycle"');
  }
}
