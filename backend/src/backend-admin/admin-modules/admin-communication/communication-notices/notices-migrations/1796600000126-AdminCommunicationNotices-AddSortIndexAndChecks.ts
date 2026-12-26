// RESPONSIBILITY: Additive forward migration adding list sort index and non-blank CHECK constraints on public.admin_notices (AD-U31-B18).
// FLOW: TypeORM migration runner -> PostgreSQL (TENANT_DB)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationNoticesAddSortIndexAndChecks1796600000126 implements MigrationInterface {
  name = 'AdminCommunicationNoticesAddSortIndexAndChecks1796600000126';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS idx_admin_notices_library_created_sort
        ON public.admin_notices (library_id, created_at DESC, id DESC)
        WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_admin_notices_title_non_blank') THEN
          ALTER TABLE public.admin_notices
            ADD CONSTRAINT chk_admin_notices_title_non_blank CHECK (BTRIM(title) <> '') NOT VALID;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_admin_notices_message_non_blank') THEN
          ALTER TABLE public.admin_notices
            ADD CONSTRAINT chk_admin_notices_message_non_blank CHECK (BTRIM(message) <> '') NOT VALID;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE public.admin_notices DROP CONSTRAINT IF EXISTS chk_admin_notices_message_non_blank`);
    await queryRunner.query(`ALTER TABLE public.admin_notices DROP CONSTRAINT IF EXISTS chk_admin_notices_title_non_blank`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_admin_notices_library_created_sort`);
  }
}
