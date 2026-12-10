// RESPONSIBILITY: Owner-local conditional security DDL; excluded from active migration registries.
// FLOW: migration runner -> SuperadminSecurityMfaCreateConditionalSchema1796477400004 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSecurityMfaCreateConditionalSchema1796477400004 implements MigrationInterface {
  name='SuperadminSecurityMfaCreateConditionalSchema1796477400004';
  async up(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_security_mfa_policies (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      scope_key text NOT NULL,
      enabled boolean NOT NULL,
      method text NOT NULL,
      enforce_superadmins_only boolean NOT NULL,
      grace_period_days integer NOT NULL,
      require_for_admins boolean NULL,
      step_up_auth boolean NULL,
      updated_by_id uuid NOT NULL,
      revision integer NOT NULL,
      CONSTRAINT "PK_superadmin_security_mfa_policies" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_security_mfa_policies_scope" CHECK (scope_key = 'PLATFORM'),
      CONSTRAINT "CHK_superadmin_security_mfa_policies_method" CHECK (method IN ('TOTP','WEBAUTHN','EMAIL_OTP','SMS_OTP')),
      CONSTRAINT "CHK_superadmin_security_mfa_policies_grace" CHECK (grace_period_days >= 0),
      CONSTRAINT "CHK_superadmin_security_mfa_policies_revision" CHECK (revision >= 0),
      CONSTRAINT "CHK_superadmin_security_mfa_policies_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "UQ_superadmin_security_mfa_policies_scope" UNIQUE (scope_key),
      CONSTRAINT "FK_superadmin_security_mfa_policies_actor" FOREIGN KEY (updated_by_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query('CREATE INDEX "IDX_superadmin_security_mfa_policies_actor" ON public.superadmin_security_mfa_policies(updated_by_id)');

    await q.query(`CREATE FUNCTION public.block_superadmin_security_mfa_policies_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Security authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_security_mfa_policies FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_security_mfa_policies_candidate_write()');
    await q.query('CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_security_mfa_policies FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_security_mfa_policies_candidate_write()');
  }
  async down(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_security_mfa_policies IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_security_mfa_policies) THEN RAISE EXCEPTION 'Refusing to remove nonempty security evidence'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_security_mfa_policies');
    await q.query('DROP FUNCTION public.block_superadmin_security_mfa_policies_candidate_write()');
  }
}
