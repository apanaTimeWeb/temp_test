// RESPONSIBILITY: Additive migration adding nullable creator attribution columns to public.admin_support_tickets (S31 #2a).
// FLOW: MASTER_RUNTIME_MIGRATIONS -> public.admin_support_tickets

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminSettingsSupportAddCreatedByColumns1796600000153 implements MigrationInterface {
  name = 'AdminSettingsSupportAddCreatedByColumns1796600000153';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_support_tickets
        ADD COLUMN IF NOT EXISTS created_by_user_id uuid NULL,
        ADD COLUMN IF NOT EXISTS created_by_name varchar(120) NULL,
        ADD COLUMN IF NOT EXISTS created_by_role varchar(64) NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_support_tickets
        DROP COLUMN IF EXISTS created_by_role,
        DROP COLUMN IF EXISTS created_by_name,
        DROP COLUMN IF EXISTS created_by_user_id;
    `);
  }
}
