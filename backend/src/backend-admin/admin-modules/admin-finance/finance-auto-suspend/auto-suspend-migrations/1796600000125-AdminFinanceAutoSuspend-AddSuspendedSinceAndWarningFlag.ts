// RESPONSIBILITY: Forward additive migration adding suspended_since on admin_members and send_whatsapp_warning on admin_auto_suspend_rules.
// FLOW: TypeORM migration runner -> up() adds nullable/defaulted columns -> down() drops columns safely

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminFinanceAutoSuspendAddSuspendedSinceAndWarningFlag1796600000125 implements MigrationInterface {
  name = 'AdminFinanceAutoSuspendAddSuspendedSinceAndWarningFlag1796600000125';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_members
        ADD COLUMN IF NOT EXISTS suspended_since timestamptz
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_auto_suspend_rules
        ADD COLUMN IF NOT EXISTS send_whatsapp_warning boolean NOT NULL DEFAULT false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_auto_suspend_rules
        DROP COLUMN IF EXISTS send_whatsapp_warning
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_members
        DROP COLUMN IF EXISTS suspended_since
    `);
  }
}
