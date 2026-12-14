// RESPONSIBILITY: TypeORM migration creating TENANT_DB table admin_seats (Rule 100).
// FLOW: TypeORM migration runner -> up() creates admin_seats -> down() drops table safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSeatsManagementCreateTable1796500000020 implements MigrationInterface {
  name = 'AdminSeatsManagementCreateTable1796500000020';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_seats (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        seat_code varchar(32) NOT NULL,
        zone_label varchar(64),
        shift_id uuid,
        status varchar(24) NOT NULL DEFAULT 'FREE',
        maintenance_note varchar(255),
        last_maintenance_date date,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now(),
        deleted_at timestamptz,
        CONSTRAINT PK_adm_seats PRIMARY KEY (id),
        CONSTRAINT UQ_adm_seats_gym_branch_code UNIQUE (library_id, branch_id, seat_code),
        CONSTRAINT CHK_adm_seats_status CHECK (status IN ('FREE', 'OCCUPIED', 'EXPIRING', 'MAINTENANCE', 'BROKEN'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS IDX_adm_seats_gym_branch_status
      ON public.admin_seats (library_id, branch_id, status)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public.IDX_adm_seats_gym_branch_status`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_seats`);
  }
}
