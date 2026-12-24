// RESPONSIBILITY: Sync all 5 RBAC permissions for superadmin.users.directory.* (view, detail, create, update, whatsapp_dispatch) so endpoints do not fail closed with 403 for SuperAdmin roles (Rule 0G-B).
// FLOW: migration runner -> SuperadminUsersDirectorySyncPermissions1796600000104 -> public.permissions / permission_role_assignments

import type { MigrationInterface, QueryRunner } from 'typeorm';

const PERMISSIONS = [
  { key: 'superadmin.users.directory.view', actionKey: 'view', description: 'List directory users and libraries' },
  { key: 'superadmin.users.directory.detail', actionKey: 'detail', description: 'View directory user detail and security state' },
  { key: 'superadmin.users.directory.create', actionKey: 'create', description: 'Create new directory users' },
  { key: 'superadmin.users.directory.update', actionKey: 'update', description: 'Update, lock, delete, or reset directory users and sessions' },
  { key: 'superadmin.users.directory.whatsapp_dispatch', actionKey: 'whatsapp_dispatch', description: 'Record bulk WhatsApp dispatch batches for directory users' },
] as const;

export class SuperadminUsersDirectorySyncPermissions1796600000104
  implements MigrationInterface
{
  name = 'SuperadminUsersDirectorySyncPermissions1796600000104';

  async up(q: QueryRunner): Promise<void> {
    for (const perm of PERMISSIONS) {
      await q.query(
        `INSERT INTO public.permissions (id, permission_key, module_key, action_key, description, created_at, updated_at, deleted_at)
         VALUES (gen_random_uuid(), $1, 'superadmin.users.directory', $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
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
