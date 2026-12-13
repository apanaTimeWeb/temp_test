// RESPONSIBILITY: TENANT_DB migration creating admin_expense_categories and admin_expenses with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.admin_expense_categories, public.admin_expenses

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminAccountingExpensesCreateTables1796500000002 implements MigrationInterface {
  name = 'AdminAccountingExpensesCreateTables1796500000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_expense_categories (
        id uuid NOT NULL,
        library_id uuid NOT NULL,
        name varchar(80) NOT NULL,
        color varchar(32) NOT NULL DEFAULT '#64748b',
        budget_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        is_active boolean NOT NULL DEFAULT true,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_adm_exp_categories" PRIMARY KEY (id),
        CONSTRAINT "UQ_adm_exp_cat_gym_name" UNIQUE (library_id, name),
        CONSTRAINT "CHK_adm_exp_cat_budget" CHECK (budget_minor >= 0)
      );
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_expenses (
        id uuid NOT NULL,
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        expense_date date NOT NULL,
        category_id uuid NULL,
        category_name varchar(80) NOT NULL,
        description varchar(255) NOT NULL,
        amount_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        paid_by varchar(120) NOT NULL,
        mode varchar(24) NOT NULL,
        vendor_name varchar(120) NULL,
        voucher_no varchar(64) NULL,
        receipt_url text NULL,
        is_petty_cash_request boolean NOT NULL DEFAULT false,
        requested_by varchar(120) NULL,
        status varchar(32) NOT NULL DEFAULT 'APPROVED',
        rejection_reason varchar(255) NULL,
        approved_by varchar(120) NULL,
        approved_at timestamptz NULL,
        notes text NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_adm_expenses" PRIMARY KEY (id),
        CONSTRAINT "FK_adm_exp_category_id" FOREIGN KEY (category_id) REFERENCES public.admin_expense_categories (id) ON DELETE SET NULL,
        CONSTRAINT "CHK_adm_exp_amt_pos" CHECK (amount_minor > 0)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_exp_gym_branch_date"
      ON public.admin_expenses (library_id, branch_id, expense_date)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_exp_gym_branch_date";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_expenses;`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_expense_categories;`);
  }
}
