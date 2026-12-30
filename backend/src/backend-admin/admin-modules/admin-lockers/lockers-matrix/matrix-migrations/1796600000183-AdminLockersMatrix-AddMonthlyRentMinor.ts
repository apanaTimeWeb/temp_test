// RESPONSIBILITY: Forward-only migration adding nullable per-locker monthly_rent_minor BIGINT column to public.admin_lockers (Item 25).
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AdminLockersMatrixAddMonthlyRentMinor1796600000183 implements MigrationInterface {
  name = 'AdminLockersMatrixAddMonthlyRentMinor1796600000183';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_lockers
        ADD COLUMN IF NOT EXISTS monthly_rent_minor bigint NULL
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'CHK_adm_lockers_monthly_rent_nonneg'
             AND conrelid = 'public.admin_lockers'::regclass
        ) THEN
          ALTER TABLE public.admin_lockers
            ADD CONSTRAINT "CHK_adm_lockers_monthly_rent_nonneg"
            CHECK (monthly_rent_minor IS NULL OR monthly_rent_minor >= 0);
        END IF;
      END $$;
    `);
  }

  public async down(): Promise<void> {
    // Irreversible forward-only migration (preserve per-locker pricing data).
  }
}
