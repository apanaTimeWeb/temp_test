// RESPONSIBILITY: TENANT_DB migration creating manager_asset_maintenance_logs with Rule 100 constraints.
// FLOW: TypeORM migration runner -> public.manager_asset_maintenance_logs

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerAssetsMaintenanceCreateTable1796600000001 implements MigrationInterface {
  name = 'ManagerAssetsMaintenanceCreateTable1796600000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS public.manager_asset_maintenance_logs (
        id uuid NOT NULL DEFAULT gen_random_uuid(),
        library_id uuid NOT NULL,
        branch_id uuid NOT NULL,
        asset_id uuid NOT NULL,
        expense_id uuid NULL,
        issue varchar(255) NOT NULL,
        reported_date date NOT NULL,
        scheduled_date date NULL,
        completed_date date NULL,
        vendor_name varchar(160) NULL,
        cost_minor bigint NOT NULL DEFAULT 0,
        currency varchar(3) NOT NULL DEFAULT 'INR',
        status varchar(32) NOT NULL DEFAULT 'PENDING',
        revision integer NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
        deleted_at timestamptz NULL,
        CONSTRAINT "PK_mgr_ast_mnt_logs" PRIMARY KEY (id),
        CONSTRAINT "CHK_mgr_ast_mnt_cost_nn" CHECK (cost_minor >= 0),
        CONSTRAINT "CHK_mgr_ast_mnt_status" CHECK (status IN ('PENDING', 'OPEN', 'IN_PROGRESS', 'COMPLETED'))
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_ast_mnt_gym_br_st"
      ON public.manager_asset_maintenance_logs (library_id, branch_id, status)
      WHERE deleted_at IS NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_mgr_ast_mnt_asset"
      ON public.manager_asset_maintenance_logs (library_id, asset_id)
      WHERE deleted_at IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_ast_mnt_asset";`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_mgr_ast_mnt_gym_br_st";`);
    await queryRunner.query(`DROP TABLE IF EXISTS public.manager_asset_maintenance_logs;`);
  }
}
