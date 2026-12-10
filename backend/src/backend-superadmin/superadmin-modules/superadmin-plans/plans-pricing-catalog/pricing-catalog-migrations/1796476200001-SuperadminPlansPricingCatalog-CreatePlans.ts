// RESPONSIBILITY: Additive MASTER_DB migration; explicit stream and transaction only.
// FLOW: migration runner -> SuperadminPlansPricingCatalogCreatePlans1796476200001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminPlansPricingCatalogCreatePlans1796476200001 implements MigrationInterface {
  public readonly name = 'SuperadminPlansPricingCatalogCreatePlans1796476200001';
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query("CREATE TABLE public.\"superadmin_saas_plans\" (\n  \"id\" uuid NOT NULL,\n  \"created_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"updated_at\" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  \"deleted_at\" timestamptz,\n  \"name\" text NOT NULL,\n  \"currency\" char(3) NOT NULL,\n  \"monthly_minor\" bigint NOT NULL,\n  \"yearly_minor\" bigint,\n  \"half_yearly_minor\" bigint,\n  \"branch_limit\" integer,\n  \"member_limit\" integer,\n  \"admin_limit\" integer,\n  \"staff_limit\" integer,\n  \"sms_credits\" integer,\n  \"whatsapp_credits\" integer,\n  \"trial_days\" integer,\n  \"storage_limit_bytes\" bigint,\n  \"api_access\" boolean,\n  \"export_access\" boolean,\n  \"advanced_reports\" boolean,\n  \"free_trial\" boolean,\n  \"backup_policy\" text,\n  \"support_level\" text,\n  \"tier_type\" text,\n  \"is_popular\" boolean NOT NULL,\n  \"active\" boolean NOT NULL,\n  \"revision\" integer NOT NULL,\n  CONSTRAINT \"PK_superadmin_saas_plans\" PRIMARY KEY (\"id\"),\n  CONSTRAINT \"CHK_superadmin_saas_plans_name\" CHECK (length(btrim(name)) BETWEEN 1 AND 200),\n  CONSTRAINT \"CHK_superadmin_saas_plans_currency\" CHECK (currency ~ '^[A-Z]{3}$'),\n  CONSTRAINT \"CHK_superadmin_saas_plans_money\" CHECK (monthly_minor >= 0 AND (yearly_minor IS NULL OR yearly_minor >= 0) AND (half_yearly_minor IS NULL OR half_yearly_minor >= 0)),\n  CONSTRAINT \"CHK_superadmin_saas_plans_limits\" CHECK ((branch_limit IS NULL OR branch_limit >= 0) AND (member_limit IS NULL OR member_limit >= 0) AND (admin_limit IS NULL OR admin_limit >= 0) AND (staff_limit IS NULL OR staff_limit >= 0) AND (sms_credits IS NULL OR sms_credits >= 0) AND (whatsapp_credits IS NULL OR whatsapp_credits >= 0) AND (storage_limit_bytes IS NULL OR storage_limit_bytes >= 0)),\n  CONSTRAINT \"CHK_superadmin_saas_plans_trial\" CHECK ((free_trial IS TRUE AND trial_days IS NOT NULL AND trial_days > 0) OR (free_trial IS NOT TRUE AND trial_days IS NULL)),\n  CONSTRAINT \"CHK_superadmin_saas_plans_backup\" CHECK (backup_policy IS NULL OR backup_policy IN ('DAILY','WEEKLY','REALTIME')),\n  CONSTRAINT \"CHK_superadmin_saas_plans_support\" CHECK (support_level IS NULL OR support_level IN ('STANDARD','PRIORITY','DEDICATED')),\n  CONSTRAINT \"CHK_superadmin_saas_plans_tier\" CHECK (tier_type IS NULL OR tier_type IN ('STARTER','PROFESSIONAL','ENTERPRISE','CUSTOM')),\n  CONSTRAINT \"CHK_superadmin_saas_plans_revision\" CHECK (revision >= 0),\n  CONSTRAINT \"CHK_superadmin_saas_plans_retire\" CHECK (deleted_at IS NULL OR active = false)\n)");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_saas_plans_active\" ON public.\"superadmin_saas_plans\" (\"active\")");
    await queryRunner.query("CREATE INDEX \"IDX_superadmin_saas_plans_created_at\" ON public.\"superadmin_saas_plans\" (\"created_at\")");
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query("LOCK TABLE public.\"superadmin_saas_plans\" IN ACCESS EXCLUSIVE MODE");
    await queryRunner.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.\"superadmin_saas_plans\" LIMIT 1) THEN RAISE EXCEPTION 'Refusing to drop nonempty superadmin_saas_plans; approved recovery required'; END IF; END $$");
    await queryRunner.query("DROP TABLE public.\"superadmin_saas_plans\"");
  }
}
