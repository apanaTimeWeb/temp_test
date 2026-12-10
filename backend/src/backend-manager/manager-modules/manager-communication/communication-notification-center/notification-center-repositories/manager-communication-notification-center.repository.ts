// RESPONSIBILITY: Parameterized SQL repository for manager notification center (admin_notifications).
// FLOW: ManagerCommunicationNotificationCenterService -> ManagerCommunicationNotificationCenterRepository -> PostgreSQL (admin_notifications)

import { Injectable } from '@nestjs/common';

import { ManagerCommunicationNotificationNotFoundException } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-exceptions/manager-communication-notification-center.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerNotificationDomain } from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-domain/manager-communication-notification-center.domain.js';

/**
 * [Scope: TENANT_DB] manager-communication-notification-center.repository implementation.
 */
@Injectable()
export class ManagerCommunicationNotificationCenterRepository {
  async listNotifications(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerNotificationDomain[]> {
    const params: unknown[] = [libraryId];
    const branchFilter = branchId ? ` AND branch_id = $2::uuid` : '';
    if (branchId) params.push(branchId);

    const rows = (await manager.query(
      `SELECT
        id, branch_id AS "branchId", title, message, category, priority,
        icon, action_link AS "actionLink", is_read AS "isRead", created_at::text AS "createdAt"
       FROM public.admin_notifications
      WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}
      ORDER BY created_at DESC
      LIMIT 50`,
      params,
    )) as ManagerNotificationDomain[];

    return rows;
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
        RETURNING branch_id`,
      [libraryId, id],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ branch_id: string }>;

    if (!updated[0]) throw new ManagerCommunicationNotificationNotFoundException('Notification not found');
    const list = await this.listNotifications(manager, libraryId, updated[0].branch_id);
    return list.find((n) => n.id === id)!;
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
        WHERE library_id = $1::uuid AND deleted_at IS NULL${branchFilter}`,
      params,
    );

    return { cleared: true };
  }
}
