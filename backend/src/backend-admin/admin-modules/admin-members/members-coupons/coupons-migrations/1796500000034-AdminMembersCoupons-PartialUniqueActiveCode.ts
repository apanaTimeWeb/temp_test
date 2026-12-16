// RESPONSIBILITY: Additive migration converting UQ_adm_coupons_gym_code to partial unique index for active rows (Rule 100).
// FLOW: TypeORM migration runner -> up() replaces constraint with partial index -> down() restores constraint

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersCouponsPartialUniqueActiveCode1796500000034 implements MigrationInterface {
  name = 'AdminMembersCouponsPartialUniqueActiveCode1796500000034';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_coupons
        DROP CONSTRAINT IF EXISTS "UQ_adm_coupons_gym_code"
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS UQ_adm_coupons_gym_code_active
      ON public.admin_coupons (library_id, code)
      WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.UQ_adm_coupons_gym_code_active`);
    await queryRunner.query(`
      ALTER TABLE public.admin_coupons
        ADD CONSTRAINT "UQ_adm_coupons_gym_code" UNIQUE (library_id, code)
    `);
  }
}
