// RESPONSIBILITY: Additive TENANT_DB migration replacing global unique plan name constraint with active partial index (Rule 100).
// FLOW: TypeORM migration runner -> up() creates partial unique index -> down() drops index cleanly

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersPlansPartialUniqueActiveName1796500000036 implements MigrationInterface {
  name = 'AdminMembersPlansPartialUniqueActiveName1796500000036';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.admin_membership_plans DROP CONSTRAINT IF EXISTS "UQ_adm_mem_plans_gym_name"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_mem_plans_gym_name_active"
      ON public.admin_membership_plans (library_id, name)
      WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_mem_plans_gym_name_active"`);
  }
}
