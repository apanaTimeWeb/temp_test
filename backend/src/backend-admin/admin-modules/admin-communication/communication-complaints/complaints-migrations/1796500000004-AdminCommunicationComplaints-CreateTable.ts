// RESPONSIBILITY: TENANT_DB migration creating admin_complaints with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.admin_complaints

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminCommunicationComplaintsCreateTable1796500000004 implements MigrationInterface {
  name = 'AdminCommunicationComplaintsCreateTable1796500000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_complaints (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NULL,
        anonymous boolean NOT NULL DEFAULT false,
        subject varchar(160) NOT NULL,
        description text NOT NULL,
        status varchar(32) NOT NULL DEFAULT 'OPEN',
        priority varchar(32) NOT NULL DEFAULT 'MEDIUM',
        category varchar(64) NULL,
        is_escalated_to_hq boolean NOT NULL DEFAULT false,
        seat_number varchar(40) NULL,
        student_phone varchar(32) NULL,
        resolved_by varchar(120) NULL,
        resolved_date date NULL,
        resolved_note text NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_adm_complaints" PRIMARY KEY (id)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_comp_gym_status"
      ON public.admin_complaints (library_id, branch_id, status)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_comp_gym_status";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_complaints;`);
  }
}
