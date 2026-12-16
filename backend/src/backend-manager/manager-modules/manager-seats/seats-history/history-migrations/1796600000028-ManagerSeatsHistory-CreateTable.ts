// RESPONSIBILITY: TENANT_DB migration creating manager_seat_allocation_history with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_seat_allocation_history

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerSeatsHistoryCreateTable1796600000028 implements MigrationInterface {
  name = 'ManagerSeatsHistoryCreateTable1796600000028';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_seat_allocation_history (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        seat_id uuid NOT NULL,
        member_id uuid NOT NULL,
        shift_id uuid NULL,
        locker_id uuid NULL,
        custom_slots varchar(80) NULL,
        occupied_from date NOT NULL,
        occupied_till date NULL,
        duration_days integer NOT NULL DEFAULT 0,
        reason varchar(120) NOT NULL DEFAULT 'Admission',
        status varchar(32) NOT NULL DEFAULT 'ACTIVE',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_seat_hist" PRIMARY KEY (id),
        CONSTRAINT "CHK_mgr_seat_hist_dur_nonneg" CHECK (duration_days >= 0),
        CONSTRAINT "CHK_mgr_seat_hist_status" CHECK (status IN ('ACTIVE', 'COMPLETED', 'RELEASED'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_seat_hist_gym_br_seat"
      ON public.manager_seat_allocation_history (library_id, branch_id, seat_id)
      WHERE deleted_at IS NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_seat_hist_member"
      ON public.manager_seat_allocation_history (library_id, member_id)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_seat_hist_member";`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_seat_hist_gym_br_seat";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_seat_allocation_history;`);
  }
}
