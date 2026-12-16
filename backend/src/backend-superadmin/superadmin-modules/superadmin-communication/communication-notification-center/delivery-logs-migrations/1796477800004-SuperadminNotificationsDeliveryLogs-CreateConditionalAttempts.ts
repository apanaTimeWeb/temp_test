// RESPONSIBILITY: TypeORM migration for notifications-delivery-logs: 1796477800004 SuperadminNotificationsDeliveryLogs CreateConditionalAttempts.ts.
// FLOW: migration runner -> SuperadminNotificationsDeliveryLogsCreateConditionalAttempts1796477800004 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

/** Unregistered candidate; no production activation. */
export class SuperadminNotificationsDeliveryLogsCreateConditionalAttempts1796477800004 implements MigrationInterface {
  name = 'SuperadminNotificationsDeliveryLogsCreateConditionalAttempts1796477800004';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query("CREATE TABLE public.superadmin_notifications_notification_delivery_attempts (\n  id uuid NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  notification_id uuid NOT NULL,\n  channel text NOT NULL,\n  attempt_number integer NOT NULL,\n  attempted_at timestamptz NOT NULL,\n  status text NOT NULL,\n  failure_code text NULL,\n  provider_reference text NULL,\n  cost_minor bigint NULL,\n  currency char(3) NULL,\n  CONSTRAINT \"PK_sa_nt_attempt\" PRIMARY KEY (id),\n  CONSTRAINT \"UQ_sa_nt_attempt_0\" UNIQUE (notification_id,channel,attempt_number),\n  CONSTRAINT \"FK_sa_nt_attempt_0\" FOREIGN KEY (notification_id) REFERENCES public.superadmin_notifications_notifications(id) ON DELETE RESTRICT,\n  CONSTRAINT \"CHK_sa_nt_attempt_channel\" CHECK (channel IN ('EMAIL','SMS','WHATSAPP')),\n  CONSTRAINT \"CHK_sa_nt_attempt_number\" CHECK (attempt_number > 0),\n  CONSTRAINT \"CHK_sa_nt_attempt_status\" CHECK (status IN ('DELIVERED','SENT','FAILED','BOUNCED')),\n  CONSTRAINT \"CHK_sa_nt_attempt_time\" CHECK (attempted_at <= created_at),\n  CONSTRAINT \"CHK_sa_nt_attempt_failure\" CHECK ((failure_code IS NULL OR failure_code IN ('TRANSPORT_FAILURE','PROVIDER_FAILURE','POLICY_DENIED','TIMEOUT')) AND (failure_code IS NULL OR status IN ('FAILED','BOUNCED'))),\n  CONSTRAINT \"CHK_sa_nt_attempt_custody\" CHECK (provider_reference IS NULL AND cost_minor IS NULL AND currency IS NULL)\n)");
    await q.query("CREATE INDEX \"IDX_sa_nt_attempt_0\" ON public.superadmin_notifications_notification_delivery_attempts(attempted_at)");
    await q.query("CREATE INDEX \"IDX_sa_nt_attempt_status_time\" ON public.superadmin_notifications_notification_delivery_attempts(status,attempted_at)");
    await q.query("CREATE FUNCTION public.block_sa_nt_attempt_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Conditional authority not activated' USING ERRCODE = '55000'; END; $$");
    await q.query("CREATE TRIGGER sa_nt_attempt_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_notifications_notification_delivery_attempts FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_nt_attempt_write()");
    await q.query("CREATE TRIGGER sa_nt_attempt_no_truncate BEFORE TRUNCATE ON public.superadmin_notifications_notification_delivery_attempts FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_nt_attempt_write()");
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query("LOCK TABLE public.superadmin_notifications_notification_delivery_attempts IN ACCESS EXCLUSIVE MODE");
    await q.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_notifications_notification_delivery_attempts) THEN RAISE EXCEPTION 'Refusing to remove nonempty metadata'; END IF; END; $$");
    await q.query("DROP TABLE public.superadmin_notifications_notification_delivery_attempts");
    await q.query("DROP FUNCTION public.block_sa_nt_attempt_write()");
  }
}
