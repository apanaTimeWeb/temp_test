// RESPONSIBILITY: Transactional, unregistered conditional DDL; fail closed on every write.
// FLOW: migration runner -> SuperadminCommunicationNoticesNoticeAudienceCreateConditional1796479500001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminCommunicationNoticesNoticeAudienceCreateConditional1796479500001 implements MigrationInterface {
  name = 'SuperadminCommunicationNoticesNoticeAudienceCreateConditional1796479500001';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_communication_notice_audiences (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      notice_id uuid NOT NULL,
      library_id uuid NULL,
      branch_ref_id uuid NULL,
      target_role_id uuid NULL,
      CONSTRAINT "PK_sa_notice_audience" PRIMARY KEY (id),
      CONSTRAINT "FK_sa_notice_audience_notice_id" FOREIGN KEY (notice_id) REFERENCES public.superadmin_communication_notices(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_sa_notice_audience_library_id" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_sa_notice_audience_target_role_id" FOREIGN KEY (target_role_id) REFERENCES public.roles(id) ON DELETE RESTRICT,
      CONSTRAINT "CHK_sa_notice_audience_branch" CHECK (branch_ref_id IS NULL OR library_id IS NOT NULL),
      CONSTRAINT "CHK_sa_notice_audience_explicit" CHECK (library_id IS NOT NULL OR target_role_id IS NOT NULL),
      CONSTRAINT "CHK_sa_notice_audience_time" CHECK (updated_at >= created_at AND (deleted_at IS NULL OR deleted_at >= created_at))
    )`);
    await q.query('CREATE INDEX "IDX_sa_notice_audience_notice" ON public.superadmin_communication_notice_audiences(notice_id)');
    await q.query('CREATE INDEX "IDX_sa_notice_audience_library" ON public.superadmin_communication_notice_audiences(library_id)');
    await q.query('CREATE INDEX "IDX_sa_notice_audience_role" ON public.superadmin_communication_notice_audiences(target_role_id)');
    await q.query(`CREATE FUNCTION public.block_sa_notice_audience_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER sa_notice_audience_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_communication_notice_audiences FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_notice_audience_write()');
    await q.query('CREATE TRIGGER sa_notice_audience_no_truncate BEFORE TRUNCATE ON public.superadmin_communication_notice_audiences FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_notice_audience_write()');
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_communication_notice_audiences IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_communication_notice_audiences) THEN RAISE EXCEPTION 'Refusing to remove nonempty conditional table'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_communication_notice_audiences');
    await q.query('DROP FUNCTION public.block_sa_notice_audience_write()');
  }
}
