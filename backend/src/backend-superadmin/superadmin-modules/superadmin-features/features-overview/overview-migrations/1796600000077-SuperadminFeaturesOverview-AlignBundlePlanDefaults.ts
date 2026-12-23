// RESPONSIBILITY: Align persisted BOTH bundle rows with canonical min_plan_tier defaults and mark mod_dashboard as is_core=true (eliminates fake KILLSWITCH:OFF & all-true plan flags).
// FLOW: TypeORM migration runner -> SuperadminFeaturesOverviewAlignBundlePlanDefaults1796600000077 -> MASTER_DB

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminFeaturesOverviewAlignBundlePlanDefaults1796600000077
  implements MigrationInterface
{
  name = 'SuperadminFeaturesOverviewAlignBundlePlanDefaults1796600000077';

  async up(q: QueryRunner): Promise<void> {
    await q.query(`
      UPDATE public.superadmin_features_overview_records
      SET is_core = true,
          platform_default = true,
          starter_plan_allowed = true,
          professional_plan_allowed = true,
          enterprise_plan_allowed = true,
          updated_at = CURRENT_TIMESTAMP
      WHERE module_id = 'mod_dashboard' AND deleted_at IS NULL
    `);

    await q.query(`
      UPDATE public.superadmin_features_overview_records
      SET min_plan_tier = 'Professional',
          updated_at = CURRENT_TIMESTAMP
      WHERE module_id = 'mod_lockers'
        AND deleted_at IS NULL
        AND min_plan_tier <> 'Professional'
    `);

    await q.query(`
      UPDATE public.superadmin_features_overview_records
      SET starter_plan_allowed = false,
          updated_at = CURRENT_TIMESTAMP
      WHERE module_id IN ('mod_lockers', 'mod_accounts', 'mod_staff', 'mod_analytics', 'mod_whatsapp')
        AND deleted_at IS NULL
        AND starter_plan_allowed = true
        AND professional_plan_allowed = true
        AND enterprise_plan_allowed = true
    `);

    await q.query(`
      UPDATE public.superadmin_features_overview_records
      SET min_plan_tier = 'Enterprise',
          starter_plan_allowed = false,
          professional_plan_allowed = false,
          enterprise_plan_allowed = true,
          updated_at = CURRENT_TIMESTAMP
      WHERE module_id = 'mod_api_access'
        AND deleted_at IS NULL
        AND starter_plan_allowed = true
        AND professional_plan_allowed = true
        AND enterprise_plan_allowed = true
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
      UPDATE public.superadmin_features_overview_records
      SET is_core = false,
          updated_at = CURRENT_TIMESTAMP
      WHERE module_id = 'mod_dashboard' AND deleted_at IS NULL
    `);
  }
}
