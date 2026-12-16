// RESPONSIBILITY: Parameterized SQL repository for admin_notifications.
// FLOW: AdminCommunicationNotificationCenterService -> AdminCommunicationNotificationCenterRepository -> PostgreSQL (admin_notifications, branches)

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminNotificationCenterNotFoundException,
  AdminNotificationCenterValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-exceptions/admin-communication-notification-center.exceptions.js';
import {
  type AdminNotificationSqlRow,
  mapAdminNotificationRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-mappers/admin-communication-notification-center.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminCommunicationNotificationDomain,
  AdminNotificationPriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

/**
 * [Scope: TENANT_DB] admin-communication-notification-center.repository implementation.
 */
@Injectable()
export class AdminCommunicationNotificationCenterRepository {
  async listNotifications(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    category?: string,
    priority?: string,
    unreadOnly?: boolean,
    page = 1,
    limit = 25,
    search?: string,
    highOnly?: boolean,
  ): Promise<{ items: AdminCommunicationNotificationDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND n.branch_id = $${params.length}::uuid`;
    }
    if (category) {
      params.push(category);
      whereSql += ` AND LOWER(n.category) = LOWER($${params.length})`;
    }
    if (highOnly) {
      whereSql += ` AND n.priority IN ('HIGH', 'URGENT')`;
    } else if (priority) {
      params.push(priority);
      whereSql += ` AND n.priority = $${params.length}`;
    }
    if (unreadOnly) {
      whereSql += ` AND n.is_read = false`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (n.title ILIKE $${idx} OR n.message ILIKE $${idx} OR n.category ILIKE $${idx} OR COALESCE(b.name, '') ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total
         FROM public.admin_notifications n
         LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
       ${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const sql = `
      SELECT n.*, b.name AS branch_name
        FROM public.admin_notifications n
        LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
       ${whereSql}
       ORDER BY n.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;

    const rows = (await manager.query(sql, dataParams)) as AdminNotificationSqlRow[];
    return { items: rows.map(mapAdminNotificationRow), total };
  }

  async createNotification(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      title: string;
      message: string;
      category: string;
      priority: AdminNotificationPriorityType;
      icon: string | null;
      actionLink: string | null;
    },
  ): Promise<AdminCommunicationNotificationDomain> {
    const branchCheck = (await manager.query(
      `SELECT id FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
      [input.branchId, input.libraryId],
    )) as Array<{ id: string }>;
    if (branchCheck.length === 0) {
      throw new AdminNotificationCenterValidationException('Referenced branchId does not exist for this library');
    }

    const rows = extractReturningRows(await manager.query(
      `INSERT INTO public.admin_notifications (
        library_id, branch_id, title, message, category, priority, icon, action_link, is_read
      ) VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, $7, $8, false)
      RETURNING *,
        (SELECT b.name FROM public.branches b WHERE b.id = admin_notifications.branch_id AND b.library_id = admin_notifications.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name`,
      [
        input.libraryId,
        input.branchId,
        input.title,
        input.message,
        input.category,
        input.priority,
        input.icon,
        input.actionLink,
      ],
    )) as AdminNotificationSqlRow[];
    return mapAdminNotificationRow(rows[0]!);
  }

  /**
   * @description Executes markRead operation.
   * @returns Promise resolving to the operation result.
   */
  async markRead(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<AdminCommunicationNotificationDomain> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_notifications
          SET is_read = true, updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING *,
          (SELECT b.name FROM public.branches b WHERE b.id = admin_notifications.branch_id AND b.library_id = admin_notifications.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name`,
      [libraryId, id, branchId ?? null],
    )) as AdminNotificationSqlRow[];
    if (rows.length === 0) throw new AdminNotificationCenterNotFoundException();
    return mapAdminNotificationRow(rows[0]!);
  }

  async markAllRead(manager: EntityManager, libraryId: string, branchId?: string): Promise<{ updatedCount: number }> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_notifications
          SET is_read = true, updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND is_read = false AND deleted_at IS NULL${branchFilter}
        RETURNING id`,
      params,
    )) as Array<{ id: string }>;
    return { updatedCount: rows.length };
  }

  async dismissNotification(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<{ deleted: true; id: string }> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_notifications
          SET deleted_at = NOW(), updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string }>;
    if (rows.length === 0) throw new AdminNotificationCenterNotFoundException();
    return { deleted: true, id: rows[0]!.id };
  }
}
