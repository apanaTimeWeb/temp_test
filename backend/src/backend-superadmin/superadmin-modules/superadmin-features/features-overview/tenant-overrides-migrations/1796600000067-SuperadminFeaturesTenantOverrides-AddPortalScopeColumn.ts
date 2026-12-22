// RESPONSIBILITY: Forward-only migration adding portal_scope column and index to public.superadmin_features_tenant_overrides_records.
// FLOW: TypeORM migration runner -> SuperadminFeaturesTenantOverridesAddPortalScopeColumn1796600000067 -> PostgreSQL schema

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminFeaturesTenantOverridesAddPortalScopeColumn1796600000067
  implements MigrationInterface
{
  name = 'SuperadminFeaturesTenantOverridesAddPortalScopeColumn1796600000067';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_tenant_overrides_records
        ADD COLUMN IF NOT EXISTS portal_scope text NOT NULL DEFAULT 'BOTH'
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'CHK_sa_feat_ovr_portal_scope'
            AND conrelid = 'public.superadmin_features_tenant_overrides_records'::regclass
        ) THEN
          ALTER TABLE public.superadmin_features_tenant_overrides_records
            ADD CONSTRAINT "CHK_sa_feat_ovr_portal_scope"
            CHECK (portal_scope IN ('ADMIN', 'MANAGER', 'BOTH'));
        END IF;
      END $$;
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_feat_ovr_tenant_portal_mod"
      ON public.superadmin_features_tenant_overrides_records (tenant_id, portal_scope, module_id)
      WHERE deleted_at IS NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_sa_feat_ovr_tenant_portal_mod"`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_tenant_overrides_records
        DROP CONSTRAINT IF EXISTS "CHK_sa_feat_ovr_portal_scope"
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_features_tenant_overrides_records
        DROP COLUMN IF EXISTS portal_scope
    `);
  }
}
