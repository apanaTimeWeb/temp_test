import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSettingsBranchesCreateTable1796500000021 implements MigrationInterface {
  name = 'AdminSettingsBranchesCreateTable1796500000021';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_branch_settings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        manager_name varchar(120) NULL,
        timing_label varchar(120) NULL,
        total_capacity integer NOT NULL DEFAULT 0,
        total_floors integer NOT NULL DEFAULT 1,
        establishment_date varchar(32) NULL,
        library_type varchar(32) NOT NULL DEFAULT 'Private',
        support_phone varchar(32) NULL,
        support_email varchar(254) NULL,
        wifi_ssid varchar(120) NULL,
        wifi_password varchar(120) NULL,
        wifi_security varchar(32) NOT NULL DEFAULT 'WPA',
        wifi_frequency varchar(80) NULL,
        wifi_instructions text NULL,
        status varchar(16) NOT NULL DEFAULT 'ACTIVE',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "UQ_adm_br_set_gym_branch" UNIQUE (library_id, branch_id),
        CONSTRAINT "CHK_adm_br_set_cap" CHECK (total_capacity >= 0),
        CONSTRAINT "CHK_adm_br_set_status" CHECK (status IN ('ACTIVE', 'INACTIVE'))
      )
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_br_set_gym_status"
      ON public.admin_branch_settings (library_id, status)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_br_set_gym_status"`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_branch_settings`);
  }
}
