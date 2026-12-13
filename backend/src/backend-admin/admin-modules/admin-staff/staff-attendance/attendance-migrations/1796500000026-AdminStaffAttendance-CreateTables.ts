import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffAttendanceCreateTables1796500000026 implements MigrationInterface {
  name = 'AdminStaffAttendanceCreateTables1796500000026';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_staff_attendance (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        staff_id uuid NOT NULL,
        attendance_date date NOT NULL,
        shift_name varchar(80) NULL,
        shift_type varchar(32) NULL,
        shift_timing varchar(64) NULL,
        total_hours numeric(5, 2) NOT NULL DEFAULT 0,
        status varchar(16) NOT NULL,
        check_in_at timestamptz NULL,
        check_out_at timestamptz NULL,
        regularization_note varchar(255) NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_adm_stf_att_status" CHECK (status IN ('PRESENT', 'LATE', 'ABSENT', 'ON_LEAVE'))
      )
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_stf_att_staff_dt"
      ON public.admin_staff_attendance (library_id, staff_id, attendance_date)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_stf_att_gym_branch_dt"
      ON public.admin_staff_attendance (library_id, branch_id, attendance_date)
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_staff_leave_requests (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        staff_id uuid NOT NULL,
        from_date date NOT NULL,
        to_date date NOT NULL,
        leave_type varchar(16) NOT NULL DEFAULT 'CASUAL',
        days_count integer NOT NULL DEFAULT 1,
        reason varchar(255) NOT NULL,
        status varchar(16) NOT NULL DEFAULT 'PENDING',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "CHK_adm_stf_lv_type" CHECK (leave_type IN ('CASUAL', 'SICK', 'VACATION', 'EMERGENCY', 'UNPAID')),
        CONSTRAINT "CHK_adm_stf_lv_status" CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_stf_lv_gym_status"
      ON public.admin_staff_leave_requests (library_id, branch_id, status)
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_staff_roster_slots (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        staff_id uuid NOT NULL,
        shift_type varchar(32) NOT NULL,
        timing varchar(64) NOT NULL,
        days_active jsonb NOT NULL DEFAULT '[]'::jsonb,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_stf_ros_gym_branch"
      ON public.admin_staff_roster_slots (library_id, branch_id)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_stf_ros_gym_branch"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_staff_roster_slots`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_stf_lv_gym_status"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_staff_leave_requests`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_stf_att_gym_branch_dt"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_adm_stf_att_staff_dt"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_staff_attendance`);
  }
}
