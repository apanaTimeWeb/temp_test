// RESPONSIBILITY: Sync missing RBAC permissions superadmin.security.mfa.view and .update so security-mfa endpoints do not fail closed with 403 for SuperAdmin roles (Rule 0G-B).
// FLOW: migration runner -> SuperadminSecurityMfaSyncPermissions1796600000093 -> public.permissions / permission_role_assignments

import type { MigrationInterface, QueryRunner } from 'typeorm';

const PERMISSIONS = [
  {
    key: 'superadmin.security.mfa.view',
    moduleKey: 'superadmin.security.mfa',
    actionKey: 'view',
    description: 'View MFA policy, recovery codes metadata, and admin MFA enrollments',
  },
  {
    key: 'superadmin.security.mfa.update',
    moduleKey: 'superadmin.security.mfa',
    actionKey: 'update',
    description: 'Update MFA policy, regenerate recovery codes, and dispatch MFA test-auth challenges',
  },
] as const;

export class SuperadminSecurityMfaSyncPermissions1796600000093 implements MigrationInterface {
  name = 'SuperadminSecurityMfaSyncPermissions1796600000093';

  async up(q: QueryRunner): Promise<void> {
    for (const perm of PERMISSIONS) {
      await q.query(
        `INSERT INTO public.permissions (id, permission_key, module_key, action_key, description, created_at, updated_at, deleted_at)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, NULL)
         ON CONFLICT (permission_key) DO UPDATE SET
           module_key = EXCLUDED.module_key,
           action_key = EXCLUDED.action_key,
           description = EXCLUDED.description,
           deleted_at = NULL,
           updated_at = CURRENT_TIMESTAMP`,
        [perm.key, perm.moduleKey, perm.actionKey, perm.description],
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
