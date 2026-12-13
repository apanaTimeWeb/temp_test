// RESPONSIBILITY: TENANT_DB migration creating admin_daily_settlements with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.admin_daily_settlements

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminAccountingDailySettlementCreateTable1796500000001 implements MigrationInterface {
  name = 'AdminAccountingDailySettlementCreateTable1796500000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_daily_settlements (
        id uuid NOT NULL,
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        settlement_date date NOT NULL,
        shift_name varchar(80) NOT NULL,
        manager_id uuid NOT NULL,
        manager_name varchar(120) NULL,
        opening_cash_minor bigint NOT NULL DEFAULT 0,
        cash_collected_minor bigint NOT NULL DEFAULT 0,
        upi_collected_minor bigint NOT NULL DEFAULT 0,
        expenses_paid_minor bigint NOT NULL DEFAULT 0,
        expected_closing_cash_minor bigint NOT NULL DEFAULT 0,
        actual_handover_cash_minor bigint NOT NULL DEFAULT 0,
        difference_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        bank_deposit_slip_url text NULL,
        bank_reference_number varchar(120) NULL,
        manager_notes text NULL,
        admin_notes text NULL,
        status varchar(32) NOT NULL DEFAULT 'PENDING_APPROVAL',
        resolution_action varchar(32) NULL,
        approved_by varchar(120) NULL,
        approved_at timestamptz NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_adm_daily_settlements" PRIMARY KEY (id),
        CONSTRAINT "UQ_adm_settle_gym_br_dt_sh" UNIQUE (library_id, branch_id, settlement_date, shift_name),
        CONSTRAINT "CHK_adm_settle_cash_nonneg" CHECK (opening_cash_minor >= 0 AND cash_collected_minor >= 0 AND upi_collected_minor >= 0)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_settle_gym_status"
      ON public.admin_daily_settlements (library_id, status)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_settle_gym_status";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_daily_settlements;`);
  }
}
