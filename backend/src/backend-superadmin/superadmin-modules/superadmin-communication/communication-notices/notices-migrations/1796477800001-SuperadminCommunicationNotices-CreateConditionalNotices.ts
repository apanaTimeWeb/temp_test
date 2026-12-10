// RESPONSIBILITY: TypeORM migration for communication-notices: 1796477800001 SuperadminCommunicationNotices CreateConditionalNotices.ts.
// FLOW: migration runner -> SuperadminCommunicationNoticesCreateConditionalNotices1796477800001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Unregistered metadata migration. No live CRUD, broadcast or audience authority. */
export class SuperadminCommunicationNoticesCreateConditionalNotices1796477800001 implements MigrationInterface {
  name = 'SuperadminCommunicationNoticesCreateConditionalNotices1796477800001';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_communication_notices (
      id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP, deleted_at timestamptz NULL,
      title text NOT NULL, message text NOT NULL, valid_till date NULL,
      posted_by_id uuid NULL, revision integer NOT NULL DEFAULT 0,
      CONSTRAINT "PK_sa_notice" PRIMARY KEY (id),
      CONSTRAINT "FK_sa_notice_actor" FOREIGN KEY (posted_by_id) REFERENCES public.users(id) ON DELETE RESTRICT,
      CONSTRAINT "CHK_sa_notice_title" CHECK (length(btrim(title)) BETWEEN 3 AND 120),
      CONSTRAINT "CHK_sa_notice_message" CHECK (length(btrim(message)) BETWEEN 5 AND 4000),
      CONSTRAINT "CHK_sa_notice_valid_date" CHECK (valid_till IS NULL OR valid_till BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'),
      CONSTRAINT "CHK_sa_notice_revision" CHECK (revision >= 0),
      CONSTRAINT "CHK_sa_notice_times" CHECK (updated_at >= created_at AND (deleted_at IS NULL OR deleted_at >= created_at))
    )`);
    await q.query('CREATE INDEX "IDX_sa_notice_created" ON public.superadmin_communication_notices(created_at)');
    await q.query('CREATE INDEX "IDX_sa_notice_actor" ON public.superadmin_communication_notices(posted_by_id)');
    await q.query('CREATE INDEX "IDX_sa_notice_valid_till" ON public.superadmin_communication_notices(valid_till)');
    await q.query(`CREATE FUNCTION public.block_sa_notice_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Notice authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER sa_notice_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_communication_notices FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_notice_write()');
    await q.query('CREATE TRIGGER sa_notice_no_truncate BEFORE TRUNCATE ON public.superadmin_communication_notices FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_notice_write()');
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_communication_notices IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_communication_notices) THEN RAISE EXCEPTION 'Refusing to remove nonempty notice metadata'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_communication_notices');
    await q.query('DROP FUNCTION public.block_sa_notice_write()');
  }
}
