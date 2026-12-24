// RESPONSIBILITY: Sync RBAC permission superadmin.subscriptions.overview.whatsapp_dispatch and retire obsolete active_subscribers permissions after submodule merge.
// FLOW: migration runner -> SuperadminSubscriptionsOverviewSyncWhatsappDispatchPermission1796600000075 -> public.permissions / permission_role_assignments

import type { MigrationInterface, QueryRunner } from 'typeorm';

const NEW_PERMISSION_KEY = 'superadmin.subscriptions.overview.whatsapp_dispatch';
const NEW_MODULE_KEY = 'superadmin.subscriptions.overview';
const NEW_ACTION_KEY = 'whatsapp_dispatch';
const RETIRED_PERMISSION_KEYS = [
  'superadmin.subscriptions.active_subscribers.view',
  'superadmin.subscriptions.active_subscribers.whatsapp_dispatch',
];

export class SuperadminSubscriptionsOverviewSyncWhatsappDispatchPermission1796600000075
  implements MigrationInterface
{
  name = 'SuperadminSubscriptionsOverviewSyncWhatsappDispatchPermission1796600000075';

  async up(q: QueryRunner): Promise<void> {
    await q.query(
      `INSERT INTO public.permissions (id, permission_key, module_key, action_key, description, created_at, updated_at, deleted_at)
       VALUES (gen_random_uuid(), $1, $2, $3, 'Record bulk WhatsApp metadata dispatch batches from subscriptions overview', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
       ON CONFLICT (permission_key) DO UPDATE SET
         module_key = EXCLUDED.module_key,
         action_key = EXCLUDED.action_key,
         description = EXCLUDED.description,
         deleted_at = NULL,
         updated_at = CURRENT_TIMESTAMP`,
      [NEW_PERMISSION_KEY, NEW_MODULE_KEY, NEW_ACTION_KEY],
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
      [NEW_PERMISSION_KEY],
    );

    await q.query(
      `UPDATE public.permission_role_assignments pa
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       FROM public.permissions p
       WHERE pa.permission_id = p.id
         AND pa.deleted_at IS NULL
         AND p.permission_key = ANY($1::text[])`,
      [RETIRED_PERMISSION_KEYS],
    );

    await q.query(
      `UPDATE public.permissions
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE deleted_at IS NULL AND permission_key = ANY($1::text[])`,
      [RETIRED_PERMISSION_KEYS],
    );
  }

  async down(q: QueryRunner): Promise<void> {
    await q.query(
      `UPDATE public.permissions
       SET deleted_at = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE permission_key = ANY($1::text[])`,
      [RETIRED_PERMISSION_KEYS],
    );
    await q.query(
      `UPDATE public.permission_role_assignments pa
       SET deleted_at = NULL, updated_at = CURRENT_TIMESTAMP
       FROM public.permissions p
       WHERE pa.permission_id = p.id AND p.permission_key = ANY($1::text[])`,
      [RETIRED_PERMISSION_KEYS],
    );
    await q.query(
      `UPDATE public.permission_role_assignments pa
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       FROM public.permissions p
       WHERE pa.permission_id = p.id AND p.permission_key = $1`,
      [NEW_PERMISSION_KEY],
    );
    await q.query(
      `UPDATE public.permissions
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE permission_key = $1`,
      [NEW_PERMISSION_KEY],
    );
  }
}
