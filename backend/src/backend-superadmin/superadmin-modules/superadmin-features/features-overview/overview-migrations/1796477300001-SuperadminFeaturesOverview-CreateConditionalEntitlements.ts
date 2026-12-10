// RESPONSIBILITY: Conditional MASTER_DB schema; must not activate until entitlement authority is frozen.
// FLOW: migration runner -> SuperadminFeaturesOverviewCreateConditionalEntitlements1796477300001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminFeaturesOverviewCreateConditionalEntitlements1796477300001 implements MigrationInterface {
  name='SuperadminFeaturesOverviewCreateConditionalEntitlements1796477300001';
  async up(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_plan_feature_entitlements (
      id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, deleted_at timestamptz NULL,
      plan_id uuid NOT NULL, feature_id uuid NOT NULL, allowed boolean NOT NULL,
      plan_revision integer NOT NULL, feature_revision integer NOT NULL,
      revision integer NOT NULL, updated_by_id uuid NOT NULL,
      CONSTRAINT "PK_superadmin_plan_feature_entitlements" PRIMARY KEY (id),
      CONSTRAINT "UQ_superadmin_plan_feature_entitlements_plan_feature" UNIQUE (plan_id,feature_id),
      CONSTRAINT "CHK_superadmin_plan_feature_entitlements_revision" CHECK (revision >= 0 AND plan_revision >= 0 AND feature_revision >= 0),
      CONSTRAINT "FK_superadmin_plan_feature_entitlements_plan" FOREIGN KEY (plan_id) REFERENCES public.superadmin_saas_plans(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_plan_feature_entitlements_feature" FOREIGN KEY (feature_id) REFERENCES public.feature_definitions(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_superadmin_plan_feature_entitlements_actor" FOREIGN KEY (updated_by_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query('CREATE INDEX "IDX_superadmin_plan_feature_entitlements_feature" ON public.superadmin_plan_feature_entitlements(feature_id)');
    await q.query('CREATE INDEX "IDX_superadmin_plan_feature_entitlements_actor" ON public.superadmin_plan_feature_entitlements(updated_by_id)');
    await q.query('CREATE INDEX "IDX_sa_plan_entitlements_plan_active" ON public.superadmin_plan_feature_entitlements(plan_id, allowed) WHERE deleted_at IS NULL');
    await q.query(`CREATE FUNCTION public.block_plan_feature_entitlement_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Plan entitlement authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_plan_feature_entitlements FOR EACH STATEMENT EXECUTE FUNCTION public.block_plan_feature_entitlement_candidate_write()');
    await q.query('CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_plan_feature_entitlements FOR EACH STATEMENT EXECUTE FUNCTION public.block_plan_feature_entitlement_candidate_write()');
  }
  async down(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_plan_feature_entitlements IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_plan_feature_entitlements) THEN RAISE EXCEPTION 'Refusing to remove nonempty entitlement evidence'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_plan_feature_entitlements');
    await q.query('DROP FUNCTION public.block_plan_feature_entitlement_candidate_write()');
  }
}
