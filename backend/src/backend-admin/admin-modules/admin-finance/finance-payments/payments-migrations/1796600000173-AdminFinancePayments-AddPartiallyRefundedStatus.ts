// RESPONSIBILITY: Forward additive migration adding PARTIALLY_REFUNDED to public.admin_payments_status_enum (FIN-02).
// FLOW: TypeORM migration runner -> up() adds enum value idempotently -> down() no-op (PG enum values are append-only)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinancePaymentsAddPartiallyRefundedStatus1796600000173 implements MigrationInterface {
  name = 'AdminFinancePaymentsAddPartiallyRefundedStatus1796600000173';
  transaction = false;

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1
            FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
           WHERE n.nspname = 'public'
             AND t.typname = 'admin_payments_status_enum'
        ) THEN
          ALTER TYPE public.admin_payments_status_enum ADD VALUE IF NOT EXISTS 'PARTIALLY_REFUNDED';
        END IF;
      END
      $$;
    `);
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL enum values cannot be dropped safely without recreating the enum type.
  }
}
