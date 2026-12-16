// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_locker_policies (Rule 100, Rule 109).
// FLOW: TypeORM migration runner -> up() creates admin_locker_policies -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminLockersMatrixCreatePolicyTable1796500000032 implements MigrationInterface {
  name = 'AdminLockersMatrixCreatePolicyTable1796500000032';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_locker_policies (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid,
        monthly_rent_minor bigint NOT NULL DEFAULT 20000,
        security_deposit_minor bigint NOT NULL DEFAULT 50000,
        lost_key_fee_minor bigint NOT NULL DEFAULT 15000,
        late_fee_per_day_minor bigint NOT NULL DEFAULT 2000,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_locker_policies PRIMARY KEY (id),
        CONSTRAINT CHK_adm_locker_policies_nonneg CHECK (
          monthly_rent_minor >= 0 AND security_deposit_minor >= 0 AND lost_key_fee_minor >= 0 AND late_fee_per_day_minor >= 0
        )
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS UQ_adm_locker_policies_lib_default
      ON public.admin_locker_policies (library_id)
      WHERE branch_id IS NULL AND deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS UQ_adm_locker_policies_lib_branch
      ON public.admin_locker_policies (library_id, branch_id)
      WHERE branch_id IS NOT NULL AND deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.UQ_adm_locker_policies_lib_branch`);
    await queryRunner.query(`DROP INDEX IF EXISTS public.UQ_adm_locker_policies_lib_default`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_locker_policies`);
  }
}
