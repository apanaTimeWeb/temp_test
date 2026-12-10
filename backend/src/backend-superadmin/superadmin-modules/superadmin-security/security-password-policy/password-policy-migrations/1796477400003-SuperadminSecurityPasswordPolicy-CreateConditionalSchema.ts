// RESPONSIBILITY: Owner-local conditional security DDL; excluded from active migration registries.
// FLOW: migration runner -> SuperadminSecurityPasswordPolicyCreateConditionalSchema1796477400003 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSecurityPasswordPolicyCreateConditionalSchema1796477400003 implements MigrationInterface {
  name='SuperadminSecurityPasswordPolicyCreateConditionalSchema1796477400003';
  async up(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_security_password_policies (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      scope_key text NOT NULL,
      require_upper boolean NOT NULL,
      require_symbol boolean NOT NULL,
      require_numbers boolean NULL,
      min_length integer NOT NULL,
      expiry_days integer NOT NULL,
      updated_by_id uuid NOT NULL,
      revision integer NOT NULL,
      CONSTRAINT "PK_superadmin_security_password_policies" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_security_password_policies_scope" CHECK (scope_key = 'PLATFORM'),
      CONSTRAINT "CHK_superadmin_security_password_policies_length" CHECK (min_length BETWEEN 8 AND 128),
      CONSTRAINT "CHK_superadmin_security_password_policies_expiry" CHECK (expiry_days BETWEEN 1 AND 365),
      CONSTRAINT "CHK_superadmin_security_password_policies_revision" CHECK (revision >= 0),
      CONSTRAINT "CHK_superadmin_security_password_policies_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "UQ_superadmin_security_password_policies_scope" UNIQUE (scope_key),
      CONSTRAINT "FK_superadmin_security_password_policies_actor" FOREIGN KEY (updated_by_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query('CREATE INDEX "IDX_superadmin_security_password_policies_actor" ON public.superadmin_security_password_policies(updated_by_id)');

    await q.query(`CREATE FUNCTION public.block_superadmin_security_password_policies_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Security authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_security_password_policies FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_security_password_policies_candidate_write()');
    await q.query('CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_security_password_policies FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_security_password_policies_candidate_write()');
  }
  async down(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_security_password_policies IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_security_password_policies) THEN RAISE EXCEPTION 'Refusing to remove nonempty security evidence'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_security_password_policies');
    await q.query('DROP FUNCTION public.block_superadmin_security_password_policies_candidate_write()');
  }
}
