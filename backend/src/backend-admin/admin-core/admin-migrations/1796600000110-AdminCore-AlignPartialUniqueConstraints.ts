// RESPONSIBILITY: Forward-only migration fixing case-mismatch DROP CONSTRAINT NO-OPs and aligning partial unique active indexes (Rule 24, 100).
// FLOW: master-runtime-migrations.registry.ts -> AdminCoreAlignPartialUniqueConstraints1796600000110 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCoreAlignPartialUniqueConstraints1796600000110 implements MigrationInterface {
  name = 'AdminCoreAlignPartialUniqueConstraints1796600000110';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. admin_membership_plans: drop unquoted lowercase legacy constraint + old case-sensitive partial index
    await queryRunner.query(`ALTER TABLE public.admin_membership_plans DROP CONSTRAINT IF EXISTS uq_adm_mem_plans_gym_name`);
    await queryRunner.query(`ALTER TABLE public.admin_membership_plans DROP CONSTRAINT IF EXISTS "UQ_adm_mem_plans_gym_name"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_mem_plans_gym_name_active"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_mem_plans_gym_name_active"
      ON public.admin_membership_plans (library_id, LOWER(name))
      WHERE deleted_at IS NULL
    `);

    // 2. admin_coupons: drop unquoted lowercase legacy constraint + old case-sensitive partial index
    await queryRunner.query(`ALTER TABLE public.admin_coupons DROP CONSTRAINT IF EXISTS uq_adm_coupons_gym_code`);
    await queryRunner.query(`ALTER TABLE public.admin_coupons DROP CONSTRAINT IF EXISTS "UQ_adm_coupons_gym_code"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public.uq_adm_coupons_gym_code_active`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_coupons_gym_code_active"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_coupons_gym_code_active"
      ON public.admin_coupons (library_id, LOWER(code))
      WHERE deleted_at IS NULL
    `);

    // 3. admin_whatsapp_templates: drop non-partial case-sensitive constraint, create case-insensitive active partial index
    await queryRunner.query(`ALTER TABLE public.admin_whatsapp_templates DROP CONSTRAINT IF EXISTS uq_adm_wa_tpl_gym_key`);
    await queryRunner.query(`ALTER TABLE public.admin_whatsapp_templates DROP CONSTRAINT IF EXISTS "UQ_adm_wa_tpl_gym_key"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_wa_tpl_gym_key_active"
      ON public.admin_whatsapp_templates (library_id, LOWER(template_key))
      WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_wa_tpl_gym_key_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_coupons_gym_code_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_mem_plans_gym_name_active"`);
  }
}
