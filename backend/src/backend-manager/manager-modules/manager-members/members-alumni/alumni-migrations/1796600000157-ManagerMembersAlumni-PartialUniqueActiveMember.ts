// RESPONSIBILITY: Forward TENANT_DB migration replacing non-partial alumni unique constraint with partial active index.
// FLOW: TypeORM migration runner -> public.manager_alumni_records (allows re-archiving after soft delete)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerMembersAlumniPartialUniqueActiveMember1796600000157 implements MigrationInterface {
  name = 'ManagerMembersAlumniPartialUniqueActiveMember1796600000157';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_alumni_records
      DROP CONSTRAINT IF EXISTS "UQ_mgr_alumni_gym_member";
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS public."UQ_mgr_alumni_gym_member";
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_mgr_alumni_gym_member_active"
      ON public.manager_alumni_records (library_id, member_id)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_mgr_alumni_gym_member_active";`);
  }
}
