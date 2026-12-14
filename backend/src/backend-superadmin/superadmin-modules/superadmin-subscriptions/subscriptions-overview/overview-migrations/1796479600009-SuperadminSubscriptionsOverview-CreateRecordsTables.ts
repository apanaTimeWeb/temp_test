// RESPONSIBILITY: TypeORM migration creating public.superadmin_subscriptions_overview_records and public.superadmin_subscriptions_overview_history (Gate 5 Migration Safety).
// FLOW: TypeORM migration runner -> SuperadminSubscriptionsOverviewCreateRecordsTables1796479600009 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Creates operational tables superadmin_subscriptions_overview_records and superadmin_subscriptions_overview_history.
 */
export class SuperadminSubscriptionsOverviewCreateRecordsTables1796479600009
  implements MigrationInterface
{
  name = 'SuperadminSubscriptionsOverviewCreateRecordsTables1796479600009';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_subscriptions_overview_records (
        id text PRIMARY KEY,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT NOW(),
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_subscriptions_overview_records_updated"
      ON public.superadmin_subscriptions_overview_records (updated_at DESC)
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_subscriptions_overview_history (
        id text PRIMARY KEY,
        subscription_id text NOT NULL,
        occurred_at timestamptz NOT NULL,
        payload jsonb NOT NULL,
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_subscriptions_overview_history_sub_time"
      ON public.superadmin_subscriptions_overview_history (subscription_id, occurred_at DESC)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DROP INDEX IF EXISTS public."IDX_subscriptions_overview_history_sub_time"`,
    );
    await queryRunner.query(
      `DROP TABLE IF EXISTS public.superadmin_subscriptions_overview_history`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS public."IDX_subscriptions_overview_records_updated"`,
    );
    await queryRunner.query(
      `DROP TABLE IF EXISTS public.superadmin_subscriptions_overview_records`,
    );
  }
}
