// RESPONSIBILITY: Replace unconditional UNIQUE(library_id, staff_id, attendance_date) on admin_staff_attendance with partial unique index matching ON CONFLICT (...) WHERE deleted_at IS NULL (fixes live 42P10 crash).
// FLOW: run-master-migrations -> AdminStaffAttendancePartialUniqueActiveDate1796600000147 -> PostgreSQL (public.admin_staff_attendance)

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffAttendancePartialUniqueActiveDate1796600000147 implements MigrationInterface {
  public readonly name = 'AdminStaffAttendancePartialUniqueActiveDate1796600000147';

  public async up(runner: QueryRunner): Promise<void> {
    await runner.query(`
      DO $mig$
      BEGIN
        IF to_regclass('public.admin_staff_attendance') IS NULL THEN
          RETURN;
        END IF;

        IF EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = to_regclass('public.admin_staff_attendance') AND conname = 'UQ_adm_stf_att_staff_dt') THEN
          ALTER TABLE public.admin_staff_attendance DROP CONSTRAINT "UQ_adm_stf_att_staff_dt";
        END IF;

        DROP INDEX IF EXISTS public."UQ_adm_stf_att_staff_dt";

        CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_stf_att_staff_dt_active"
          ON public.admin_staff_attendance (library_id, staff_id, attendance_date)
          WHERE deleted_at IS NULL;
      END $mig$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    await runner.query(`DROP INDEX IF EXISTS public."UQ_adm_stf_att_staff_dt_active";`);
  }
}
