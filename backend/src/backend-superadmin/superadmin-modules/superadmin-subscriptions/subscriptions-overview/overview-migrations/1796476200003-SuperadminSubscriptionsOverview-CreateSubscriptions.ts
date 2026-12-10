// RESPONSIBILITY: Additive MASTER_DB migration; explicit stream and transaction only.
// FLOW: migration runner -> SuperadminSubscriptionsOverviewCreateSubscriptions1796476200003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSubscriptionsOverviewCreateSubscriptions1796476200003 implements MigrationInterface {
  public readonly name = 'SuperadminSubscriptionsOverviewCreateSubscriptions1796476200003';
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query("CREATE TABLE public.\"superadmin_saas_subscriptions\" (\n  \"id\" uuid NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  \"library_id\" uuid NOT NULL,\n  \"plan_id\" uuid NOT NULL,\n  \"billing_cycle\" text NOT NULL,\n  \"status\" text NOT NULL,\n  \"starts_at\" timestamptz NOT NULL,\n  \"expires_at\" timestamptz,\n  \"renewal_date\" date,\n  \"recurring_amount_minor\" bigint,\n  \"currency\" char(3),\n  \"grace_period_days\" integer,\n  \"auto_renewal\" boolean,\n  \"discount_percent\" numeric(7,4),\n  \"revision\" integer NOT NULL,\n  CONSTRAINT \"PK_superadmin_saas_subscriptions\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"CHK_superadmin_saas_subscriptions_cycle\" CHECK (billing_cycle IN ('MONTHLY','HALF_YEARLY','YEARLY')),\n  CONSTRAINT \"CHK_superadmin_saas_subscriptions_status\" CHECK (status IN ('DRAFT','TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED','CANCELLED','EXPIRED')),\n  CONSTRAINT \"CHK_superadmin_saas_subscriptions_dates\" CHECK (expires_at IS NULL OR expires_at > starts_at),\n  CONSTRAINT \"CHK_superadmin_saas_subscriptions_money\" CHECK ((recurring_amount_minor IS NULL AND currency IS NULL AND status IN ('DRAFT','TRIAL')) OR (recurring_amount_minor IS NOT NULL AND recurring_amount_minor >= 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$')),\n  CONSTRAINT \"CHK_superadmin_saas_subscriptions_grace\" CHECK (grace_period_days IS NULL OR grace_period_days >= 0),\n  CONSTRAINT \"CHK_superadmin_saas_subscriptions_discount\" CHECK (discount_percent IS NULL OR (discount_percent >= 0 AND discount_percent <= 100)),\n  CONSTRAINT \"CHK_superadmin_saas_subscriptions_revision\" CHECK (revision >= 0),\n  CONSTRAINT \"CHK_superadmin_saas_subscriptions_retire\" CHECK (deleted_at IS NULL OR status IN ('CANCELLED','EXPIRED')),\n  CONSTRAINT \"FK_superadmin_saas_subscriptions_libraries_library_id\" FOREIGN KEY (\"library_id\") REFERENCES public.\"libraries\" (\"id\") ON DELETE RESTRICT,\n  CONSTRAINT \"FK_superadmin_saas_subscriptions_plans_plan_id\" FOREIGN KEY (\"plan_id\") REFERENCES public.\"superadmin_saas_plans\" (\"id\") ON DELETE RESTRICT\n)");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_saas_subscriptions_library_id\" ON public.\"superadmin_saas_subscriptions\" (\"library_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_saas_subscriptions_plan_id\" ON public.\"superadmin_saas_subscriptions\" (\"plan_id\")");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_saas_subscriptions_status\" ON public.\"superadmin_saas_subscriptions\" (\"status\")");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_saas_subscriptions_expires_at\" ON public.\"superadmin_saas_subscriptions\" (\"expires_at\")");
    await queryRunner.query("CREATE UNIQUE INDEX \"UQ_superadmin_saas_subscriptions_current_library\" ON public.\"superadmin_saas_subscriptions\" (\"library_id\") WHERE deleted_at IS NULL AND status IN ('TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED')");
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query("LOCK TABLE public.\"superadmin_saas_subscriptions\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.\"superadmin_saas_subscriptions\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty superadmin_saas_subscriptions; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE public.\"superadmin_saas_subscriptions\"");
  }
}
