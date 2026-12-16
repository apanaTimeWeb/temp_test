// RESPONSIBILITY: TypeORM migration converting Users Directory, Roles Permissions, and Security Account Lock/Elevation tables from payload jsonb to typed relational columns.
// FLOW: MASTER_RUNTIME_MIGRATIONS -> up() adds typed columns, backfills payload, indexes, drops payload -> down() restores payload cleanly

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminUsersAndSecurityAccountsConvertToRelational1796600000010 implements MigrationInterface {
  public readonly name = 'SuperadminUsersAndSecurityAccountsConvertToRelational1796600000010';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. public.superadmin_users_directory_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_users_directory_records
        ADD COLUMN IF NOT EXISTS display_name TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS phone TEXT NULL,
        ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'Admin',
        ADD COLUMN IF NOT EXISTS library_id UUID NULL,
        ADD COLUMN IF NOT EXISTS branch TEXT NOT NULL DEFAULT 'Platform',
        ADD COLUMN IF NOT EXISTS two_factor BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'Active',
        ADD COLUMN IF NOT EXISTS is_temporary_password BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ NULL
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = 'superadmin_users_directory_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_users_directory_records
             SET display_name = COALESCE(NULLIF(payload->>'name', ''), display_name, username),
                 phone = COALESCE(NULLIF(payload->>'phone', ''), phone),
                 role = COALESCE(NULLIF(payload->>'role', ''), role),
                 library_id = CASE
                   WHEN COALESCE(payload->>'libraryId', '') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                     THEN (payload->>'libraryId')::uuid
                   ELSE library_id
                 END,
                 branch = COALESCE(NULLIF(payload->>'branch', ''), branch),
                 two_factor = COALESCE((payload->>'twoFactor')::boolean, two_factor, false),
                 status = COALESCE(NULLIF(payload->>'status', ''), status),
                 is_temporary_password = COALESCE((payload->>'isTemporaryPassword')::boolean, is_temporary_password, false),
                 last_login_at = CASE
                   WHEN COALESCE(payload->>'lastLoginAt', '') <> '' THEN (payload->>'lastLoginAt')::timestamptz
                   ELSE last_login_at
                 END
           WHERE payload IS NOT NULL;
        END IF;
      END $$
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_users_dir_status_role"
      ON public.superadmin_users_directory_records (status, role)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_users_dir_library"
      ON public.superadmin_users_directory_records (library_id)
      WHERE deleted_at IS NULL AND library_id IS NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_users_directory_records
      DROP COLUMN IF EXISTS payload
    `);

    // 2. public.superadmin_users_roles_records
    await queryRunner.query(`
      ALTER TABLE public.superadmin_users_roles_records
        ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS role_category TEXT NOT NULL DEFAULT 'custom_staff',
        ADD COLUMN IF NOT EXISTS scope TEXT NOT NULL DEFAULT 'single_branch',
        ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS user_count INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS is_system_role BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS temporary_expiry_allowed BOOLEAN NOT NULL DEFAULT true,
        ADD COLUMN IF NOT EXISTS permissions JSONB NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = 'superadmin_users_roles_records' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_users_roles_records
             SET name = COALESCE(NULLIF(payload->>'name', ''), NULLIF(name, ''), role_key),
                 role_category = COALESCE(NULLIF(payload->>'roleCategory', ''), role_category),
                 scope = COALESCE(NULLIF(payload->>'scope', ''), scope),
                 description = COALESCE(payload->>'description', description),
                 user_count = COALESCE((payload->>'userCount')::integer, user_count, 0),
                 is_system_role = COALESCE((payload->>'isSystemRole')::boolean, is_system_role, false),
                 temporary_expiry_allowed = COALESCE((payload->>'temporaryExpiryAllowed')::boolean, temporary_expiry_allowed, true),
                 permissions = CASE
                   WHEN jsonb_typeof(payload->'permissions') = 'object' THEN payload->'permissions'
                   ELSE permissions
                 END
           WHERE payload IS NOT NULL;
        END IF;
      END $$
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_sa_users_roles_cat_sys"
      ON public.superadmin_users_roles_records (role_category, is_system_role)
      WHERE deleted_at IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_users_roles_records
      DROP COLUMN IF EXISTS payload
    `);

    // 3. public.superadmin_security_account_locks
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_account_locks
        ADD COLUMN IF NOT EXISTS locked BOOLEAN NOT NULL DEFAULT false,
        ADD COLUMN IF NOT EXISTS reason TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS locked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = 'superadmin_security_account_locks' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_security_account_locks
             SET locked = COALESCE((payload->>'locked')::boolean, locked, false),
                 reason = COALESCE(payload->>'reason', reason),
                 locked_at = CASE
                   WHEN COALESCE(payload->>'lockedAt', '') <> '' THEN (payload->>'lockedAt')::timestamptz
                   ELSE locked_at
                 END
           WHERE payload IS NOT NULL;
        END IF;
      END $$
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_account_locks
      DROP COLUMN IF EXISTS payload
    `);

    // 4. public.superadmin_security_account_elevations
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_account_elevations
        ADD COLUMN IF NOT EXISTS elevated_role TEXT NOT NULL DEFAULT 'Staff',
        ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        ADD COLUMN IF NOT EXISTS justification TEXT NOT NULL DEFAULT ''
    `);
    await queryRunner.query(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
           WHERE table_schema = 'public' AND table_name = 'superadmin_security_account_elevations' AND column_name = 'payload'
        ) THEN
          UPDATE public.superadmin_security_account_elevations
             SET elevated_role = COALESCE(NULLIF(payload->>'elevatedRole', ''), elevated_role),
                 expires_at = CASE
                   WHEN COALESCE(payload->>'expiresAt', '') <> '' THEN (payload->>'expiresAt')::timestamptz
                   ELSE expires_at
                 END,
                 justification = COALESCE(payload->>'justification', justification)
           WHERE payload IS NOT NULL;
        END IF;
      END $$
    `);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_account_elevations
      DROP COLUMN IF EXISTS payload
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_account_elevations
        ADD COLUMN IF NOT EXISTS payload JSONB NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_security_account_elevations
         SET payload = jsonb_build_object(
           'userId', user_id,
           'elevatedRole', elevated_role,
           'expiresAt', expires_at,
           'justification', justification
         )
    `);

    await queryRunner.query(`
      ALTER TABLE public.superadmin_security_account_locks
        ADD COLUMN IF NOT EXISTS payload JSONB NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_security_account_locks
         SET payload = jsonb_build_object(
           'userId', user_id,
           'locked', locked,
           'reason', reason,
           'lockedAt', locked_at
         )
    `);

    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_sa_users_roles_cat_sys"`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_users_roles_records
        ADD COLUMN IF NOT EXISTS payload JSONB NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_users_roles_records
         SET payload = jsonb_build_object(
           'roleKey', role_key,
           'name', name,
           'roleCategory', role_category,
           'scope', scope,
           'description', description,
           'userCount', user_count,
           'isSystemRole', is_system_role,
           'temporaryExpiryAllowed', temporary_expiry_allowed,
           'permissions', permissions,
           'updatedAt', updated_at
         )
    `);

    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_sa_users_dir_library"`);
    await queryRunner.query(`DROP INDEX IF EXISTS public."IDX_sa_users_dir_status_role"`);
    await queryRunner.query(`
      ALTER TABLE public.superadmin_users_directory_records
        ADD COLUMN IF NOT EXISTS payload JSONB NOT NULL DEFAULT '{}'::jsonb
    `);
    await queryRunner.query(`
      UPDATE public.superadmin_users_directory_records
         SET payload = jsonb_build_object(
           'id', id,
           'name', display_name,
           'username', username,
           'email', email,
           'phone', phone,
           'role', role,
           'libraryId', library_id::text,
           'branch', branch,
           'twoFactor', two_factor,
           'status', status,
           'isTemporaryPassword', is_temporary_password,
           'lastLoginAt', last_login_at,
           'updatedAt', updated_at
         )
    `);
  }
}
