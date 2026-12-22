// RESPONSIBILITY: Forward-only migration aligning admin_assets_amc_status_enum and partial soft-delete indexes on admin_assets and admin_complaints (Rule 24, 39B).
// FLOW: master-runtime-migrations.registry.ts -> AdminCoreSyncEnumAndPartialIndexes1796600000041 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCoreSyncEnumAndPartialIndexes1796600000041 implements MigrationInterface {
  name = 'AdminCoreSyncEnumAndPartialIndexes1796600000041';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $enum_sync$
      BEGIN
        IF EXISTS (
          SELECT 1
          FROM pg_type t
          JOIN pg_namespace n ON n.oid = t.typnamespace
          WHERE n.nspname = 'public' AND t.typname = 'admin_assets_amc_status_enum'
        ) THEN
          ALTER TYPE public.admin_assets_amc_status_enum ADD VALUE IF NOT EXISTS 'NOT_APPLICABLE';
        END IF;
      END $enum_sync$;
    `);

    await queryRunner.query(`ALTER TABLE public.admin_assets DROP CONSTRAINT IF EXISTS "UQ_adm_assets_gym_code"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_assets_gym_code"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_assets_gym_code"
        ON public.admin_assets (library_id, asset_code)
        WHERE deleted_at IS NULL
    `);

    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_comp_gym_status"`);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_comp_gym_status"
        ON public.admin_complaints (library_id, branch_id, status)
        WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Enum values cannot be safely dropped in PostgreSQL without recreating the type.
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_assets_gym_code"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_assets_gym_code"
        ON public.admin_assets (library_id, asset_code)
    `);

    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_comp_gym_status"`);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_comp_gym_status"
        ON public.admin_complaints (library_id, branch_id, status)
    `);
  }
}
