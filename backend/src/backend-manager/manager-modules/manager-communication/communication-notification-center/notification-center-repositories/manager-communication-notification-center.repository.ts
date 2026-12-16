// RESPONSIBILITY: Parameterized SQL repository for manager notification center (admin_notifications).
// FLOW: ManagerCommunicationNotificationCenterService -> ManagerCommunicationNotificationCenterRepository -> PostgreSQL (admin_notifications)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerCommunicationNotificationNotFoundException,
  ManagerCommunicationNotificationValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';
import type { CreateManagerNotificationDto } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-dto/manager-communication-notification-center.dto.js';

/**
 * [Scope: TENANT_DB] manager-communication-notification-center.repository implementation.
 */
@Injectable()
export class ManagerCommunicationNotificationCenterRepository {
  async listNotifications(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    pagination?: { page?: number; limit?: number },
  ): Promise<ManagerNotificationDomain[]> {
    const params: unknown[] = [libraryId];
    const branchFilter = branchId ? ` AND branch_id = $2::uuid` : '';
    if (branchId) params.push(branchId);

    const page = Math.max(1, pagination?.page ?? 1);
    const limit = Math.min(100, Math.max(1, pagination?.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", title, message, category, priority,
        icon, action_link AS "actionLink", is_read AS "isRead", created_at::text AS "createdAt"
       FROM public.admin_notifications
      WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}
      ORDER BY created_at DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerNotificationDomain[];

    return rows.map((row) => ({
      ...row,
      recipient: row.title,
      channel: row.icon && ['SMS', 'Email', 'WhatsApp'].includes(row.icon) ? row.icon : 'WhatsApp',
      status: 'Delivered',
    }));
  }

  async markRead(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerNotificationDomain> {
    const updatedRaw = await manager.query(
      `UPDATE public.admin_notifications
          SET is_read = true, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id, branch_id AS "branchId", title, message, category, priority,
                  icon, action_link AS "actionLink", is_read AS "isRead", created_at::text AS "createdAt"`,
      [libraryId, id],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as ManagerNotificationDomain[];

    if (!updated[0]) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');
    return updated[0];
  }

  async clearAll(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<{ cleared: boolean }> {
    const params: unknown[] = [libraryId];
    const branchFilter = branchId ? ` AND branch_id = $2::uuid` : '';
    if (branchId) params.push(branchId);

    await manager.query(
      `UPDATE public.admin_notifications
          SET is_read = true, updated_at = NOW()
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND is_read = false${branchFilter}`,
      params,
    );

    return { cleared: true };
  }

  private async resolveDefaultBranchId(manager: EntityManager, libraryId: string, branchId?: string): Promise<string> {
    if (branchId) return branchId;
    const rows = (await manager.query(
      `SELECT id FROM public.branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string }>;
    const resolved = rows[0]?.id;
    if (!resolved) {
      throw new ManagerCommunicationNotificationValidationException('Valid branchId UUID is required');
    }
    return resolved;
  }

  async sendNotification(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerNotificationDto,
  ): Promise<ManagerNotificationDomain> {
    const resolvedBranchId = await this.resolveDefaultBranchId(manager, libraryId, dto.branchId);
    const id = randomUUID();
    const insertedRaw = await manager.query(
      `INSERT INTO public.admin_notifications (
        id, library_id, branch_id, title, message, category, priority, icon, is_read
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, false)
      RETURNING id, branch_id AS "branchId", title, message, category, priority,
                icon, action_link AS "actionLink", is_read AS "isRead", created_at::text AS "createdAt"`,
      [
        id,
        libraryId,
        resolvedBranchId,
        dto.recipient.trim(),
        dto.message.trim(),
        dto.type.trim().slice(0, 64),
        dto.priority ?? 'MEDIUM',
        dto.channel,
      ],
    );
    const inserted = (Array.isArray(insertedRaw[0]) ? insertedRaw[0] : insertedRaw) as ManagerNotificationDomain[];
    const row = inserted[0];
    return {
      ...row,
      recipient: row.title,
      channel: row.icon && ['SMS', 'Email', 'WhatsApp'].includes(row.icon) ? row.icon : dto.channel,
      status: 'Delivered',
    };
  }

  async dismissNotification(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<{ deleted: boolean; id: string }> {
    const updatedRaw = await manager.query(
      `UPDATE public.admin_notifications
          SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING id`,
      [libraryId, id],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ id: string }>;
    if (!updated[0]) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');
    return { deleted: true, id: updated[0].id };
  }

  async listMemberOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<Array<{ id: string; memberCode: string; name: string; phone: string; seatCode: string | null; status: string }>> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    return (await manager.query(
      `SELECT
        m.id, m.member_code AS "memberCode", m.name, m.phone,
        s.seat_code AS "seatCode", m.status
       FROM public.admin_members m
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.name ASC
      LIMIT 200`,
      params,
    )) as Array<{ id: string; memberCode: string; name: string; phone: string; seatCode: string | null; status: string }>;
  }

  async listQuickTemplates(
    manager: EntityManager,
    libraryId: string,
  ): Promise<Array<{ id: string; templateKey: string; title: string; category: string | null; icon: string | null; body: string; dispatchMode: string }>> {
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
      ORDER BY t.updated_at DESC
      LIMIT 20`,
      [libraryId],
    )) as Array<{ id: string; templateKey: string; title: string; category: string | null; icon: string | null; body: string; dispatchMode: string }>;
  }
}
