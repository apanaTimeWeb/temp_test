// RESPONSIBILITY: ADDITIVE / guarded reversible MASTER_DB migration adding lifecycle metadata and query indexes to superadmin_saas_subscriptions.
// FLOW: migration runner -> SuperadminSubscriptionsOverviewAddLifecycleAndIndexes1796479600008 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSubscriptionsOverviewAddLifecycleAndIndexes1796479600008 implements MigrationInterface {
  public readonly name = 'SuperadminSubscriptionsOverviewAddLifecycleAndIndexes1796479600008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(
      'ALTER TABLE public."superadmin_saas_subscriptions" ADD COLUMN IF NOT EXISTS "cancelled_at" timestamptz, ADD COLUMN IF NOT EXISTS "cancellation_reason" text',
    );
    await queryRunner.query(
      'DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = \'CHK_sa_subs_cancelled\') THEN ALTER TABLE public."superadmin_saas_subscriptions" ADD CONSTRAINT "CHK_sa_subs_cancelled" CHECK (cancelled_at IS NULL OR status IN (\'CANCELLED\',\'EXPIRED\')); END IF; END $$',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_subs_status_expires" ON public."superadmin_saas_subscriptions" ("status", "expires_at") WHERE deleted_at IS NULL',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_subs_library_created" ON public."superadmin_saas_subscriptions" ("library_id", "created_at") WHERE deleted_at IS NULL',
    );
    await queryRunner.query(
      'CREATE INDEX IF NOT EXISTS "IDX_sa_subs_renewal_date" ON public."superadmin_saas_subscriptions" ("renewal_date") WHERE deleted_at IS NULL',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('LOCK TABLE public."superadmin_saas_subscriptions" IN ACCESS EXCLUSIVE MODE');
    await queryRunner.query(
      'DO $$ BEGIN IF EXISTS (SELECT 1 FROM public."superadmin_saas_subscriptions" WHERE cancelled_at IS NOT NULL OR cancellation_reason IS NOT NULL LIMIT 1) THEN RAISE EXCEPTION \'Refusing to drop populated lifecycle columns from superadmin_saas_subscriptions; approved recovery required\'; END IF; END $$',
    );
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_subs_renewal_date"');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_subs_library_created"');
    await queryRunner.query('DROP INDEX IF EXISTS public."IDX_sa_subs_status_expires"');
    await queryRunner.query('ALTER TABLE public."superadmin_saas_subscriptions" DROP CONSTRAINT IF EXISTS "CHK_sa_subs_cancelled"');
    await queryRunner.query(
      'ALTER TABLE public."superadmin_saas_subscriptions" DROP COLUMN IF EXISTS "cancellation_reason", DROP COLUMN IF EXISTS "cancelled_at"',
    );
  }
}
