// RESPONSIBILITY: Forward-only master migration adding nullable tenant scope and masked email columns to user_login_attempts (AD-U05-B04).
// FLOW: master-runtime-migrations.registry.ts -> CoreIdentityAddLoginAttemptTenantColumns1796600000108 -> public.user_login_attempts

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreIdentityAddLoginAttemptTenantColumns1796600000108 implements MigrationInterface {
  name = 'CoreIdentityAddLoginAttemptTenantColumns1796600000108';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE public.user_login_attempts
         ADD COLUMN IF NOT EXISTS library_id uuid NULL,
         ADD COLUMN IF NOT EXISTS attempted_email_masked text NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_user_login_attempts_library_id"
         ON public.user_login_attempts (library_id)
         WHERE library_id IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_user_login_attempts_library_id"`);
    await queryRunner.query(
      `ALTER TABLE public.user_login_attempts
         DROP COLUMN IF EXISTS attempted_email_masked,
         DROP COLUMN IF EXISTS library_id`,
    );
  }
}
