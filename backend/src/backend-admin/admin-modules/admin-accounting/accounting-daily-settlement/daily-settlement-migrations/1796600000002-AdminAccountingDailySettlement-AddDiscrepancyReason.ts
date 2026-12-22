// RESPONSIBILITY: TENANT_DB additive migration adding discrepancy_reason column to admin_daily_settlements (Rule 24).
// FLOW: TypeORM migration runner -> public.admin_daily_settlements

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminAccountingDailySettlementAddDiscrepancyReason1796600000002 implements MigrationInterface {
  name = 'AdminAccountingDailySettlementAddDiscrepancyReason1796600000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_daily_settlements
        ADD COLUMN IF NOT EXISTS discrepancy_reason varchar(120) NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_daily_settlements
        DROP COLUMN IF EXISTS discrepancy_reason;
    `);
  }
}
