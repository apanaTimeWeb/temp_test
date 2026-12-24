// RESPONSIBILITY: Idempotent MASTER_DB migration adding target_roles/source_notice_id for role-scoped notices and bell alerts, backfilling active IN_APP notices, and safely dropping empty unused legacy notice tables.
// FLOW: MASTER_RUNTIME_MIGRATIONS -> SuperadminCommunicationNoticesSyncRolesPriorityAndDropUnused1796600000080 -> PostgreSQL

import type { MigrationInterface, QueryRunner } from 'typeorm';

export class SuperadminCommunicationNoticesSyncRolesPriorityAndDropUnused1796600000080
  implements MigrationInterface
{
  public readonly name = 'SuperadminCommunicationNoticesSyncRolesPriorityAndDropUnused1796600000080';

  public async up(runner: QueryRunner): Promise<void> {
    if (!runner.isTransactionActive) {
      throw new Error('MASTER migration requires transaction');
    }

    await runner.query(`
      DO $comm_sync$
      DECLARE
        v_aud_count bigint := 0;
        v_old_count bigint := 0;
      BEGIN
        IF to_regclass('public.admin_notices') IS NOT NULL THEN
          ALTER TABLE public.admin_notices
            ADD COLUMN IF NOT EXISTS target_roles jsonb NOT NULL DEFAULT '["ADMIN","MANAGER"]'::jsonb;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint c
            JOIN pg_class r ON r.oid = c.conrelid
            JOIN pg_namespace n ON n.oid = r.relnamespace
            WHERE n.nspname = 'public' AND r.relname = 'admin_notices'
              AND c.conname = 'CHK_admin_notices_target_roles_array'
          ) THEN
            ALTER TABLE public.admin_notices
              ADD CONSTRAINT "CHK_admin_notices_target_roles_array"
              CHECK (jsonb_typeof(target_roles) = 'array');
          END IF;
        END IF;

        IF to_regclass('public.admin_notifications') IS NOT NULL THEN
          ALTER TABLE public.admin_notifications
            ADD COLUMN IF NOT EXISTS source_notice_id uuid NULL,
            ADD COLUMN IF NOT EXISTS target_roles jsonb NOT NULL DEFAULT '["ADMIN","MANAGER"]'::jsonb;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint c
            JOIN pg_class r ON r.oid = c.conrelid
            JOIN pg_namespace n ON n.oid = r.relnamespace
            WHERE n.nspname = 'public' AND r.relname = 'admin_notifications'
              AND c.conname = 'CHK_admin_notifications_target_roles_array'
          ) THEN
            ALTER TABLE public.admin_notifications
              ADD CONSTRAINT "CHK_admin_notifications_target_roles_array"
              CHECK (jsonb_typeof(target_roles) = 'array');
          END IF;
          CREATE UNIQUE INDEX IF NOT EXISTS "UQ_admin_notifications_source_notice_branch"
            ON public.admin_notifications (source_notice_id, library_id, branch_id)
            WHERE source_notice_id IS NOT NULL AND deleted_at IS NULL;
        END IF;

        IF to_regclass('public.superadmin_communication_notices_records') IS NOT NULL
           AND to_regclass('public.branches') IS NOT NULL
           AND to_regclass('public.libraries') IS NOT NULL THEN
          IF to_regclass('public.admin_notices') IS NOT NULL THEN
            INSERT INTO public.admin_notices (
              id, library_id, branch_id, superadmin_notice_id,
              title, message, valid_till, priority, channels, target_roles, revision
            )
            SELECT
              gen_random_uuid(),
              b.library_id,
              b.id,
              n.id::uuid,
              LEFT(BTRIM(n.title), 160),
              BTRIM(n.message),
              n.valid_till::date,
              (CASE UPPER(COALESCE(n.priority, 'STANDARD'))
                WHEN 'EMERGENCY' THEN 'EMERGENCY'
                WHEN 'URGENT' THEN 'URGENT'
                ELSE 'STANDARD'
              END)::text::public.admin_notices_priority_enum,
              COALESCE(n.delivery_channels, '["IN_APP"]'::jsonb),
              CASE
                WHEN jsonb_typeof(n.target_roles) = 'array' AND jsonb_array_length(n.target_roles) > 0
                  THEN n.target_roles
                ELSE '["ADMIN","MANAGER"]'::jsonb
              END,
              0
            FROM public.superadmin_communication_notices_records n
            JOIN public.branches b ON b.deleted_at IS NULL
            JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
            WHERE n.deleted_at IS NULL
              AND n.id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              AND UPPER(COALESCE(n.status, 'ACTIVE')) NOT IN ('DRAFT', 'ARCHIVED', 'DELETED', 'EXPIRED')
              AND COALESCE(n.delivery_channels, '["IN_APP"]'::jsonb) @> '["IN_APP"]'::jsonb
              AND n.valid_till ~ '^\\d{4}-\\d{2}-\\d{2}$'
              AND n.valid_till::date >= (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'))::date
              AND (
                COALESCE(n.audience_scope, 'ALL_LIBRARIES') <> 'SPECIFIC_LIBRARIES'
                OR COALESCE(n.target_library_ids, '[]'::jsonb) @> jsonb_build_array(b.library_id::text)
              )
              AND NOT EXISTS (
                SELECT 1
                FROM public.admin_notices existing
                WHERE existing.superadmin_notice_id = n.id::uuid
                  AND existing.library_id = b.library_id
                  AND existing.branch_id = b.id
                  AND existing.deleted_at IS NULL
              );
          END IF;

          IF to_regclass('public.admin_notifications') IS NOT NULL THEN
            INSERT INTO public.admin_notifications (
              id, library_id, branch_id, source_notice_id,
              title, message, category, priority, icon, action_link, target_roles, is_read, revision
            )
            SELECT
              gen_random_uuid(),
              b.library_id,
              b.id,
              n.id::uuid,
              LEFT(BTRIM(n.title), 160),
              BTRIM(n.message),
              LEFT(COALESCE(NULLIF(BTRIM(n.category), ''), 'Platform Notice'), 64),
              (CASE UPPER(COALESCE(n.priority, 'STANDARD'))
                WHEN 'EMERGENCY' THEN 'URGENT'
                WHEN 'URGENT' THEN 'HIGH'
                ELSE 'MEDIUM'
              END)::text::public.admin_notifications_priority_enum,
              CASE UPPER(COALESCE(n.priority, 'STANDARD'))
                WHEN 'EMERGENCY' THEN '🚨'
                WHEN 'URGENT' THEN '⚠️'
                ELSE '📢'
              END,
              CASE
                WHEN (CASE WHEN jsonb_typeof(n.target_roles) = 'array' AND jsonb_array_length(n.target_roles) > 0 THEN n.target_roles ELSE '["ADMIN","MANAGER"]'::jsonb END) @> '["ADMIN"]'::jsonb
                 AND NOT ((CASE WHEN jsonb_typeof(n.target_roles) = 'array' AND jsonb_array_length(n.target_roles) > 0 THEN n.target_roles ELSE '["ADMIN","MANAGER"]'::jsonb END) @> '["MANAGER"]'::jsonb)
                  THEN '/admin/admin_communication/communication_notices'
                WHEN (CASE WHEN jsonb_typeof(n.target_roles) = 'array' AND jsonb_array_length(n.target_roles) > 0 THEN n.target_roles ELSE '["ADMIN","MANAGER"]'::jsonb END) @> '["MANAGER"]'::jsonb
                 AND NOT ((CASE WHEN jsonb_typeof(n.target_roles) = 'array' AND jsonb_array_length(n.target_roles) > 0 THEN n.target_roles ELSE '["ADMIN","MANAGER"]'::jsonb END) @> '["ADMIN"]'::jsonb)
                  THEN '/manager/manager_settings/settings_help_support'
                ELSE NULL
              END,
              CASE
                WHEN jsonb_typeof(n.target_roles) = 'array' AND jsonb_array_length(n.target_roles) > 0
                  THEN n.target_roles
                ELSE '["ADMIN","MANAGER"]'::jsonb
              END,
              false,
              0
            FROM public.superadmin_communication_notices_records n
            JOIN public.branches b ON b.deleted_at IS NULL
            JOIN public.libraries l ON l.id = b.library_id AND l.deleted_at IS NULL
            WHERE n.deleted_at IS NULL
              AND n.id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              AND UPPER(COALESCE(n.status, 'ACTIVE')) NOT IN ('DRAFT', 'ARCHIVED', 'DELETED', 'EXPIRED')
              AND COALESCE(n.delivery_channels, '["IN_APP"]'::jsonb) @> '["IN_APP"]'::jsonb
              AND n.valid_till ~ '^\\d{4}-\\d{2}-\\d{2}$'
              AND n.valid_till::date >= (NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'))::date
              AND (
                COALESCE(n.audience_scope, 'ALL_LIBRARIES') <> 'SPECIFIC_LIBRARIES'
                OR COALESCE(n.target_library_ids, '[]'::jsonb) @> jsonb_build_array(b.library_id::text)
              )
              AND NOT EXISTS (
                SELECT 1
                FROM public.admin_notifications existing
                WHERE existing.source_notice_id = n.id::uuid
                  AND existing.library_id = b.library_id
                  AND existing.branch_id = b.id
                  AND existing.deleted_at IS NULL
              );
          END IF;
        END IF;

        -- Drop unused legacy notice tables ONLY when completely empty (zero data loss on VPS).
        IF to_regclass('public.superadmin_communication_notice_audiences') IS NOT NULL THEN
          SELECT COUNT(*) INTO v_aud_count FROM public.superadmin_communication_notice_audiences;
          IF v_aud_count = 0 THEN
            DROP TABLE public.superadmin_communication_notice_audiences;
          ELSE
            RAISE NOTICE 'Skipped dropping superadmin_communication_notice_audiences (% rows present)', v_aud_count;
          END IF;
        END IF;

        IF to_regclass('public.superadmin_communication_notices') IS NOT NULL THEN
          SELECT COUNT(*) INTO v_old_count FROM public.superadmin_communication_notices;
          IF v_old_count = 0 THEN
            DROP TABLE public.superadmin_communication_notices;
          ELSE
            RAISE NOTICE 'Skipped dropping superadmin_communication_notices (% rows present)', v_old_count;
          END IF;
        END IF;
      END $comm_sync$;
    `);
  }

  public async down(runner: QueryRunner): Promise<void> {
    if (!runner.isTransactionActive) {
      throw new Error('MASTER rollback requires transaction');
    }
    await runner.query(`DROP INDEX IF EXISTS public."UQ_admin_notifications_source_notice_branch"`);
    await runner.query(`
      ALTER TABLE public.admin_notifications
        DROP CONSTRAINT IF EXISTS "CHK_admin_notifications_target_roles_array",
        DROP COLUMN IF EXISTS target_roles,
        DROP COLUMN IF EXISTS source_notice_id
    `);
    await runner.query(`
      ALTER TABLE public.admin_notices
        DROP CONSTRAINT IF EXISTS "CHK_admin_notices_target_roles_array",
        DROP COLUMN IF EXISTS target_roles
    `);
    // Empty deprecated legacy tables are not recreated automatically on rollback.
  }
}
