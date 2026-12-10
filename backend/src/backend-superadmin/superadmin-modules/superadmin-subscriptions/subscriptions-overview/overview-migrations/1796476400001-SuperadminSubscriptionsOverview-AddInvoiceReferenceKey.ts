// RESPONSIBILITY: Additive transactional MASTER_DB migration; no production invocation.
// FLOW: migration runner -> SuperadminSubscriptionsOverviewAddInvoiceReferenceKey1796476400001 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminSubscriptionsOverviewAddInvoiceReferenceKey1796476400001 implements MigrationInterface {
  public readonly name = 'SuperadminSubscriptionsOverviewAddInvoiceReferenceKey1796476400001';
  public async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Migration requires transaction');
    await queryRunner.query("ALTER TABLE public.\"superadmin_saas_subscriptions\" ADD CONSTRAINT \"UQ_superadmin_saas_subscriptions_id_library_id\" UNIQUE (\"id\",\"library_id\")");
  }
  public async down(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) throw new Error('Rollback requires transaction');
    await queryRunner.query("ALTER TABLE public.\"superadmin_saas_subscriptions\" DROP CONSTRAINT \"UQ_superadmin_saas_subscriptions_id_library_id\"");
  }
}
