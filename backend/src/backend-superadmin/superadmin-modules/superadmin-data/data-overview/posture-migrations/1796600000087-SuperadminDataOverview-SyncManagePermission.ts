// RESPONSIBILITY: Sync missing RBAC permission superadmin.data_resilience.manage so quick-backup, restore-drill, and download endpoints do not fail closed with 403 for SuperAdmin roles (Rule 0G-B).
// FLOW: migration runner -> SuperadminDataOverviewSyncManagePermission1796600000087 -> public.permissions / permission_role_assignments

import type { MigrationInterface, QueryRunner } from 'typeorm';

const PERMISSION_KEY = 'superadmin.data_resilience.manage';
const MODULE_KEY = 'superadmin.data_resilience';
const ACTION_KEY = 'manage';

export class SuperadminDataOverviewSyncManagePermission1796600000087
  implements MigrationInterface
{
  name = 'SuperadminDataOverviewSyncManagePermission1796600000087';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `INSERT INTO public.permissions (id, permission_key, module_key, action_key, description, created_at, updated_at, deleted_at)
       VALUES (gen_random_uuid(), $1, $2, $3, 'Run local pg_dump quick backups, integrity drills, and download backup archives', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
       ON CONFLICT (permission_key) DO UPDATE SET
         module_key = EXCLUDED.module_key,
         action_key = EXCLUDED.action_key,
         description = EXCLUDED.description,
         deleted_at = NULL,
         updated_at = CURRENT_TIMESTAMP`,
      [PERMISSION_KEY, MODULE_KEY, ACTION_KEY],
    );

    await q.query(
      `INSERT INTO public.permission_role_assignments (id, role_id, permission_id, created_at, updated_at, deleted_at)
       SELECT gen_random_uuid(), r.id, p.id, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL
       FROM public.roles r
       CROSS JOIN public.permissions p
       WHERE r.deleted_at IS NULL
         AND lower(r.name) IN ('superadmin', 'platform_admin', 'platform_superadmin')
         AND p.permission_key = $1
         AND p.deleted_at IS NULL
       ON CONFLICT (role_id, permission_id) DO UPDATE SET
         deleted_at = NULL,
         updated_at = CURRENT_TIMESTAMP`,
      [PERMISSION_KEY],
    );
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(
      `UPDATE public.permission_role_assignments pa
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       FROM public.permissions p
       WHERE pa.permission_id = p.id AND p.permission_key = $1`,
      [PERMISSION_KEY],
    );
    await q.query(
      `UPDATE public.permissions
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE permission_key = $1`,
      [PERMISSION_KEY],
    );
  }
}
