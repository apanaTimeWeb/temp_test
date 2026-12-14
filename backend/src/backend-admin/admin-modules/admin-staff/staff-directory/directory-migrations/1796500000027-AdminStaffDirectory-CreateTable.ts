import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffDirectoryCreateTable1796500000027 implements MigrationInterface {
  name = 'AdminStaffDirectoryCreateTable1796500000027';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_staff (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        master_user_id uuid NULL,
        branch_manager_assignment_id uuid NULL,
        staff_code varchar(32) NULL,
        name varchar(120) NOT NULL,
        username varchar(60) NOT NULL,
        email varchar(254) NOT NULL,
        phone varchar(32) NOT NULL,
        role_label varchar(40) NOT NULL DEFAULT 'Manager',
        status varchar(16) NOT NULL DEFAULT 'ACTIVE',
        base_salary_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        last_active_at timestamptz NULL,
        bank_details jsonb NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_adm_staff_status" CHECK (status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED')),
        CONSTRAINT "CHK_adm_staff_salary_nonneg" CHECK (base_salary_minor >= 0)
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_staff_gym_username"
      ON public.admin_staff (library_id, username)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_staff_gym_email"
      ON public.admin_staff (library_id, email)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_staff_gym_branch_status"
      ON public.admin_staff (library_id, branch_id, status)
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_staff_master_user"
      ON public.admin_staff (master_user_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_staff_master_user"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_staff_gym_branch_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_staff_gym_email"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_staff_gym_username"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_staff`);
  }
}
