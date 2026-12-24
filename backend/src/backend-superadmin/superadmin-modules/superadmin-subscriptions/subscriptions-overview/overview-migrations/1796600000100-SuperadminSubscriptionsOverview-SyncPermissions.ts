// RESPONSIBILITY: Sync all 7 RBAC permissions for superadmin.subscriptions.overview.* (view, detail, create, update, action, history, whatsapp_dispatch) so endpoints do not fail closed with 403 for SuperAdmin roles (Rule 0G-B).
// FLOW: migration runner -> SuperadminSubscriptionsOverviewSyncPermissions1796600000100 -> public.permissions / permission_role_assignments

import type { MigrationInterface, QueryRunner } from 'typeorm';

const PERMISSIONS = [
  { key: 'superadmin.subscriptions.overview.view', actionKey: 'view', description: 'List SaaS subscriptions and KPI summary' },
  { key: 'superadmin.subscriptions.overview.detail', actionKey: 'detail', description: 'View SaaS subscription details' },
  { key: 'superadmin.subscriptions.overview.create', actionKey: 'create', description: 'Create new SaaS subscriptions' },
  { key: 'superadmin.subscriptions.overview.update', actionKey: 'update', description: 'Update SaaS subscription configuration' },
  { key: 'superadmin.subscriptions.overview.action', actionKey: 'action', description: 'Apply lifecycle actions to SaaS subscriptions' },
  { key: 'superadmin.subscriptions.overview.history', actionKey: 'history', description: 'View SaaS subscription lifecycle history' },
  { key: 'superadmin.subscriptions.overview.whatsapp_dispatch', actionKey: 'whatsapp_dispatch', description: 'Record bulk WhatsApp dispatch metadata batches' },
] as const;

export class SuperadminSubscriptionsOverviewSyncPermissions1796600000100
  implements MigrationInterface
{
  name = 'SuperadminSubscriptionsOverviewSyncPermissions1796600000100';

  async up(q: QueryRunner): Promise<void> {
    for (const perm of PERMISSIONS) {
      await q.query(
        `INSERT INTO public.permissions (id, permission_key, module_key, action_key, description, created_at, updated_at, deleted_at)
         VALUES (gen_random_uuid(), $1, 'superadmin.subscriptions.overview', $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
         ON CONFLICT (permission_key) DO UPDATE SET
           module_key = EXCLUDED.module_key,
           action_key = EXCLUDED.action_key,
           description = EXCLUDED.description,
           deleted_at = NULL,
           updated_at = CURRENT_TIMESTAMP`,
        [perm.key, perm.actionKey, perm.description],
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
        [perm.key],
      );
    }
  }

  async down(q: QueryRunner): Promise<void> {
    for (const perm of PERMISSIONS) {
      if (perm.actionKey === 'whatsapp_dispatch') continue;
      await q.query(
        `UPDATE public.permission_role_assignments pa
         SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         FROM public.permissions p
         WHERE pa.permission_id = p.id AND p.permission_key = $1`,
        [perm.key],
      );
      await q.query(
        `UPDATE public.permissions
         SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE permission_key = $1`,
        [perm.key],
      );
    }
  }
}
