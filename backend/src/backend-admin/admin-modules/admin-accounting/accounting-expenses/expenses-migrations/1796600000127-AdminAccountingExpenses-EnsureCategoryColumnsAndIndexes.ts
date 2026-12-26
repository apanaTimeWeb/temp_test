// RESPONSIBILITY: Forward additive migration ensuring color and is_active columns exist on public.admin_expense_categories (AD-U25-B16).
// FLOW: TypeORM migration runner -> PostgreSQL (TENANT_DB)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminAccountingExpensesEnsureCategoryColumns1796600000127 implements MigrationInterface {
  name = 'AdminAccountingExpensesEnsureCategoryColumns1796600000127';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_expense_categories
        ADD COLUMN IF NOT EXISTS color varchar(32) NOT NULL DEFAULT '#64748b',
        ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_expense_categories
        DROP COLUMN IF EXISTS is_active,
        DROP COLUMN IF EXISTS color;
    `);
  }
}
