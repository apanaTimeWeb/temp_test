// RESPONSIBILITY: Forward-only migration adding nullable valid_from date column and date-range CHECK to public.admin_coupons (Gap #7).
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminMembersCouponsAddValidFromColumn1796600000186 implements MigrationInterface {
  name = 'AdminMembersCouponsAddValidFromColumn1796600000186';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_coupons
        ADD COLUMN IF NOT EXISTS valid_from date
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
            FROM pg_constraint
           WHERE conname = 'CHK_adm_coupons_valid_range'
             AND conrelid = 'public.admin_coupons'::regclass
        ) THEN
          ALTER TABLE public.admin_coupons
            ADD CONSTRAINT CHK_adm_coupons_valid_range
            CHECK (valid_from IS NULL OR valid_from <= valid_until);
        END IF;
      END $$
    `);
  }

  public async down(): Promise<void> {
    // Irreversible forward-only migration (preserve coupon validity history).
  }
}
