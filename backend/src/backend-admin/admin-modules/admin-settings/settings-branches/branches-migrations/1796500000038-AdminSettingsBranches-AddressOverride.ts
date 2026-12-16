// RESPONSIBILITY: Additive TENANT_DB migration adding address_override column to admin_branch_settings (Rule 100).
// FLOW: TypeORM migration runner -> up() adds address_override -> down() drops column cleanly

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSettingsBranchesAddressOverride1796500000038 implements MigrationInterface {
  name = 'AdminSettingsBranchesAddressOverride1796500000038';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_branch_settings
      ADD COLUMN IF NOT EXISTS address_override text NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_branch_settings
      DROP COLUMN IF EXISTS address_override
    `);
  }
}
