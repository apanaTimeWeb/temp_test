// RESPONSIBILITY: TENANT_DB migration creating manager_alumni_records with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_alumni_records

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerMembersAlumniCreateTable1796600000025 implements MigrationInterface {
  name = 'ManagerMembersAlumniCreateTable1796600000025';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_alumni_records (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        left_date date NOT NULL,
        duration_label varchar(64) NULL,
        exam_name varchar(120) NULL,
        designation varchar(160) NULL,
        testimonial text NULL,
        current_status varchar(32) NOT NULL DEFAULT 'OTHER',
        deposit_settlement_status varchar(32) NOT NULL DEFAULT 'NONE',
        deposit_amount_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_alumni" PRIMARY KEY (id),
        CONSTRAINT "UQ_mgr_alumni_gym_member" UNIQUE (library_id, member_id),
        CONSTRAINT "CHK_mgr_alumni_dep_nonneg" CHECK (deposit_amount_minor >= 0),
        CONSTRAINT "CHK_mgr_alumni_status" CHECK (current_status IN ('CLEARED_EXAM', 'EMPLOYED', 'HIGHER_STUDIES', 'OTHER')),
        CONSTRAINT "CHK_mgr_alumni_dep_st" CHECK (deposit_settlement_status IN ('HELD', 'SETTLED', 'REFUNDED', 'NONE'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_alumni_gym_br_status"
      ON public.manager_alumni_records (library_id, branch_id, current_status)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_alumni_gym_br_status";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_alumni_records;`);
  }
}
