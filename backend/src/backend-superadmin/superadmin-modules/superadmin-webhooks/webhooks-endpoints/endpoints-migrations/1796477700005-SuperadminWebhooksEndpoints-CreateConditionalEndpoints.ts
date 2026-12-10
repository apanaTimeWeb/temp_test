// RESPONSIBILITY: TypeORM migration for webhooks-endpoints: 1796477700005 SuperadminWebhooksEndpoints CreateConditionalEndpoints.ts.
// FLOW: migration runner -> SuperadminWebhooksEndpointsCreateConditionalEndpoints1796477700005 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminWebhooksEndpointsCreateConditionalEndpoints1796477700005 implements MigrationInterface {
  name = 'SuperadminWebhooksEndpointsCreateConditionalEndpoints1796477700005';
  async up(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional migration requires transaction');
    await q.query("CREATE TABLE public.superadmin_webhooks_webhook_endpoints (\n  id uuid NOT NULL,\n  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,\n  deleted_at timestamptz NULL,\n  url text NOT NULL,\n  description text NOT NULL,\n  event_names text[] NOT NULL,\n  secret_ref text NULL,\n  is_active boolean NOT NULL DEFAULT FALSE,\n  last_delivered_at timestamptz NULL,\n  revision integer NOT NULL DEFAULT 0,\n  CONSTRAINT \"PK_sa_wh_endpoint\" PRIMARY KEY (id),\n  CONSTRAINT \"CHK_sa_wh_endpoint_events\" CHECK (cardinality(event_names) BETWEEN 1 AND 13 AND array_position(event_names, NULL) IS NULL AND event_names <@ ARRAY['tenant.created','tenant.suspended','branch.created','subscription.renewed','subscription.expired','payment.success','payment.failed','attendance.checkin','attendance.biometric_sync','invoice.generated','invoice.overdue','member.admitted','member.expired']::text[] AND cardinality(event_names) = (CASE WHEN 'tenant.created' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'tenant.suspended' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'branch.created' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'subscription.renewed' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'subscription.expired' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'payment.success' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'payment.failed' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'attendance.checkin' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'attendance.biometric_sync' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'invoice.generated' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'invoice.overdue' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'member.admitted' = ANY(event_names) THEN 1 ELSE 0 END) + (CASE WHEN 'member.expired' = ANY(event_names) THEN 1 ELSE 0 END)),\n  CONSTRAINT \"CHK_sa_wh_endpoint_url\" CHECK (length(url) BETWEEN 1 AND 2048 AND url LIKE 'https://%' AND url !~ '[?#@]'),\n  CONSTRAINT \"CHK_sa_wh_endpoint_description\" CHECK (length(btrim(description)) BETWEEN 1 AND 512),\n  CONSTRAINT \"CHK_sa_wh_endpoint_inactive\" CHECK (is_active = FALSE AND secret_ref IS NULL AND last_delivered_at IS NULL),\n  CONSTRAINT \"CHK_sa_wh_endpoint_revision\" CHECK (revision >= 0),\n  CONSTRAINT \"CHK_sa_wh_endpoint_retention\" CHECK (deleted_at IS NULL)\n)");
    await q.query("CREATE INDEX \"IDX_sa_wh_endpoint_active\" ON public.superadmin_webhooks_webhook_endpoints(is_active,created_at)");
    await q.query("CREATE FUNCTION public.block_sa_wh_endpoint_write() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Webhook authority not activated' USING ERRCODE = '55000'; END; $$");
    await q.query("CREATE TRIGGER sa_wh_endpoint_no_write BEFORE INSERT OR UPDATE OR DELETE ON public.superadmin_webhooks_webhook_endpoints FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_wh_endpoint_write()");
    await q.query("CREATE TRIGGER sa_wh_endpoint_no_truncate BEFORE TRUNCATE ON public.superadmin_webhooks_webhook_endpoints FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_wh_endpoint_write()");
  }
  async down(q:QueryRunner):Promise<void> {
    if(q.isTransactionActive!==true)throw Error('Conditional rollback requires transaction');
    await q.query("LOCK TABLE public.superadmin_webhooks_webhook_endpoints IN ACCESS EXCLUSIVE MODE");
    await q.query("DO $$ BEGIN IF EXISTS (SELECT 1 FROM public.superadmin_webhooks_webhook_endpoints) THEN RAISE EXCEPTION 'Refusing to remove nonempty webhook metadata'; END IF; END; $$");
    await q.query("DROP TABLE public.superadmin_webhooks_webhook_endpoints");
    await q.query("DROP FUNCTION public.block_sa_wh_endpoint_write()");
  }
}
