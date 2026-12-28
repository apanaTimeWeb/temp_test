// RESPONSIBILITY: Forward additive migration adding optional joining_date and exit_date columns to public.admin_staff for payroll proration (FIN-08).
// FLOW: TypeORM migration runner -> up() adds nullable joining_date & exit_date date columns

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffDirectoryAddJoinExitDates1796600000177 implements MigrationInterface {
  name = 'AdminStaffDirectoryAddJoinExitDates1796600000177';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_staff
        ADD COLUMN IF NOT EXISTS joining_date date NULL,
        ADD COLUMN IF NOT EXISTS exit_date date NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_staff
        DROP COLUMN IF EXISTS exit_date,
        DROP COLUMN IF EXISTS joining_date
    `);
  }
}
