import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminShiftsManagementCreateTable1796500000025 implements MigrationInterface {
  name = 'AdminShiftsManagementCreateTable1796500000025';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_shifts (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        name varchar(80) NOT NULL,
        start_time varchar(16) NOT NULL,
        end_time varchar(16) NOT NULL,
        capacity integer NOT NULL DEFAULT 0,
        monthly_price_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        active boolean NOT NULL DEFAULT true,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_adm_shifts_cap_nonneg" CHECK (capacity >= 0),
        CONSTRAINT "CHK_adm_shifts_price_nonneg" CHECK (monthly_price_minor >= 0)
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_shifts_gym_branch_name"
      ON public.admin_shifts (library_id, branch_id, name)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_shifts_gym_branch_active"
      ON public.admin_shifts (library_id, branch_id, active)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_shifts_gym_branch_active"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_shifts_gym_branch_name"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_shifts`);
  }
}
