// RESPONSIBILITY: Add partial unique index on superadmin_billing_invoices(invoice_number) WHERE deleted_at IS NULL matching ON CONFLICT (invoice_number) WHERE deleted_at IS NULL DO NOTHING (fixes live 42P10 crash on manual subscription & auto-invoice).
// FLOW: run-master-migrations -> SuperadminBillingInvoicesPartialUniqueActiveInvoiceNumber1796600000149 -> PostgreSQL (public.superadmin_billing_invoices)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBillingInvoicesPartialUniqueActiveInvoiceNumber1796600000149 implements MigrationInterface {
  public readonly name = 'SuperadminBillingInvoicesPartialUniqueActiveInvoiceNumber1796600000149';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.superadmin_billing_invoices') IS NULL THEN
          RETURN;
        END IF;

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_sa_invoices_number_active"
          ON public.superadmin_billing_invoices (invoice_number)
          WHERE deleted_at IS NULL;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`DROP INDEX IF EXISTS public."UQ_sa_invoices_number_active";`);
  }
}
