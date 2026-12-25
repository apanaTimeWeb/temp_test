// RESPONSIBILITY: Forward additive migration adding case-insensitive partial unique indexes for admin_expense_categories and admin_expenses (AD-U25-B21).
// FLOW: TypeORM migration runner -> PostgreSQL (TENANT_DB)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminAccountingExpensesAddPartialUniqueIndexes1796600000133 implements MigrationInterface {
  name = 'AdminAccountingExpensesAddPartialUniqueIndexes1796600000133';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_expense_categories
        DROP CONSTRAINT IF EXISTS "UQ_adm_exp_cat_gym_name";
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_exp_cat_library_name_ci"
        ON public.admin_expense_categories (library_id, LOWER(BTRIM(name)))
        WHERE deleted_at IS NULL;
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_exp_library_voucher_no_ci"
        ON public.admin_expenses (library_id, LOWER(BTRIM(voucher_no)))
        WHERE voucher_no IS NOT NULL AND BTRIM(voucher_no) <> '' AND deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_exp_library_voucher_no_ci";`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_exp_cat_library_name_ci";`);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public'
             AND table_name = 'admin_expense_categories'
             AND column_name = 'library_id'
        ) AND NOT EXISTS (
          SELECT 1 FROM pg_constraint c
            JOIN pg_class t ON t.oid = c.conrelid
            JOIN pg_namespace n ON n.oid = t.relnamespace
           WHERE n.nspname = 'public'
             AND t.relname = 'admin_expense_categories'
             AND c.conname = 'UQ_adm_exp_cat_gym_name'
        ) THEN
          ALTER TABLE public.admin_expense_categories
            ADD CONSTRAINT "UQ_adm_exp_cat_gym_name" UNIQUE (library_id, name);
        END IF;
      END $$;
    `);
  }
}
