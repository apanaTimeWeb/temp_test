// RESPONSIBILITY: Forward-only migration adding nullable plan targeting array (applicable_plan_ids) to public.superadmin_saas_promotions.
// FLOW: migration runner -> SuperadminPlansPromotionsAddPlanTargeting1796600000073 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminPlansPromotionsAddPlanTargeting1796600000073 implements MigrationInterface {
  name = 'SuperadminPlansPromotionsAddPlanTargeting1796600000073';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'ALTER TABLE public.superadmin_saas_promotions ADD COLUMN IF NOT EXISTS applicable_plan_ids uuid[] NULL',
    );
    await q.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'CHK_sa_promotions_applicable_plan_ids'
            AND conrelid = 'public.superadmin_saas_promotions'::regclass
        ) THEN
          ALTER TABLE public.superadmin_saas_promotions
            ADD CONSTRAINT "CHK_sa_promotions_applicable_plan_ids"
            CHECK (applicable_plan_ids IS NULL OR array_position(applicable_plan_ids, NULL) IS NULL);
        END IF;
      END $$;
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(
      'ALTER TABLE public.superadmin_saas_promotions DROP CONSTRAINT IF EXISTS "CHK_sa_promotions_applicable_plan_ids"',
    );
    await q.query(
      'ALTER TABLE public.superadmin_saas_promotions DROP COLUMN IF EXISTS applicable_plan_ids',
    );
  }
}
