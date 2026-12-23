// RESPONSIBILITY: Safely and idempotently drop unused legacy admin_panel_enabled and manager_modules columns from public.libraries (real module governance lives in superadmin_features_*).
// FLOW: TypeORM migration runner -> CoreTenantRegistryDropLegacyLibraryModuleFlags1796600000078 -> MASTER_DB

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class CoreTenantRegistryDropLegacyLibraryModuleFlags1796600000078
  implements MigrationInterface
{
  name = 'CoreTenantRegistryDropLegacyLibraryModuleFlags1796600000078';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      'ALTER TABLE public.libraries DROP CONSTRAINT IF EXISTS "CHK_libraries_manager_modules"',
    );
    await q.query(`
      ALTER TABLE public.libraries
        DROP COLUMN IF EXISTS manager_modules,
        DROP COLUMN IF EXISTS admin_panel_enabled
    `);
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(`
      ALTER TABLE public.libraries
        ADD COLUMN IF NOT EXISTS admin_panel_enabled boolean NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS manager_modules jsonb
    `);
    await q.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1
          FROM pg_constraint
          WHERE conname = 'CHK_libraries_manager_modules'
            AND conrelid = 'public.libraries'::regclass
        ) THEN
          ALTER TABLE public.libraries
            ADD CONSTRAINT "CHK_libraries_manager_modules"
            CHECK (manager_modules IS NULL OR jsonb_typeof(manager_modules) = 'object');
        END IF;
      END $$;
    `);
  }
}
