// RESPONSIBILITY: TypeORM migration creating TENANT_DB tables admin_enquiries & admin_enquiry_follow_ups (Rule 100).
// FLOW: TypeORM migration runner -> up() creates tables -> down() drops tables safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersEnquiriesCreateTables1796500000018 implements MigrationInterface {
  name = 'AdminMembersEnquiriesCreateTables1796500000018';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_enquiries (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        name varchar(120) NOT NULL,
        phone varchar(32) NOT NULL,
        preferred_shift varchar(64),
        source varchar(64),
        handled_by varchar(120),
        status varchar(24) NOT NULL DEFAULT 'NEW',
        lost_reason varchar(255),
        notes text,
        enquiry_date date,
        converted_member_id uuid,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_enquiries PRIMARY KEY (id),
        CONSTRAINT CHK_adm_enq_status CHECK (status IN ('NEW', 'FOLLOW_UP', 'VISITED', 'CONVERTED', 'LOST'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_enq_gym_branch_status
      ON public.admin_enquiries (library_id, branch_id, status)
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_enquiry_follow_ups (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        enquiry_id uuid NOT NULL,
        follow_up_date date NOT NULL,
        by_staff_name varchar(120) NOT NULL,
        remark text NOT NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_enq_follow_ups PRIMARY KEY (id),
        CONSTRAINT FK_adm_enq_fu_enquiry_id FOREIGN KEY (enquiry_id) REFERENCES public.admin_enquiries (id) ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_enq_fu_enquiry_id
      ON public.admin_enquiry_follow_ups (enquiry_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_enq_fu_enquiry_id`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_enquiry_follow_ups`);
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_enq_gym_branch_status`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_enquiries`);
  }
}
