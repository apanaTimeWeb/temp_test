// RESPONSIBILITY: Forward TENANT_DB migration converting UQ_adm_settle_gym_br_dt_sh to partial unique index (WHERE deleted_at IS NULL) and adding retained_float_minor, card_collected_minor, bank_collected_minor (U30-B02, U30-B04, U30-B05).
// FLOW: TypeORM migration runner -> public.admin_daily_settlements

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ManagerAccountingDailySettlementPartialUniqueAndColumns1796600000163
  implements MigrationInterface
{
  name = 'ManagerAccountingDailySettlementPartialUniqueAndColumns1796600000163';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_daily_settlements
        DROP CONSTRAINT IF EXISTS "UQ_adm_settle_gym_br_dt_sh";
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "UQ_adm_settle_gym_br_dt_sh_active"
        ON public.admin_daily_settlements (library_id, branch_id, settlement_date, shift_name)
        WHERE deleted_at IS NULL;
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_daily_settlements
        ADD COLUMN IF NOT EXISTS retained_float_minor bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS card_collected_minor bigint NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS bank_collected_minor bigint NOT NULL DEFAULT 0;
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'CHK_adm_settle_ext_nonneg'
        ) THEN
          ALTER TABLE public.admin_daily_settlements
            ADD CONSTRAINT "CHK_adm_settle_ext_nonneg"
            CHECK (retained_float_minor >= 0 AND card_collected_minor >= 0 AND bank_collected_minor >= 0);
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.admin_daily_settlements
        DROP CONSTRAINT IF EXISTS "CHK_adm_settle_ext_nonneg";
    `);
    await queryRunner.query(`
      ALTER TABLE public.admin_daily_settlements
        DROP COLUMN IF EXISTS retained_float_minor,
        DROP COLUMN IF EXISTS card_collected_minor,
        DROP COLUMN IF EXISTS bank_collected_minor;
    `);
    await queryRunner.query(`
      DROP INDEX IF EXISTS public."UQ_adm_settle_gym_br_dt_sh_active";
    `);
    await queryRunner.query(`
      DO $$ BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint WHERE conname = 'UQ_adm_settle_gym_br_dt_sh'
        ) THEN
          ALTER TABLE public.admin_daily_settlements
            ADD CONSTRAINT "UQ_adm_settle_gym_br_dt_sh"
            UNIQUE (library_id, branch_id, settlement_date, shift_name);
        END IF;
      END $$;
    `);
  }
}
