// RESPONSIBILITY: Sync missing RBAC permissions superadmin.import.commit and superadmin.import.rollback so commit/rollback endpoints do not fail closed with 403 for SuperAdmin roles (Rule 0G-B).
// FLOW: migration runner -> SuperadminImportMigrationSyncCommitRollbackPermissions1796600000086 -> public.permissions / permission_role_assignments

import type { MigrationInterface, QueryRunner } from 'typeorm';

const PERMS = [
  { key: 'superadmin.import.commit', action: 'commit', description: 'Commit validated superadmin data import batches into Reading Room tables' },
  { key: 'superadmin.import.rollback', action: 'rollback', description: 'Roll back committed superadmin data import batches using row snapshots' },
] as const;

export class SuperadminImportMigrationSyncCommitRollbackPermissions1796600000086
  implements MigrationInterface
{
  name = 'SuperadminImportMigrationSyncCommitRollbackPermissions1796600000086';

  async up(q: QueryRunner): Promise<void> {
    for (const perm of PERMS) {
      await q.query(
        `INSERT INTO public.permissions (id, permission_key, module_key, action_key, description, created_at, updated_at, deleted_at)
         VALUES (gen_random_uuid(), $1, 'superadmin.import', $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
         ON CONFLICT (permission_key) DO UPDATE SET
           module_key = EXCLUDED.module_key,
           action_key = EXCLUDED.action_key,
           description = EXCLUDED.description,
           deleted_at = NULL,
           updated_at = CURRENT_TIMESTAMP`,
        [perm.key, perm.action, perm.description],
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
    const keys = PERMS.map((p) => p.key);
    await q.query(
      `UPDATE public.permission_role_assignments pa
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       FROM public.permissions p
       WHERE pa.permission_id = p.id AND p.permission_key = ANY($1::text[])`,
      [keys],
    );
    await q.query(
      `UPDATE public.permissions
       SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       WHERE permission_key = ANY($1::text[])`,
      [keys],
    );
  }
}
