// RESPONSIBILITY: TypeORM migration for api-access-keys: 1796477700003 SuperadminApiAccessKeys CreateConditionalMetadata.ts.
// FLOW: migration runner -> SuperadminApiAccessKeysCreateConditionalMetadata1796477700003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Unregistered candidate. All data mutations are blocked until authority is verified. */
export class SuperadminApiAccessKeysCreateConditionalMetadata1796477700003 implements MigrationInterface {
  name = 'SuperadminApiAccessKeysCreateConditionalMetadata1796477700003';
  async up(q: QueryRunner): Promise<void> {
    if (q.isTransactionActive !== true) throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_api_access_api_keys (
      id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, deleted_at timestamptz NULL,
      name text NOT NULL, key_prefix text NOT NULL, key_hash char(64) NOT NULL,
      role_scope text NOT NULL, status text NOT NULL, last_used_at timestamptz NULL,
      ip_allowlist cidr[] NOT NULL DEFAULT '{}'::cidr[], rate_limit_rpm integer NULL,
      rotated_from_id uuid NULL, revoked_at timestamptz NULL, expires_at timestamptz NULL,
      revision integer NOT NULL DEFAULT 0,
      CONSTRAINT "PK_sa_api_key" PRIMARY KEY (id),
      CONSTRAINT "UQ_sa_api_key_hash" UNIQUE (key_hash),
      CONSTRAINT "UQ_sa_api_key_rotation" UNIQUE (rotated_from_id),
      CONSTRAINT "CHK_sa_api_key_name" CHECK (length(btrim(name)) BETWEEN 1 AND 128),
      CONSTRAINT "CHK_sa_api_key_prefix" CHECK (key_prefix ~ '^pk_v1_[A-Za-z0-9_-]{6}$'),
      CONSTRAINT "CHK_sa_api_key_hash" CHECK (key_hash ~ '^[0-9a-f]{64}$'),
      CONSTRAINT "CHK_sa_api_key_role" CHECK (length(btrim(role_scope)) BETWEEN 1 AND 128),
      CONSTRAINT "CHK_sa_api_key_status" CHECK (status IN ('active','revoked','expiring_soon')),
      CONSTRAINT "CHK_sa_api_key_revoked" CHECK ((status = 'revoked') = (revoked_at IS NOT NULL)),
      CONSTRAINT "CHK_sa_api_key_expiry" CHECK ((status <> 'expiring_soon' OR expires_at IS NOT NULL) AND (expires_at IS NULL OR expires_at > created_at)),
      CONSTRAINT "CHK_sa_api_key_times" CHECK ((last_used_at IS NULL OR last_used_at >= created_at) AND (revoked_at IS NULL OR revoked_at >= created_at)),
      CONSTRAINT "CHK_sa_api_key_ips" CHECK (cardinality(ip_allowlist) <= 128 AND array_position(ip_allowlist, NULL) IS NULL),
      CONSTRAINT "CHK_sa_api_key_rate" CHECK (rate_limit_rpm IS NULL OR rate_limit_rpm > 0),
      CONSTRAINT "CHK_sa_api_key_rotation" CHECK (rotated_from_id IS NULL OR rotated_from_id <> id),
      CONSTRAINT "CHK_sa_api_key_revision" CHECK (revision >= 0),
      CONSTRAINT "CHK_sa_api_key_retention" CHECK (deleted_at IS NULL),
      CONSTRAINT "FK_sa_api_key_rotation" FOREIGN KEY (rotated_from_id) REFERENCES public.superadmin_api_access_api_keys(id) ON DELETE RESTRICT
    )`);
    await q.query('CREATE INDEX "IDX_sa_api_key_prefix" ON public.superadmin_api_access_api_keys(key_prefix)');
    await q.query('CREATE INDEX "IDX_sa_api_key_status" ON public.superadmin_api_access_api_keys(status)');
    await q.query(`CREATE FUNCTION public.block_sa_api_key_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'API key authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER sa_api_key_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_api_access_api_keys FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_api_key_write()');
    await q.query('CREATE TRIGGER sa_api_key_no_truncate BEFORE TRUNCATE ON public.superadmin_api_access_api_keys FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_api_key_write()');
  }
  async down(q: QueryRunner): Promise<void> {
    if (q.isTransactionActive !== true) throw Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_api_access_api_keys IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_api_access_api_keys) THEN RAISE EXCEPTION 'Refusing to remove nonempty API key metadata'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_api_access_api_keys');
    await q.query('DROP FUNCTION public.block_sa_api_key_write()');
  }
}
