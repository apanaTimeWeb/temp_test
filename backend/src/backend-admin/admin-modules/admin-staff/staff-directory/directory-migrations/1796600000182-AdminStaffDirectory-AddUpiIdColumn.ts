// RESPONSIBILITY: Forward-only migration adding nullable upi_id column to public.admin_staff (Item 8c).
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminStaffDirectoryAddUpiIdColumn1796600000182 implements MigrationInterface {
  name = 'AdminStaffDirectoryAddUpiIdColumn1796600000182';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_staff
        ADD COLUMN IF NOT EXISTS upi_id varchar(100) NULL
    `);
  }

  public async down(): Promise<void> {
    // Irreversible forward-only migration (preserve staff payout data).
  }
}
