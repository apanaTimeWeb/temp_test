// RESPONSIBILITY: Non-destructive forward migration guaranteeing manager_member_subscriptions.revision exists on all DBs (U00-B11 / U19-B06).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> ManagerCoreEnsureSubscriptionRevisionColumn1796600000156 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Reconciles schema drift reported between ADR-001 (finance-subscriptions),
 * migration 1796600000023, finance-auto-suspend, and the daily auto-suspend scheduler.
 */
export class ManagerCoreEnsureSubscriptionRevisionColumn1796600000156 implements MigrationInterface {
  name = 'ManagerCoreEnsureSubscriptionRevisionColumn1796600000156';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = 'manager_member_subscriptions'
        ) THEN
          ALTER TABLE public.manager_member_subscriptions
            ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0;
        END IF;
      END $$;
    `);
  }

  public async down(): Promise<void> {
    // Non-destructive column reconciliation; retained intentionally to protect active optimistic-locking queries.
  }
}
