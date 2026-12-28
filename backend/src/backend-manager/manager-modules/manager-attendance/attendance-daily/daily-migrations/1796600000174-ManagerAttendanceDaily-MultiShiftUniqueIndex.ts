// RESPONSIBILITY: Forward additive migration allowing same-day multi-shift member check-ins by scoping active attendance uniqueness to shift_id (OPS-05).
// FLOW: TypeORM migration runner -> up() replaces UQ_mgr_mem_att_member_date_active with shift-scoped partial unique index

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerAttendanceDailyMultiShiftUniqueIndex1796600000174 implements MigrationInterface {
  name = 'ManagerAttendanceDailyMultiShiftUniqueIndex1796600000174';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_mgr_mem_att_member_date_active"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_mgr_mem_att_member_date_shift_active"
        ON public.manager_member_attendances (
          library_id,
          member_id,
          attendance_date,
          COALESCE(shift_id, '00000000-0000-0000-0000-000000000000'::uuid)
        )
        WHERE deleted_at IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."UQ_mgr_mem_att_member_date_shift_active"`);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_mgr_mem_att_member_date_active"
        ON public.manager_member_attendances (library_id, member_id, attendance_date)
        WHERE deleted_at IS NULL
    `);
  }
}
