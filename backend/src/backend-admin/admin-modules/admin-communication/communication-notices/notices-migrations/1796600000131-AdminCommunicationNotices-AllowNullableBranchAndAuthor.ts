// RESPONSIBILITY: Additive forward migration making admin_notices.branch_id nullable for ALL_BRANCHES notices and adding author attribution columns (AD-U31-B03, AD-U31-B15).
// FLOW: TypeORM migration runner -> PostgreSQL (TENANT_DB)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationNoticesAllowNullableBranchAndAuthor1796600000131 implements MigrationInterface {
  name = 'AdminCommunicationNoticesAllowNullableBranchAndAuthor1796600000131';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_notices
        ALTER COLUMN branch_id DROP NOT NULL;
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_notices
        ADD COLUMN IF NOT EXISTS created_by_id uuid NULL,
        ADD COLUMN IF NOT EXISTS updated_by_id uuid NULL,
        ADD COLUMN IF NOT EXISTS created_by_name varchar(120) NULL;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_notices_library_branch_null"
        ON public.admin_notices (library_id, created_at DESC)
        WHERE branch_id IS NULL AND deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_notices_library_branch_null";`);
    await queryRunner.query(`
      DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM public.admin_notices WHERE branch_id IS NULL) THEN
          RAISE EXCEPTION 'Refusing to restore NOT NULL on admin_notices.branch_id while ALL_BRANCHES notices exist';
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_notices
        DROP COLUMN IF EXISTS created_by_name,
        DROP COLUMN IF EXISTS updated_by_id,
        DROP COLUMN IF EXISTS created_by_id;
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_notices
        ALTER COLUMN branch_id SET NOT NULL;
    `);
  }
}
