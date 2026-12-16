// RESPONSIBILITY: TENANT_DB migration creating manager_member_attendances with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_member_attendances

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerAttendanceDailyCreateTable1796600000020 implements MigrationInterface {
  name = 'ManagerAttendanceDailyCreateTable1796600000020';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_member_attendances (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        member_id uuid NOT NULL,
        shift_id uuid NULL,
        seat_id uuid NULL,
        attendance_date date NOT NULL,
        status varchar(32) NOT NULL DEFAULT 'PRESENT',
        in_time varchar(16) NULL,
        out_time varchar(16) NULL,
        check_in_method varchar(32) NOT NULL DEFAULT 'MANUAL',
        is_overstay boolean NOT NULL DEFAULT false,
        overstay_minutes integer NOT NULL DEFAULT 0,
        parent_notified boolean NOT NULL DEFAULT false,
        excused boolean NOT NULL DEFAULT false,
        leave_reason varchar(255) NULL,
        leave_duration varchar(64) NULL,
        expected_return_date date NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_mem_att" PRIMARY KEY (id),
        CONSTRAINT "UQ_mgr_mem_att_member_date" UNIQUE (library_id, member_id, attendance_date),
        CONSTRAINT "CHK_mgr_mem_att_overstay_nn" CHECK (overstay_minutes >= 0),
        CONSTRAINT "CHK_mgr_mem_att_status" CHECK (status IN ('PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'CHECKED_IN', 'CHECKED_OUT', 'OVERSTAY', 'ON_LEAVE')),
        CONSTRAINT "CHK_mgr_mem_att_method" CHECK (check_in_method IN ('MANUAL', 'QR_SCAN', 'QR_SCANNER', 'BIOMETRIC'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_mem_att_gym_br_date"
      ON public.manager_member_attendances (library_id, branch_id, attendance_date)
      WHERE deleted_at IS NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_mem_att_status"
      ON public.manager_member_attendances (library_id, branch_id, status)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_mem_att_status";`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_mem_att_gym_br_date";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_member_attendances;`);
  }
}
