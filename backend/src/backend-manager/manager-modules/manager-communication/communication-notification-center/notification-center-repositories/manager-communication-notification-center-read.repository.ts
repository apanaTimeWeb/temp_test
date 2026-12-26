// RESPONSIBILITY: Read-only parameterized SQL queries for manager notification center with masked member phones.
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
  ManagerNotificationMemberOptionsFilters,
  ManagerNotificationQuickTemplate,
  ManagerNotificationRow,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-types/manager-communication-notification-center.types.js';

const MASKED_PHONE_SQL = `CASE
  WHEN m.phone IS NULL OR BTRIM(m.phone) = '' THEN ''
  WHEN LENGTH(REGEXP_REPLACE(m.phone, '\\D', '', 'g')) < 4 THEN '••••'
  ELSE REPEAT('•', GREATEST(4, LENGTH(REGEXP_REPLACE(m.phone, '\\D', '', 'g')) - 4)) || RIGHT(REGEXP_REPLACE(m.phone, '\\D', '', 'g'), 4)
END`;

function escapeLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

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

  /** Lists tenant-scoped notifications. Inbox strictly enforces MANAGER target_roles; history shows tenant/branch records. */
  async listNotifications(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerNotificationListFilters,
  ): Promise<{ items: ManagerNotificationDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    const userId = toUuidOrNull(filters.userId);
    const isHistoryView = filters.view === 'history';
    let userJoin = '';
    let whereSql = `n.library_id = $1::uuid AND n.deleted_at IS NULL`;
    if (!isHistoryView) {
      whereSql += ` AND COALESCE(n.target_roles, '["ADMIN","MANAGER"]'::jsonb) @> '["MANAGER"]'::jsonb`;
    }
    if (userId && !isHistoryView) {
      params.push(userId);
      userJoin = ` LEFT JOIN public.admin_notification_reads nr ON nr.notification_id = n.id AND nr.user_id = $${params.length}::uuid`;
      whereSql += ` AND nr.dismissed_at IS NULL`;
    }
    if (filters.branchId) {
      params.push(filters.branchId);
      whereSql += isHistoryView
        ? ` AND n.branch_id = $${params.length}::uuid`
        : ` AND (n.branch_id = $${params.length}::uuid OR n.branch_id IS NULL)`;
    }
    const selectCols = userId && !isHistoryView ? NOTIFICATION_SELECT_COLUMNS_USER : NOTIFICATION_SELECT_COLUMNS;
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

  /** Lists tenant/branch-scoped member options with SQL-masked phones, search, and capped limit. */
  async listMemberOptions(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerNotificationMemberOptionsFilters = {},
  ): Promise<ManagerNotificationMemberOption[]> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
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
      `SELECT
         m.id,
         m.member_code AS "memberCode",
         m.name,
         ${MASKED_PHONE_SQL} AS phone,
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

  /** Lists tenant-scoped quick templates via authorized same-DB read from admin_whatsapp_templates. */
  async listQuickTemplates(manager: EntityManager, libraryId: string): Promise<ManagerNotificationQuickTemplate[]> {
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
