// RESPONSIBILITY: Pure mapper transforming admin_notifications rows to domain model.
// FLOW: AdminCommunicationNotificationCenterRepository -> admin-communication-notification-center.mapper.ts -> mapped output

import type {
  AdminCommunicationNotificationDomain,
  AdminNotificationPriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

export interface AdminNotificationSqlRow {
  id: string;
  library_id: string;
  branch_id: string;
  branch_name?: string | null;
  title: string;
  message: string;
  category: string;
  priority: string;
  icon: string | null;
  action_link: string | null;
  is_read: boolean;
  created_at: Date | string;
  updated_at: Date | string;
}

export function mapAdminNotificationRow(row: AdminNotificationSqlRow): AdminCommunicationNotificationDomain {
  return {
    id: row.id,
    libraryId: row.library_id,
    branchId: row.branch_id,
    branchName: row.branch_name ?? null,
    title: row.title,
    message: row.message,
    category: row.category,
    priority: row.priority as AdminNotificationPriorityType,
    icon: row.icon,
    actionLink: row.action_link,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}
