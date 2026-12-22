// RESPONSIBILITY: Forward-only migration adding portal_scope, parent_module_id, and is_core columns to public.superadmin_features_overview_records.
// FLOW: TypeORM migration runner -> SuperadminFeaturesOverviewAddPortalScopeColumns1796600000066 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminFeaturesOverviewAddPortalScopeColumns1796600000066
  implements MigrationInterface
{
  name = 'SuperadminFeaturesOverviewAddPortalScopeColumns1796600000066';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_overview_records
        ADD COLUMN IF NOT EXISTS portal_scope text NOT NULL DEFAULT 'BOTH',
        ADD COLUMN IF NOT EXISTS parent_module_id text NULL,
        ADD COLUMN IF NOT EXISTS is_core boolean NOT NULL DEFAULT false
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'CHK_sa_feat_ov_portal_scope'
            AND conrelid = 'public.superadmin_features_overview_records'::regclass
        ) THEN
          ALTER TABLE public.superadmin_features_overview_records
            ADD CONSTRAINT "CHK_sa_feat_ov_portal_scope"
            CHECK (portal_scope IN ('ADMIN', 'MANAGER', 'BOTH'));
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_feat_ov_portal_parent"
      ON public.superadmin_features_overview_records (portal_scope, parent_module_id)
      WHERE deleted_at IS NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_sa_feat_ov_portal_parent"`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_overview_records
        DROP CONSTRAINT IF EXISTS "CHK_sa_feat_ov_portal_scope"
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_overview_records
        DROP COLUMN IF EXISTS is_core,
        DROP COLUMN IF EXISTS parent_module_id,
        DROP COLUMN IF EXISTS portal_scope
    `);
  }
}
