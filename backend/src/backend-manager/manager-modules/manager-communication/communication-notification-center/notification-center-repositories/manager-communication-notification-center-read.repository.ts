// RESPONSIBILITY: Read-only parameterized SQL queries for manager notification center.
// FLOW: service | write repository -> ManagerCommunicationNotificationCenterReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_NOTIFICATION_CENTER_LIMITS } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import { ManagerCommunicationNotificationValidationException } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';
import { ManagerCommunicationNotificationCenterMapper } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center.mapper.js';
import {
  NOTIFICATION_SELECT_COLUMNS,
  NOTIFICATION_SELECT_COLUMNS_USER,
  toUuidOrNull,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type {
  ManagerNotificationListFilters,
  ManagerNotificationMemberOption,
  ManagerNotificationQuickTemplate,
  ManagerNotificationRow,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

@Injectable()
export class ManagerCommunicationNotificationCenterReadRepository {
  /**
   * Verifies that a branch belongs to the caller's library tenant and is not soft-deleted.
   */
  async branchBelongsToLibrary(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
  ): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok
         FROM public.branches
        WHERE id = $1::uuid
          AND library_id = $2::uuid
          AND deleted_at IS NULL
        LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  /**
   * Resolves the explicitly provided branch (after ownership check) or the earliest active library branch.
   */
  async resolveBranchId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<string> {
    if (branchId) {
      const owned = await this.branchBelongsToLibrary(manager, libraryId, branchId);
      if (!owned) {
        throw new ManagerCommunicationNotificationValidationException('Branch does not belong to this library');
      }
      return branchId;
    }
    const rows = (await manager.query(
      `SELECT id
         FROM public.branches
        WHERE library_id = $1::uuid
          AND deleted_at IS NULL
        ORDER BY created_at ASC, id ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string }>;
    const resolved = rows[0]?.id;
    if (!resolved) {
      throw new ManagerCommunicationNotificationValidationException('Valid branchId UUID is required');
    }
    return resolved;
  }

  /**
   * Lists tenant-scoped notifications with deterministic pagination and total count.
   */
  async listNotifications(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerNotificationListFilters,
  ): Promise<{ items: ManagerNotificationDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    const userId = toUuidOrNull(filters.userId);
    let userJoin = '';
    let whereSql = `n.library_id = $1::uuid AND n.deleted_at IS NULL AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb`;
    if (userId) {
      params.push(userId);
      userJoin = ` LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $${params.length}::uuid`;
      whereSql += ` AND nr.dismissed_at IS NULL`;
    }
    if (filters.branchId) {
      params.push(filters.branchId);
      whereSql += ` AND (n.branch_id = $${params.length}::uuid OR n.branch_id IS NULL)`;
    }
    const selectCols = userId ? NOTIFICATION_SELECT_COLUMNS_USER : NOTIFICATION_SELECT_COLUMNS;
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_NOTIFICATION_CENTER_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? MANAGER_NOTIFICATION_CENTER_LIMITS.LIST_LIMIT_MAX));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_notifications n${userJoin} WHERE ${whereSql}`,
      params,
    )) as Array<{ total: number | string }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rowParams = [...params, limit, offset];
    const rows = (await manager.query(
      `SELECT ${selectCols} FROM public.admin_notifications n${userJoin} WHERE ${whereSql}
        ORDER BY n.created_at DESC, n.id DESC LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerNotificationRow[];

    return { items: rows.map((row) => ManagerCommunicationNotificationCenterMapper.toDomain(row)), total, page, limit };
  }

  /**
   * Lists tenant/branch-scoped member options via authorized same-DB read join.
   */
  async listMemberOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerNotificationMemberOption[]> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    params.push(MANAGER_NOTIFICATION_CENTER_LIMITS.MEMBER_OPTIONS_LIMIT);

    return (await manager.query(
      `SELECT
         m.id,
         m.member_code AS "memberCode",
         m.name,
         m.phone,
         s.seat_code AS "seatCode",
         m.status
       FROM public.admin_members m
       LEFT JOIN public.admin_seats s
         ON s.id = m.seat_id
        AND s.library_id = m.library_id
        AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.name ASC, m.id ASC
      LIMIT $${params.length}::int`,
      params,
    )) as ManagerNotificationMemberOption[];
  }

  /**
   * Lists tenant-scoped quick templates via authorized same-DB read from admin_whatsapp_templates.
   */
  async listQuickTemplates(
    manager: EntityManager,
    libraryId: string,
  ): Promise<ManagerNotificationQuickTemplate[]> {
    return (await manager.query(
      `SELECT
         t.id::text AS id,
         t.template_key AS "templateKey",
         t.title,
         t.category,
         t.icon,
         t.body,
         t.dispatch_mode AS "dispatchMode"
       FROM public.admin_whatsapp_templates t
      WHERE t.library_id = $1::uuid
        AND t.deleted_at IS NULL
      ORDER BY t.updated_at DESC, t.id DESC
      LIMIT $2::int`,
      [libraryId, MANAGER_NOTIFICATION_CENTER_LIMITS.QUICK_TEMPLATES_LIMIT],
    )) as ManagerNotificationQuickTemplate[];
  }
}
