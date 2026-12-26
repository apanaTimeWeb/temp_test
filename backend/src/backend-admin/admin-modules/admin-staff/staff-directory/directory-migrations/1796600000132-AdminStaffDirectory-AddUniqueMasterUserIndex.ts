// RESPONSIBILITY: Additive forward migration adding tenant-scoped partial unique index on admin_staff (library_id, master_user_id) to prevent duplicate session/history joins per library (AD-U28-B14).
// FLOW: TypeORM migration runner -> PostgreSQL (TENANT_DB)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffDirectoryAddUniqueMasterUserIndex1796600000132 implements MigrationInterface {
  name = 'AdminStaffDirectoryAddUniqueMasterUserIndex1796600000132';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_staff_master_user"
        ON public.admin_staff (library_id, master_user_id)
        WHERE master_user_id IS NOT NULL AND deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_staff_master_user";`);
  }
}
