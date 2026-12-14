// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_membership_plans (Rule 100, Rule 109).
// FLOW: TypeORM migration runner -> up() creates admin_membership_plans -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersPlansCreateTable1796500000019 implements MigrationInterface {
  name = 'AdminMembersPlansCreateTable1796500000019';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_membership_plans (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        name varchar(120) NOT NULL,
        price_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        duration_label varchar(40) NOT NULL,
        duration_days integer NOT NULL,
        features jsonb NOT NULL DEFAULT '[]'::jsonb,
        shift_rates_minor jsonb,
        multi_shift_discount varchar(32),
        branch_applicability varchar(120),
        status varchar(16) NOT NULL DEFAULT 'ACTIVE',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_mem_plans PRIMARY KEY (id),
        CONSTRAINT UQ_adm_mem_plans_gym_name UNIQUE (library_id, name),
        CONSTRAINT CHK_adm_mem_plans_price_nonneg CHECK (price_minor >= 0),
        CONSTRAINT CHK_adm_mem_plans_days_pos CHECK (duration_days > 0),
        CONSTRAINT CHK_adm_mem_plans_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_mem_plans_gym_status
      ON public.admin_membership_plans (library_id, status)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_mem_plans_gym_status`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_membership_plans`);
  }
}
