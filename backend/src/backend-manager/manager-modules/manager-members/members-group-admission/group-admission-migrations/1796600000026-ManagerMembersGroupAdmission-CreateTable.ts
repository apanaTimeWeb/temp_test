// RESPONSIBILITY: TENANT_DB migration creating manager_admission_groups with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_admission_groups

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerMembersGroupAdmissionCreateTable1796600000026 implements MigrationInterface {
  name = 'ManagerMembersGroupAdmissionCreateTable1796600000026';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_admission_groups (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        group_name varchar(160) NOT NULL,
        organization_name varchar(160) NULL,
        coordinator_name varchar(120) NOT NULL,
        coordinator_phone varchar(32) NOT NULL,
        plan_id uuid NULL,
        member_count integer NOT NULL DEFAULT 1,
        discount_minor bigint NOT NULL DEFAULT 0,
        total_fee_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        status varchar(32) NOT NULL DEFAULT 'COMPLETED',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_grp_adm" PRIMARY KEY (id),
        CONSTRAINT "CHK_mgr_grp_adm_cnt_pos" CHECK (member_count >= 1),
        CONSTRAINT "CHK_mgr_grp_adm_fee_nonneg" CHECK (total_fee_minor >= 0 AND discount_minor >= 0),
        CONSTRAINT "CHK_mgr_grp_adm_status" CHECK (status IN ('PENDING', 'COMPLETED', 'CANCELLED'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_grp_adm_gym_br_st"
      ON public.manager_admission_groups (library_id, branch_id, status)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_grp_adm_gym_br_st";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_admission_groups;`);
  }
}
