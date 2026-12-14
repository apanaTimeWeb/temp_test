// RESPONSIBILITY: TypeORM migration for integration-entitlements-plan-access: 1796477700002 SuperadminIntegrationEntitlementsPlanAccess CreateConditionalEntitlements.ts.
// FLOW: migration runner -> SuperadminIntegrationEntitlementsPlanAccessCreateConditionalEntitlements1796477700002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Candidate metadata only. Both authoritative parent tables must exist before execution. */
export class SuperadminIntegrationEntitlementsPlanAccessCreateConditionalEntitlements1796477700002 implements MigrationInterface {
  name = 'SuperadminIntegrationEntitlementsPlanAccessCreateConditionalEntitlements1796477700002';
  async up(q: QueryRunner): Promise<void> {
    if (q.isTransactionActive !== true) throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_integration_entitlements_plan_provider_entitlements (
      id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, deleted_at timestamptz NULL,
      plan_id uuid NOT NULL, provider_id uuid NOT NULL, allowed boolean NOT NULL DEFAULT FALSE,
      revision integer NOT NULL DEFAULT 0,
      CONSTRAINT "PK_sa_plan_provider" PRIMARY KEY (id),
      CONSTRAINT "UQ_sa_plan_provider_pair" UNIQUE (plan_id,provider_id),
      CONSTRAINT "CHK_sa_plan_provider_revision" CHECK (revision >= 0),
      CONSTRAINT "CHK_sa_plan_provider_retired" CHECK (deleted_at IS NULL OR allowed = FALSE),
      CONSTRAINT "FK_sa_plan_provider_plan" FOREIGN KEY (plan_id) REFERENCES public.superadmin_saas_plans(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_sa_plan_provider_provider" FOREIGN KEY (provider_id) REFERENCES public.superadmin_integrations_integration_providers(id) ON DELETE RESTRICT
    )`);
    await q.query(`CREATE INDEX "IDX_sa_plan_provider_provider" ON public.superadmin_integration_entitlements_plan_provider_entitlements(provider_id)`);
    await q.query(`CREATE FUNCTION public.block_sa_plan_provider_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Entitlement authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query(`CREATE TRIGGER sa_plan_provider_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_integration_entitlements_plan_provider_entitlements FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_plan_provider_write()`);
    await q.query(`CREATE TRIGGER sa_plan_provider_no_truncate BEFORE TRUNCATE ON public.superadmin_integration_entitlements_plan_provider_entitlements FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_plan_provider_write()`);
  }
  async down(q: QueryRunner): Promise<void> {
    if (q.isTransactionActive !== true) throw Error('Conditional rollback requires transaction');
    await q.query(`LOCK TABLE public.superadmin_integration_entitlements_plan_provider_entitlements IN ACCESS EXCLUSIVE MODE`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_integration_entitlements_plan_provider_entitlements) THEN RAISE EXCEPTION 'Refusing to remove nonempty entitlement metadata'; END IF; END; $$`);
    await q.query(`DROP TABLE public.superadmin_integration_entitlements_plan_provider_entitlements`);
    await q.query(`DROP FUNCTION public.block_sa_plan_provider_write()`);
  }
}
