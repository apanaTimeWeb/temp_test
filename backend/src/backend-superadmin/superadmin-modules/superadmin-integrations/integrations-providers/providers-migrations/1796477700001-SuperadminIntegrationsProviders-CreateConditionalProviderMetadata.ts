// RESPONSIBILITY: TypeORM migration for integrations-providers: 1796477700001 SuperadminIntegrationsProviders CreateConditionalProviderMetadata.ts.
// FLOW: migration runner -> SuperadminIntegrationsProvidersCreateConditionalProviderMetadata1796477700001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Candidate schema only: no credential custody, provider activation, or live execution. */
export class SuperadminIntegrationsProvidersCreateConditionalProviderMetadata1796477700001 implements MigrationInterface {
  name = 'SuperadminIntegrationsProvidersCreateConditionalProviderMetadata1796477700001';
  async up(q: QueryRunner): Promise<void> {
    if (q.isTransactionActive !== true) throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_integrations_integration_providers (
      id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, deleted_at timestamptz NULL,
      name text NOT NULL, category text NOT NULL, provider_key text NOT NULL,
      environment text NOT NULL, status text NOT NULL, is_enabled boolean NOT NULL DEFAULT FALSE,
      credential_ref text NULL, notes text NULL, last_ping_at timestamptz NULL,
      CONSTRAINT "PK_sa_integration_provider" PRIMARY KEY (id),
      CONSTRAINT "UQ_sa_integration_provider_key_env" UNIQUE (provider_key, environment),
      CONSTRAINT "CHK_sa_integration_provider_name" CHECK (length(btrim(name)) BETWEEN 1 AND 128),
      CONSTRAINT "CHK_sa_integration_provider_key" CHECK (provider_key ~ '^[a-z][a-z0-9_]{0,63}$'),
      CONSTRAINT "CHK_sa_integration_provider_category" CHECK (category IN ('payment','messaging','email','storage','hardware','biometric')),
      CONSTRAINT "CHK_sa_integration_provider_env" CHECK (environment IN ('Production','Sandbox')),
      CONSTRAINT "CHK_sa_integration_provider_status" CHECK (status IN ('connected','disconnected','test_mode','degraded')),
      CONSTRAINT "CHK_sa_integration_provider_secret" CHECK (credential_ref IS NULL),
      CONSTRAINT "CHK_sa_integration_provider_notes" CHECK (notes IS NULL OR length(notes) <= 4000)
    )`);
    await q.query(`CREATE INDEX "IDX_sa_integration_provider_status" ON public.superadmin_integrations_integration_providers(status)`);
    await q.query(`CREATE INDEX "IDX_sa_integration_provider_cat_env" ON public.superadmin_integrations_integration_providers(category, environment, is_enabled)`);
    await q.query(`CREATE FUNCTION public.block_sa_integration_provider_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Provider authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query(`CREATE TRIGGER sa_provider_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_integrations_integration_providers FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_integration_provider_write()`);
    await q.query(`CREATE TRIGGER sa_provider_no_truncate BEFORE TRUNCATE ON public.superadmin_integrations_integration_providers FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_integration_provider_write()`);
  }
  async down(q: QueryRunner): Promise<void> {
    if (q.isTransactionActive !== true) throw Error('Conditional rollback requires transaction');
    await q.query(`LOCK TABLE public.superadmin_integrations_integration_providers IN ACCESS EXCLUSIVE MODE`);
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_integrations_integration_providers) THEN RAISE EXCEPTION 'Refusing to remove nonempty provider metadata'; END IF; END; $$`);
    await q.query(`DROP TABLE public.superadmin_integrations_integration_providers`);
    await q.query(`DROP FUNCTION public.block_sa_integration_provider_write()`);
  }
}
