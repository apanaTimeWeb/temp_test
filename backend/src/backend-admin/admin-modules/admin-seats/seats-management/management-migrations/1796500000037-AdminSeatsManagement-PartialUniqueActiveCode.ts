// RESPONSIBILITY: Additive TENANT_DB migration replacing global unique seat code constraint with active partial index (Rule 100).
// FLOW: TypeORM migration runner -> up() creates partial unique index -> down() drops index cleanly

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSeatsManagementPartialUniqueActiveCode1796500000037 implements MigrationInterface {
  name = 'AdminSeatsManagementPartialUniqueActiveCode1796500000037';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.admin_seats DROP CONSTRAINT IF EXISTS "UQ_adm_seats_gym_branch_code"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_seats_gym_branch_code_active"
      ON public.admin_seats (library_id, branch_id, seat_code)
      WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_seats_gym_branch_code_active"`);
  }
}
