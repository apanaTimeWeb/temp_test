// RESPONSIBILITY: Owner-local conditional security DDL; excluded from active migration registries.
// FLOW: migration runner -> SuperadminSecurityIpFirewallCreateConditionalSchema1796477400001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSecurityIpFirewallCreateConditionalSchema1796477400001 implements MigrationInterface {
  name='SuperadminSecurityIpFirewallCreateConditionalSchema1796477400001';
  async up(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_security_ip_rules (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      ip_range cidr NOT NULL,
      rule_type text NOT NULL,
      reason text NOT NULL,
      added_by_id uuid NOT NULL,
      revision integer NOT NULL,
      CONSTRAINT "PK_superadmin_security_ip_rules" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_security_ip_rules_type" CHECK (rule_type IN ('ALLOWED','BLOCKED')),
      CONSTRAINT "CHK_superadmin_security_ip_rules_reason" CHECK (length(btrim(reason)) BETWEEN 1 AND 4000),
      CONSTRAINT "CHK_superadmin_security_ip_rules_revision" CHECK (revision >= 0),
      CONSTRAINT "FK_superadmin_security_ip_rules_actor" FOREIGN KEY (added_by_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query('CREATE INDEX "IDX_superadmin_security_ip_rules_actor" ON public.superadmin_security_ip_rules(added_by_id)');
    await q.query('CREATE INDEX "IDX_superadmin_security_ip_rules_created" ON public.superadmin_security_ip_rules(created_at)');
    await q.query('CREATE INDEX "IDX_sa_sec_ip_rules_type_active" ON public.superadmin_security_ip_rules(rule_type,created_at) WHERE deleted_at IS NULL');
    await q.query('CREATE UNIQUE INDEX "UQ_superadmin_security_ip_rules_active_range" ON public.superadmin_security_ip_rules(ip_range) WHERE deleted_at IS NULL');
    await q.query(`CREATE FUNCTION public.block_superadmin_security_ip_rules_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Security authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_security_ip_rules FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_security_ip_rules_candidate_write()');
    await q.query('CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_security_ip_rules FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_security_ip_rules_candidate_write()');
  }
  async down(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_security_ip_rules IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_security_ip_rules) THEN RAISE EXCEPTION 'Refusing to remove nonempty security evidence'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_security_ip_rules');
    await q.query('DROP FUNCTION public.block_superadmin_security_ip_rules_candidate_write()');
  }
}
