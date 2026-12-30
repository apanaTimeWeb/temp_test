// RESPONSIBILITY: Parameterized read-only SQL repository for manager navigation notifications and active header profile (Rules 0G, 7, 29, 39A).
// FLOW: ManagerNavigationShellService -> ManagerNavigationShellReadRepository -> PostgreSQL (admin_notifications, admin_notification_reads, branches, libraries, users, role_user_assignments)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import {
  MANAGER_NAVIGATION_ACTIVE_USER_STATUS,
  MANAGER_NAVIGATION_NOTIFICATION_LIMIT,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-constants/manager-navigation-shell.constants.js';
import { ManagerNavigationShellDatabaseUnavailableException } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-exceptions/manager-navigation-shell.exceptions.js';
import {
  mapNotificationRowToDomain,
  mapProfileRowToDomain,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-mappers/manager-navigation-shell.mapper.js';

import type { DataSource } from 'typeorm';
import type {
  ManagerNavigationNotificationDomainModel,
  ManagerNavigationNotificationSqlRow,
  ManagerNavigationProfileDomainModel,
  ManagerNavigationProfileSqlRow,
} from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-domain/manager-navigation-shell.domain.js';

/** [Scope: BRANCH_SCOPED / MASTER_GLOBAL read] Executes tenant- and actor-scoped navigation read queries. */
@Injectable()
export class ManagerNavigationShellReadRepository {
  constructor(
    @Optional()
    @InjectDataSource()
    private readonly dataSource?: DataSource,
  ) {}

  private assertDb(): DataSource {
    if (!this.dataSource || !this.dataSource.isInitialized) {
      throw new ManagerNavigationShellDatabaseUnavailableException();
    }
    return this.dataSource;
  }

  /**
   * Lists up to 20 non-deleted, non-dismissed notifications targeted to `MANAGER` inside verified library/branch scope.
   * @param libraryId - Verified tenant library UUID from JWT.
   * @param branchId - Verified branch UUID (or null for all branches).
   * @param actorId - Verified actor user UUID for per-user read/dismiss state.
   * @returns Normalized notification domain models ordered newest-first.
   */
  async findNotifications(
    libraryId: string,
    branchId: string | null,
    actorId: string,
  ): Promise<ManagerNavigationNotificationDomainModel[]> {
    const ds = this.assertDb();
    const rows = (await ds.query(
      `SELECT id, title, message, category, priority, is_read, created_at, branch_name
         FROM (
           SELECT n.id::text AS id, n.title, n.message, n.category, n.priority::text AS priority,
                  COALESCE(nr.is_read, false) AS is_read, n.created_at,
                  COALESCE(b.name, 'All Branches') AS branch_name
             FROM public.admin_notifications n
             LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid
             LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
            WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid OR n.branch_id IS NULL)
              AND nr.dismissed_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
              AND n.deleted_at IS NULL
           UNION ALL
           SELECT an.id::text AS id, an.title, an.message, 'Platform Notice'::text AS category, an.priority::text AS priority,
                  (anr.id IS NOT NULL) AS is_read, an.created_at,
                  COALESCE(b.name, 'All Branches') AS branch_name
             FROM public.admin_notices an
             LEFT JOIN public.admin_notice_reads anr ON anr.notice_id = an.id AND anr.library_id = an.library_id AND anr.user_id = $3::uuid
             LEFT JOIN public.branches b ON b.id = an.branch_id AND b.library_id = an.library_id AND b.deleted_at IS NULL
            WHERE an.library_id = $1::uuid AND ($2::uuid IS NULL OR an.branch_id = $2::uuid OR an.branch_id IS NULL)
              AND an.deleted_at IS NULL
              AND UPPER(COALESCE(an.status, 'PUBLISHED')) = 'PUBLISHED'
              AND (an.publish_at IS NULL OR an.publish_at <= NOW())
              AND COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
              AND (an.valid_till IS NULL OR an.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
         ) combined
        ORDER BY created_at DESC, id DESC LIMIT $4`,
      [libraryId, branchId, actorId, MANAGER_NAVIGATION_NOTIFICATION_LIMIT],
    )) as ManagerNavigationNotificationSqlRow[];

    return rows.map(mapNotificationRowToDomain);
  }

  /**
   * Counts all unread non-dismissed notifications and active published notices targeted to `MANAGER` with no LIMIT cap (INF-11).
   */
  async countUnreadNotifications(
    libraryId: string,
    branchId: string | null,
    actorId: string,
  ): Promise<number> {
    const ds = this.assertDb();
    const rows = (await ds.query(
      `SELECT (
         (SELECT COUNT(*)::int
            FROM public.admin_notifications n
            LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid
           WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid OR n.branch_id IS NULL)
             AND nr.dismissed_at IS NULL AND COALESCE(nr.is_read, false) = false
             AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
             AND n.deleted_at IS NULL)
         +
         (SELECT COUNT(*)::int
            FROM public.admin_notices an
            LEFT JOIN public.admin_notice_reads anr ON anr.notice_id = an.id AND anr.library_id = an.library_id AND anr.user_id = $3::uuid
           WHERE an.library_id = $1::uuid AND ($2::uuid IS NULL OR an.branch_id = $2::uuid OR an.branch_id IS NULL)
             AND an.deleted_at IS NULL
             AND UPPER(COALESCE(an.status, 'PUBLISHED')) = 'PUBLISHED'
             AND (an.publish_at IS NULL OR an.publish_at <= NOW())
             AND COALESCE(an.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
             AND (an.valid_till IS NULL OR an.valid_till >= (NOW() AT TIME ZONE COALESCE((SELECT NULLIF(BTRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1), 'Asia/Kolkata'))::date)
             AND anr.id IS NULL)
       )::int AS total`,
      [libraryId, branchId, actorId],
    )) as Array<{ total?: number | string }>;
    return Number(rows[0]?.total ?? 0);
  }

  /**
   * Fetches the authenticated manager's header profile enforcing active user status and branch-pinned assignment scope.
   * @param libraryId - Verified tenant library UUID from JWT.
   * @param actorId - Verified actor user UUID from JWT.
   * @param branchId - Verified branch UUID (or null for library-wide managers).
   * @returns Profile domain model or null when user is missing, inactive, or outside library/branch assignment scope.
   */
  async findHeaderProfile(
    libraryId: string,
    actorId: string,
    branchId: string | null,
  ): Promise<ManagerNavigationProfileDomainModel | null> {
    const ds = this.assertDb();
    const rows = (await ds.query(
      `SELECT u.display_name, u.email,
              COALESCE((SELECT l.name FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1), '') AS library_name,
              CASE
                WHEN $3::uuid IS NULL THEN 'All Branches'
                ELSE COALESCE(
                  (SELECT b.name FROM public.branches b WHERE b.library_id = $2::uuid AND b.id = $3::uuid AND b.deleted_at IS NULL LIMIT 1),
                  (SELECT l.name FROM public.libraries l WHERE l.id = $2::uuid AND l.deleted_at IS NULL LIMIT 1),
                  ''
                )
              END AS branch_label,
              EXISTS (
                SELECT 1 FROM public.admin_staff s
                 WHERE s.library_id = $2::uuid
                   AND s.master_user_id = u.id
                   AND s.photo_storage_key IS NOT NULL
                   AND BTRIM(s.photo_storage_key) <> ''
                   AND s.deleted_at IS NULL
              ) AS has_photo
         FROM public.users u
        WHERE u.id = $1::uuid
          AND u.deleted_at IS NULL
          AND UPPER(u.status) = $4
          AND EXISTS (
            SELECT 1 FROM public.role_user_assignments rua
             WHERE rua.user_id = u.id
               AND rua.library_id = $2::uuid
               AND ($3::uuid IS NULL OR rua.branch_ref_id IS NULL OR rua.branch_ref_id = $3::uuid)
               AND rua.deleted_at IS NULL
               AND (rua.expires_at IS NULL OR rua.expires_at > NOW())
          )
        LIMIT 1`,
      [actorId, libraryId, branchId, MANAGER_NAVIGATION_ACTIVE_USER_STATUS],
    )) as ManagerNavigationProfileSqlRow[];

    const row = rows[0];
    if (!row) return null;
    return mapProfileRowToDomain(row, { tenantId: libraryId, branchId, userId: actorId });
  }

  /**
   * Fetches the authenticated manager's private staff photo metadata strictly scoped to library and master_user_id.
   */
  async findHeaderProfilePhoto(
    libraryId: string,
    actorId: string,
    branchId: string | null,
  ): Promise<{ storageKey: string; mimeType: string } | null> {
    const rows = (await this.assertDb().query(
      `SELECT s.photo_storage_key, s.photo_mime FROM public.admin_staff s
        WHERE s.library_id = $1::uuid AND s.master_user_id = $2::uuid
          AND ($3::uuid IS NULL OR s.branch_id = $3::uuid)
          AND s.photo_storage_key IS NOT NULL AND BTRIM(s.photo_storage_key) <> '' AND s.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, actorId, branchId],
    )) as Array<{ photo_storage_key: string | null; photo_mime: string | null }>;
    const row = rows[0];
    return row?.photo_storage_key ? { storageKey: row.photo_storage_key, mimeType: row.photo_mime || 'image/png' } : null;
  }
}
