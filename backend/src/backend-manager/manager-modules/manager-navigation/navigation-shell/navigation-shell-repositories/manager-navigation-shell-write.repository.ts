// RESPONSIBILITY: Parameterized write repository recording per-user read receipts in admin_notification_reads (Rules 0G, 7, 70, 99).
// FLOW: ManagerNavigationShellService -> ManagerNavigationShellWriteRepository -> PostgreSQL (admin_notification_reads)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { ManagerNavigationShellDatabaseUnavailableException } from '@/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-exceptions/manager-navigation-shell.exceptions.js';

import type { DataSource } from 'typeorm';

/** [Scope: BRANCH_SCOPED write] Upserts per-user notification read receipts without mutating shared notification rows. */
@Injectable()
export class ManagerNavigationShellWriteRepository {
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

  private unwrapReturningIds(raw: unknown): Array<{ id: string }> {
    return (Array.isArray(raw) && Array.isArray(raw[0]) ? raw[0] : Array.isArray(raw) ? raw : []) as Array<{ id: string }>;
  }

  /**
   * Atomically marks a single scoped, non-dismissed notification as read for the given actor.
   * @param libraryId - Verified tenant library UUID.
   * @param notificationId - Target notification UUID.
   * @param branchId - Verified branch UUID (or null for library-wide managers).
   * @param actorId - Verified actor user UUID.
   * @returns Updated notification ID or null when absent/dismissed/out of scope.
   */
  async markNotificationRead(
    libraryId: string,
    notificationId: string,
    branchId: string | null,
    actorId: string,
  ): Promise<string | null> {
    const ds = this.assertDb();
    const rows = this.unwrapReturningIds(
      await ds.query(
        `WITH target AS (
           SELECT n.id, n.library_id
             FROM public.admin_notifications n
             LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $4::uuid
            WHERE n.library_id = $1::uuid AND n.id = $2::uuid
              AND ($3::uuid IS NULL OR n.branch_id = $3::uuid OR n.branch_id IS NULL)
              AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
              AND n.deleted_at IS NULL AND nr.dismissed_at IS NULL
         ), upserted AS (
           INSERT INTO public.admin_notification_reads (library_id, notification_id, user_id, is_read, read_at, dismissed_at)
           SELECT t.library_id, t.id, $4::uuid, true, NOW(), NULL FROM target t
           ON CONFLICT (notification_id, user_id) DO UPDATE
              SET is_read = true, read_at = COALESCE(public.admin_notification_reads.read_at, NOW()), updated_at = NOW()
            WHERE public.admin_notification_reads.dismissed_at IS NULL
           RETURNING notification_id::text AS id
         ) SELECT id FROM upserted`,
        [libraryId, notificationId, branchId, actorId],
      ),
    );
    return rows[0]?.id ?? null;
  }

  /**
   * Atomically marks all unread, non-dismissed notifications in scope as read for the given actor.
   * @param libraryId - Verified tenant library UUID.
   * @param branchId - Verified branch UUID (or null for library-wide managers).
   * @param actorId - Verified actor user UUID.
   * @returns Exact count of notification read receipts inserted or updated.
   */
  async markAllNotificationsRead(
    libraryId: string,
    branchId: string | null,
    actorId: string,
  ): Promise<number> {
    const ds = this.assertDb();
    const rows = this.unwrapReturningIds(
      await ds.query(
        `INSERT INTO public.admin_notification_reads (library_id, notification_id, user_id, is_read, read_at, dismissed_at)
         SELECT n.library_id, n.id, $3::uuid, true, NOW(), NULL
           FROM public.admin_notifications n
           LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $3::uuid
          WHERE n.library_id = $1::uuid AND ($2::uuid IS NULL OR n.branch_id = $2::uuid OR n.branch_id IS NULL)
            AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb
            AND n.deleted_at IS NULL AND nr.dismissed_at IS NULL AND COALESCE(nr.is_read, false) = false
         ON CONFLICT (notification_id, user_id) DO UPDATE
            SET is_read = true, read_at = COALESCE(public.admin_notification_reads.read_at, NOW()), updated_at = NOW()
          WHERE public.admin_notification_reads.dismissed_at IS NULL
         RETURNING notification_id::text AS id`,
        [libraryId, branchId, actorId],
      ),
    );
    return rows.length;
  }
}
