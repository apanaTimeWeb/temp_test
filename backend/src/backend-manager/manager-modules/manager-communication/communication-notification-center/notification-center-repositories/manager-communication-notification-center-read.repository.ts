// RESPONSIBILITY: Read-only parameterized SQL queries for manager notification center with masked member phones.
// FLOW: service | write repository -> ManagerCommunicationNotificationCenterReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_NOTIFICATION_CENTER_LIMITS } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';
import { ManagerCommunicationNotificationValidationException } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';
import { ManagerCommunicationNotificationCenterMapper } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-mappers/manager-communication-notification-center.mapper.js';
import {
  NOTIFICATION_SELECT_COLUMNS,
  toUuidOrNull,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-audit.helper.js';
import {
  buildInboxUnionQuery,
  escapeLikePattern,
  MASKED_PHONE_SQL,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-read.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type {
  ManagerNotificationListFilters,
  ManagerNotificationMemberOption,
  ManagerNotificationMemberOptionsFilters,
  ManagerNotificationQuickTemplate,
  ManagerNotificationRow,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

@Injectable()
export class ManagerCommunicationNotificationCenterReadRepository {
  /** Verifies that a branch belongs to the caller's library tenant and is not soft-deleted. */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  /** Requires an explicit tenant-owned branchId (no silent branches[0] fallback for multi-branch or 0-branch tenants). */
  async resolveBranchId(manager: EntityManager, libraryId: string, branchId?: string): Promise<string> {
    if (!branchId?.trim()) {
      throw new ManagerCommunicationNotificationValidationException('Valid branchId UUID is required');
    }
    const owned = await this.branchBelongsToLibrary(manager, libraryId, branchId);
    if (!owned) {
      throw new ManagerCommunicationNotificationValidationException('Branch does not belong to this library');
    }
    return branchId;
  }

  /** Lists tenant-scoped notifications. Inbox merges active published admin_notices targeting MANAGER with admin_notifications. */
  async listNotifications(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerNotificationListFilters,
  ): Promise<{ items: ManagerNotificationDomain[]; total: number; page: number; limit: number }> {
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_NOTIFICATION_CENTER_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? MANAGER_NOTIFICATION_CENTER_LIMITS.LIST_LIMIT_MAX));
    const offset = (page - 1) * limit;

    if (filters.view === 'history') {
      const params: unknown[] = [libraryId];
      let whereSql = `n.library_id = $1::uuid AND n.deleted_at IS NULL`;
      if (filters.branchId) {
        params.push(filters.branchId);
        whereSql += ` AND n.branch_id = $${params.length}::uuid`;
      }
      const countRows = (await manager.query(
        `SELECT COUNT(*)::int AS total FROM public.admin_notifications n WHERE ${whereSql}`,
        params,
      )) as Array<{ total: number | string }>;
      const rowParams = [...params, limit, offset];
      const rows = (await manager.query(
        `SELECT ${NOTIFICATION_SELECT_COLUMNS} FROM public.admin_notifications n WHERE ${whereSql}
          ORDER BY n.created_at DESC, n.id DESC LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
        rowParams,
      )) as ManagerNotificationRow[];
      return { items: rows.map((row) => ManagerCommunicationNotificationCenterMapper.toDomain(row)), total: Number(countRows[0]?.total ?? 0), page, limit };
    }

    const { unionSql, params } = buildInboxUnionQuery(libraryId, toUuidOrNull(filters.userId), filters.branchId);
    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM (${unionSql}) inbox_rows`,
      params,
    )) as Array<{ total: number | string }>;
    const rowParams = [...params, limit, offset];
    const rows = (await manager.query(
      `SELECT id, "branchId", title, message, category, priority, icon, "actionLink", "isRead", revision, "targetRoles", "createdAt"
         FROM (${unionSql}) inbox_rows
        ORDER BY "createdAt" DESC, id DESC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerNotificationRow[];
    return { items: rows.map((row) => ManagerCommunicationNotificationCenterMapper.toDomain(row)), total: Number(countRows[0]?.total ?? 0), page, limit };
  }

  /** Lists active tenant/branch-scoped member options with SQL-masked phones, search, and capped limit. */
  async listMemberOptions(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerNotificationMemberOptionsFilters = {},
  ): Promise<ManagerNotificationMemberOption[]> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status::text = 'ACTIVE'`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    const search = filters.search?.trim();
    if (search) {
      params.push(`%${escapeLikePattern(search)}%`);
      const p = `$${params.length}`;
      where += ` AND (m.name ILIKE ${p} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE ${p} ESCAPE '\\' OR COALESCE(s.seat_code, '') ILIKE ${p} ESCAPE '\\')`;
    }
    const safeLimit = Math.min(
      MANAGER_NOTIFICATION_CENTER_LIMITS.MEMBER_OPTIONS_LIMIT,
      Math.max(1, filters.limit ?? MANAGER_NOTIFICATION_CENTER_LIMITS.MEMBER_OPTIONS_DEFAULT),
    );
    params.push(safeLimit);

    return (await manager.query(
      `SELECT m.id, m.member_code AS "memberCode", m.name, ${MASKED_PHONE_SQL} AS phone,
              NULLIF(BTRIM(m.email), '') AS email,
              (NULLIF(BTRIM(COALESCE(m.phone, '')), '') IS NOT NULL) AS "hasPhone",
              (NULLIF(BTRIM(COALESCE(m.email, '')), '') IS NOT NULL) AS "hasEmail",
              s.seat_code AS "seatCode", m.status
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
        WHERE ${where}
        ORDER BY m.name ASC, m.id ASC
        LIMIT $${params.length}::int`,
      params,
    )) as ManagerNotificationMemberOption[];
  }

  /** Lists tenant-scoped quick templates via authorized same-DB read from admin_whatsapp_templates. */
  async listQuickTemplates(manager: EntityManager, libraryId: string): Promise<ManagerNotificationQuickTemplate[]> {
    return (await manager.query(
      `SELECT t.id::text AS id, t.template_key AS "templateKey", t.title, t.category, t.icon, t.body, t.dispatch_mode AS "dispatchMode"
         FROM public.admin_whatsapp_templates t
        WHERE t.library_id = $1::uuid AND t.deleted_at IS NULL
        ORDER BY t.updated_at DESC, t.id DESC
        LIMIT $2::int`,
      [libraryId, MANAGER_NOTIFICATION_CENTER_LIMITS.QUICK_TEMPLATES_LIMIT],
    )) as ManagerNotificationQuickTemplate[];
  }
}
