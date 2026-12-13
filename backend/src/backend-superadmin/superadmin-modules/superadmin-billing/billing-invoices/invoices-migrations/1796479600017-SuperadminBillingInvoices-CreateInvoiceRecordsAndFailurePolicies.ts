// RESPONSIBILITY: Creates MASTER_DB tables superadmin_billing_invoices_records and superadmin_billing_failure_policies used by SuperadminBillingInvoicesSearchRepository.
// FLOW: migration runner -> SuperadminBillingInvoicesCreateInvoiceRecordsAndFailurePolicies1796479600017 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminBillingInvoicesCreateInvoiceRecordsAndFailurePolicies1796479600017 implements MigrationInterface {
  public readonly name = 'SuperadminBillingInvoicesCreateInvoiceRecordsAndFailurePolicies1796479600017';

  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public."superadmin_billing_invoices_records" (
        "id" text PRIMARY KEY,
        "invoice_number" text NOT NULL,
        "payload" jsonb NOT NULL,
        "updated_at" timestamptz NOT NULL DEFAULT NOW(),
        "deleted_at" timestamptz
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_sa_billing_invoices_records_number_active"
      ON public."superadmin_billing_invoices_records" ("invoice_number")
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public."superadmin_billing_failure_policies" (
        "id" text PRIMARY KEY,
        "payload" jsonb NOT NULL,
        "updated_at" timestamptz NOT NULL DEFAULT NOW()
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query('DROP TABLE IF EXISTS public."superadmin_billing_failure_policies"');
    await queryRunner.query('DROP INDEX IF EXISTS public."UQ_sa_billing_invoices_records_number_active"');
    await queryRunner.query('DROP TABLE IF EXISTS public."superadmin_billing_invoices_records"');
  }
}
