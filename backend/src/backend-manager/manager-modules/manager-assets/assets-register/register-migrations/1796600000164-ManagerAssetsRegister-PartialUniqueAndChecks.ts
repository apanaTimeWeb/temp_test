// RESPONSIBILITY: Forward migration replacing non-partial UQ_adm_assets_gym_code with partial unique index and adding NOT VALID accounting CHECKs.
// FLOW: TypeORM migration runner -> public.admin_assets

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerAssetsRegisterPartialUniqueAndChecks1796600000164 implements MigrationInterface {
  name = 'ManagerAssetsRegisterPartialUniqueAndChecks1796600000164';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_assets
      DROP CONSTRAINT IF EXISTS "UQ_adm_assets_gym_code";
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_assets_gym_code_active"
      ON public.admin_assets (library_id, asset_code)
      WHERE deleted_at IS NULL;
    `);

    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_adm_assets_book_le_cost'
             AND conrelid = 'public.admin_assets'::regclass
        ) THEN
          ALTER TABLE public.admin_assets
          ADD CONSTRAINT "CHK_adm_assets_book_le_cost"
          CHECK (current_book_value_minor <= purchase_cost_minor) NOT VALID;
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_adm_assets_warranty_ge_purchase'
             AND conrelid = 'public.admin_assets'::regclass
        ) THEN
          ALTER TABLE public.admin_assets
          ADD CONSTRAINT "CHK_adm_assets_warranty_ge_purchase"
          CHECK (warranty_expiry_date IS NULL OR warranty_expiry_date >= purchase_date) NOT VALID;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_assets
      DROP CONSTRAINT IF EXISTS "CHK_adm_assets_warranty_ge_purchase";
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_assets
      DROP CONSTRAINT IF EXISTS "CHK_adm_assets_book_le_cost";
    `);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_assets_gym_code_active";`);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'UQ_adm_assets_gym_code'
             AND conrelid = 'public.admin_assets'::regclass
        ) THEN
          ALTER TABLE public.admin_assets
          ADD CONSTRAINT "UQ_adm_assets_gym_code" UNIQUE (library_id, asset_code);
        END IF;
      END $$;
    `);
  }
}
