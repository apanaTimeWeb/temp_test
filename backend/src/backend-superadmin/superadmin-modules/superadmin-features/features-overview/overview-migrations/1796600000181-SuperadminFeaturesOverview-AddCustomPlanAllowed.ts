// RESPONSIBILITY: Forward-only migration adding custom_plan_allowed column to public.superadmin_features_overview_records (Item 2).
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminFeaturesOverviewAddCustomPlanAllowed1796600000181 implements MigrationInterface {
  name = 'SuperadminFeaturesOverviewAddCustomPlanAllowed1796600000181';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_overview_records
        ADD COLUMN IF NOT EXISTS custom_plan_allowed boolean NOT NULL DEFAULT false
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_features_overview_records
         SET custom_plan_allowed = true
       WHERE COALESCE(is_core, false) = true
         AND custom_plan_allowed = false
    `);
  }

  public async down(): Promise<void> {
    // Irreversible forward-only migration (preserve entitlement flags).
  }
}
