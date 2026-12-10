// RESPONSIBILITY: Owner-local conditional security DDL; excluded from active migration registries.
// FLOW: migration runner -> SuperadminSecurityThreatsCreateConditionalSchema1796477400005 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSecurityThreatsCreateConditionalSchema1796477400005 implements MigrationInterface {
  name='SuperadminSecurityThreatsCreateConditionalSchema1796477400005';
  async up(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_security_threat_records (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      category text NOT NULL,
      severity text NOT NULL,
      detected_at timestamptz NOT NULL,
      status text NOT NULL,
      reported_by_id uuid NOT NULL,
      source_ip inet NULL,
      target_user_id uuid NULL,
      reason text NULL,
      revision integer NOT NULL,
      CONSTRAINT "PK_superadmin_security_threat_records" PRIMARY KEY (id),
      CONSTRAINT "CHK_superadmin_security_threat_records_category" CHECK (length(btrim(category)) BETWEEN 1 AND 128),
      CONSTRAINT "CHK_superadmin_security_threat_records_severity" CHECK (length(btrim(severity)) BETWEEN 1 AND 64),
      CONSTRAINT "CHK_superadmin_security_threat_records_status" CHECK (length(btrim(status)) BETWEEN 1 AND 64),
      CONSTRAINT "CHK_superadmin_security_threat_records_revision" CHECK (revision >= 0),
      CONSTRAINT "CHK_superadmin_security_threat_records_not_deleted" CHECK (deleted_at IS NULL),
      CONSTRAINT "CHK_sa_sec_threat_reason" CHECK (reason IS NULL OR length(btrim(reason)) BETWEEN 1 AND 1000),
      CONSTRAINT "FK_superadmin_security_threat_records_actor" FOREIGN KEY (reported_by_id) REFERENCES public.users(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_sa_sec_threat_target_user" FOREIGN KEY (target_user_id) REFERENCES public.users(id) ON DELETE RESTRICT
    )`);
    await q.query('CREATE INDEX "IDX_superadmin_security_threat_records_actor" ON public.superadmin_security_threat_records(reported_by_id)');
    await q.query('CREATE INDEX "IDX_superadmin_security_threat_records_status_time" ON public.superadmin_security_threat_records(status,detected_at)');
    await q.query('CREATE INDEX "IDX_superadmin_security_threat_records_detected" ON public.superadmin_security_threat_records(detected_at)');
    await q.query('CREATE INDEX "IDX_sa_sec_threat_severity_status" ON public.superadmin_security_threat_records(severity,status,detected_at)');
    await q.query('CREATE INDEX "IDX_sa_sec_threat_target_user" ON public.superadmin_security_threat_records(target_user_id)');

    await q.query(`CREATE FUNCTION public.block_superadmin_security_threat_records_candidate_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Security authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER candidate_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_security_threat_records FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_security_threat_records_candidate_write()');
    await q.query('CREATE TRIGGER candidate_no_truncate BEFORE TRUNCATE ON public.superadmin_security_threat_records FOR EACH STATEMENT EXECUTE FUNCTION public.block_superadmin_security_threat_records_candidate_write()');
  }
  async down(q:QueryRunner):Promise<void>{
    if(q.isTransactionActive!==true)throw new Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_security_threat_records IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_security_threat_records) THEN RAISE EXCEPTION 'Refusing to remove nonempty security evidence'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_security_threat_records');
    await q.query('DROP FUNCTION public.block_superadmin_security_threat_records_candidate_write()');
  }
}
