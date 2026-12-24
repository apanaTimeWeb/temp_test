// RESPONSIBILITY: Add append-only superadmin_billing_credit_note_records ledger table, manual payment verification columns on invoice records, and auto_generate RBAC permission.
// FLOW: migration runner -> SuperadminBillingInvoicesCreateCreditNoteRecordsAndSyncPermissions1796600000076 -> MASTER_DB

import type { MigrationInterface, QueryRunner } from 'typeorm';

const AUTO_GEN_PERMISSION = 'superadmin.billing.invoices.auto_generate';

export class SuperadminBillingInvoicesCreateCreditNoteRecordsAndSyncPermissions1796600000076
  implements MigrationInterface
{
  name = 'SuperadminBillingInvoicesCreateCreditNoteRecordsAndSyncPermissions1796600000076';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        ADD COLUMN IF NOT EXISTS payment_reference text,
        ADD COLUMN IF NOT EXISTS verified_at timestamptz,
        ADD COLUMN IF NOT EXISTS verified_by uuid
    `);

    await q.query(`
      CREATE TABLE IF NOT EXISTS public.superadmin_billing_credit_note_records (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        credit_note_number text NOT NULL,
        invoice_id text NOT NULL,
        library_id text NOT NULL DEFAULT '',
        amount_minor bigint NOT NULL,
        currency char(3) NOT NULL DEFAULT 'INR',
        reason text NOT NULL,
        issued_by uuid,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "PK_sa_billing_credit_note_records" PRIMARY KEY (id),
        CONSTRAINT "UQ_sa_billing_cn_records_number" UNIQUE (credit_note_number),
        CONSTRAINT "CHK_sa_billing_cn_records_amount" CHECK (amount_minor > 0),
        CONSTRAINT "CHK_sa_billing_cn_records_currency" CHECK (currency ~ '^[A-Z]{3}$'),
        CONSTRAINT "CHK_sa_billing_cn_records_reason" CHECK (length(btrim(reason)) BETWEEN 3 AND 500)
      )
    `);

    await q.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_billing_cn_records_invoice_id"
      ON public.superadmin_billing_credit_note_records (invoice_id, created_at DESC)
    `);

    await q.query(`
      CREATE OR REPLACE FUNCTION public.block_sa_billing_cn_records_mutation()
      RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        RAISE EXCEPTION 'Billing credit note records ledger is append-only; UPDATE and DELETE are forbidden'
          USING ERRCODE = '55000';
      END;
      $$
    `);
    await q.query(
      'DROP TRIGGER IF EXISTS sa_billing_cn_records_append_only ON public.superadmin_billing_credit_note_records',
    );
    await q.query(`
      CREATE TRIGGER sa_billing_cn_records_append_only
      BEFORE UPDATE OR DELETE ON public.superadmin_billing_credit_note_records
      FOR EACH STATEMENT EXECUTE FUNCTION public.block_sa_billing_cn_records_mutation()
    `);

    await q.query(
      `INSERT INTO public.permissions (id, permission_key, module_key, action_key, description, created_at, updated_at, deleted_at)
       VALUES (gen_random_uuid(), $1, 'superadmin.billing.invoices', 'auto_generate', 'Run idempotent auto-invoice generation from active SaaS subscriptions', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
       ON CONFLICT (permission_key) DO UPDATE SET
         module_key = EXCLUDED.module_key,
         action_key = EXCLUDED.action_key,
         description = EXCLUDED.description,
         deleted_at = NULL,
         updated_at = CURRENT_TIMESTAMP`,
      [AUTO_GEN_PERMISSION],
    );

    await q.query(
      `INSERT INTO public.permission_role_assignments (id, role_id, permission_id, created_at, updated_at, deleted_at)
       SELECT gen_random_uuid(), r.id, p.id, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL
       FROM public.roles r
       CROSS JOIN public.permissions p
       WHERE r.deleted_at IS NULL
         AND lower(r.name) IN ('superadmin', 'platform_admin', 'platform_superadmin')
         AND p.permission_key = $1
         AND p.deleted_at IS NULL
       ON CONFLICT (role_id, permission_id) DO UPDATE SET
         deleted_at = NULL,
         updated_at = CURRENT_TIMESTAMP`,
      [AUTO_GEN_PERMISSION],
    );
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(
      `UPDATE public.permission_role_assignments pa
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       FROM public.permissions p WHERE pa.permission_id = p.id AND p.permission_key = $1`,
      [AUTO_GEN_PERMISSION],
    );
    await q.query(
      `UPDATE public.permissions SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE permission_key = $1`,
      [AUTO_GEN_PERMISSION],
    );
    await q.query(
      'DROP TRIGGER IF EXISTS sa_billing_cn_records_append_only ON public.superadmin_billing_credit_note_records',
    );
    await q.query('DROP FUNCTION IF EXISTS public.block_sa_billing_cn_records_mutation()');
    await q.query('DROP TABLE IF EXISTS public.superadmin_billing_credit_note_records');
    await q.query(`
      ALTER TABLE public.superadmin_billing_invoices_records
        DROP COLUMN IF EXISTS payment_reference,
        DROP COLUMN IF EXISTS verified_at,
        DROP COLUMN IF EXISTS verified_by
    `);
  }
}
