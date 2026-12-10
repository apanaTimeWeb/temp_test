// RESPONSIBILITY: Transactional, unregistered conditional DDL; fail closed on every write.
// FLOW: migration runner -> SuperadminNotificationsOverviewDispatchNotificationRecipientCreateConditional1796479500002 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminNotificationsOverviewDispatchNotificationRecipientCreateConditional1796479500002 implements MigrationInterface {
  name = 'SuperadminNotificationsOverviewDispatchNotificationRecipientCreateConditional1796479500002';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query(`CREATE TABLE public.superadmin_notifications_notification_recipients (
      id uuid NOT NULL,
      created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at timestamptz NULL,
      notification_id uuid NOT NULL,
      library_id uuid NULL,
      recipient_user_id uuid NOT NULL,
      read_at timestamptz NULL,
      CONSTRAINT "PK_sa_notification_recipient" PRIMARY KEY (id),
      CONSTRAINT "FK_sa_notification_recipient_notification_id" FOREIGN KEY (notification_id) REFERENCES public.superadmin_notifications_notifications(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_sa_notification_recipient_library_id" FOREIGN KEY (library_id) REFERENCES public.libraries(id) ON DELETE RESTRICT,
      CONSTRAINT "FK_sa_notification_recipient_recipient_user_id" FOREIGN KEY (recipient_user_id) REFERENCES public.users(id) ON DELETE RESTRICT,
      CONSTRAINT "CHK_sa_notification_recipient_time" CHECK (updated_at >= created_at AND (read_at IS NULL OR (read_at >= created_at AND read_at <= updated_at))),
      CONSTRAINT "UQ_sa_notification_recipient_recipient" UNIQUE (notification_id, recipient_user_id)
    )`);
    await q.query('CREATE INDEX "IDX_sa_notification_recipient_library" ON public.superadmin_notifications_notification_recipients(library_id)');
    await q.query('CREATE INDEX "IDX_sa_notification_recipient_recipient" ON public.superadmin_notifications_notification_recipients(recipient_user_id)');
    await q.query(`CREATE FUNCTION public.block_sa_notification_recipient_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $$`);
    await q.query('CREATE TRIGGER sa_notification_recipient_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_notifications_notification_recipients FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_notification_recipient_write()');
    await q.query('CREATE TRIGGER sa_notification_recipient_no_truncate BEFORE TRUNCATE ON public.superadmin_notifications_notification_recipients FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_notification_recipient_write()');
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query('LOCK TABLE public.superadmin_notifications_notification_recipients IN ACCESS EXCLUSIVE MODE');
    await q.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_notifications_notification_recipients) THEN RAISE EXCEPTION 'Refusing to remove nonempty conditional table'; END IF; END; $$`);
    await q.query('DROP TABLE public.superadmin_notifications_notification_recipients');
    await q.query('DROP FUNCTION public.block_sa_notification_recipient_write()');
  }
}
