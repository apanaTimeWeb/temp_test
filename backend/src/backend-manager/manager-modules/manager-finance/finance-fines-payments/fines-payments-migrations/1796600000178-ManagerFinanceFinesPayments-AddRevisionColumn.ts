// RESPONSIBILITY: Forward migration adding optimistic-locking revision column to public.manager_fines (BUG-0057).
// FLOW: TypeORM migration runner -> public.manager_fines

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerFinanceFinesPaymentsAddRevisionColumn1796600000178 implements MigrationInterface {
  name = 'ManagerFinanceFinesPaymentsAddRevisionColumn1796600000178';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_fines
        ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 0;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.manager_fines
        DROP COLUMN IF EXISTS revision;
    `);
  }
}
