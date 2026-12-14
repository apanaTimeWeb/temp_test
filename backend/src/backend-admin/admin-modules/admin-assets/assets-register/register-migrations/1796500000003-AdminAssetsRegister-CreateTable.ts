// RESPONSIBILITY: TENANT_DB migration creating admin_assets with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.admin_assets

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminAssetsRegisterCreateTable1796500000003 implements MigrationInterface {
  name = 'AdminAssetsRegisterCreateTable1796500000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.admin_assets (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        asset_code varchar(40) NOT NULL,
        name varchar(120) NOT NULL,
        category varchar(64) NOT NULL,
        location_within_branch varchar(120) NOT NULL,
        purchase_date date NOT NULL,
        purchase_cost_minor bigint NOT NULL,
        current_book_value_minor bigint NOT NULL,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        vendor_name varchar(120) NOT NULL,
        vendor_contact varchar(64) NULL,
        warranty_expiry_date date NULL,
        amc_status varchar(32) NOT NULL DEFAULT 'NONE',
        amc_vendor_name varchar(120) NULL,
        amc_vendor_contact varchar(64) NULL,
        amc_expiry_date date NULL,
        last_service_date date NULL,
        next_scheduled_service_date date NULL,
        status varchar(32) NOT NULL DEFAULT 'ACTIVE',
        serial_number varchar(120) NULL,
        notes text NULL,
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_adm_assets" PRIMARY KEY (id),
        CONSTRAINT "UQ_adm_assets_gym_code" UNIQUE (library_id, asset_code),
        CONSTRAINT "CHK_adm_assets_cost_nonneg" CHECK (purchase_cost_minor >= 0 AND current_book_value_minor >= 0)
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_adm_assets_gym_branch_status"
      ON public.admin_assets (library_id, branch_id, status)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_adm_assets_gym_branch_status";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.admin_assets;`);
  }
}
