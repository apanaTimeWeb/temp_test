// RESPONSIBILITY: Forward migration adding missing revision column to public.manager_asset_maintenance_logs (BUG-0066).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> ManagerAssetsMaintenanceAddRevisionColumn1796600000179 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerAssetsMaintenanceAddRevisionColumn1796600000179 implements MigrationInterface {
  name = 'ManagerAssetsMaintenanceAddRevisionColumn1796600000179';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = 'manager_asset_maintenance_logs'
        ) THEN
          ALTER TABLE public.manager_asset_maintenance_logs
            ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_asset_maintenance_logs
        DROP COLUMN IF EXISTS revision;
    `);
  }
}
