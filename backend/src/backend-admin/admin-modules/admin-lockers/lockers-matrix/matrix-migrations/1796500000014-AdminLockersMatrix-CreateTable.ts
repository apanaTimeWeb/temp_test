// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_lockers (Rule 100).
// FLOW: TypeORM migration runner -> up() creates admin_lockers -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminLockersMatrixCreateTable1796500000014 implements MigrationInterface {
  name = 'AdminLockersMatrixCreateTable1796500000014';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_lockers (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        locker_code varchar(32) NOT NULL,
        status varchar(24) NOT NULL DEFAULT 'FREE',
        allotted_by_staff_id uuid,
        allotted_by_manager varchar(120),
        allotted_member_id uuid,
        allotted_date date,
        expiry_date date,
        key_number varchar(32),
        seat_number varchar(32),
        lost_key_reported boolean NOT NULL DEFAULT false,
        lost_key_fine_minor bigint NOT NULL DEFAULT 0,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_lockers PRIMARY KEY (id),
        CONSTRAINT UQ_adm_lockers_gym_branch_code UNIQUE (library_id, branch_id, locker_code),
        CONSTRAINT CHK_adm_lockers_status CHECK (status IN ('FREE', 'OCCUPIED', 'MAINTENANCE', 'EXPIRED', 'UNKNOWN'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_lockers_gym_branch_status
      ON public.admin_lockers (library_id, branch_id, status)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_lockers_gym_branch_status`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_lockers`);
  }
}
