// RESPONSIBILITY: TypeORM migration for api-rate-limits-policy: 1796477700004 SuperadminApiRateLimitsPolicy CreateConditionalPolicy.ts.
// FLOW: migration runner -> SuperadminApiRateLimitsPolicyCreateConditionalPolicy1796477700004 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Unregistered candidate; no change to the centralized Redis limiter. */
export class SuperadminApiRateLimitsPolicyCreateConditionalPolicy1796477700004 implements MigrationInterface {
  name = 'SuperadminApiRateLimitsPolicyCreateConditionalPolicy1796477700004';
  async up(q: QueryRunner): Promise<void> {
    if (q.isTransactionActive !== true) throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_api_rate_limits_api_rate_limit_policies (
      id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, deleted_at timestamptz NULL,
      scope_key text NOT NULL, requests_per_minute integer NOT NULL, daily_quota bigint NOT NULL,
      burst_limit integer NOT NULL, enforce_ip_allowlist boolean NOT NULL,
      global_ip_allowlist cidr[] NOT NULL, revision integer NOT NULL DEFAULT 0,
      CONSTRAINT "PK_sa_rate_policy" PRIMARY KEY (id),
      CONSTRAINT "UQ_sa_rate_scope" UNIQUE (scope_key),
      CONSTRAINT "CHK_sa_rate_scope" CHECK (scope_key = 'PLATFORM'),
      CONSTRAINT "CHK_sa_rate_rpm" CHECK (requests_per_minute > 0),
      CONSTRAINT "CHK_sa_rate_daily" CHECK (daily_quota BETWEEN 0 AND 9007199254740991),
      CONSTRAINT "CHK_sa_rate_burst" CHECK (burst_limit > 0),
      CONSTRAINT "CHK_sa_rate_ips" CHECK (cardinality(global_ip_allowlist) <= 128 AND array_position(global_ip_allowlist, NULL) IS NULL),
      CONSTRAINT "CHK_sa_rate_revision" CHECK (revision >= 0),
      CONSTRAINT "CHK_sa_rate_retention" CHECK (deleted_at IS NULL)
    )`);
    await q.query(`CREATE FUNCTION public.block_sa_rate_policy_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Rate policy authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER sa_rate_policy_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_api_rate_limits_api_rate_limit_policies FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_rate_policy_write()');
    await q.query('CREATE TRIGGER sa_rate_policy_no_truncate BEFORE TRUNCATE ON public.superadmin_api_rate_limits_api_rate_limit_policies FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_rate_policy_write()');
  }
  async down(q: QueryRunner): Promise<void> {
    if (q.isTransactionActive !== true) throw Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_api_rate_limits_api_rate_limit_policies IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_api_rate_limits_api_rate_limit_policies) THEN RAISE EXCEPTION 'Refusing to remove nonempty rate policy'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_api_rate_limits_api_rate_limit_policies');
    await q.query('DROP FUNCTION public.block_sa_rate_policy_write()');
  }
}
