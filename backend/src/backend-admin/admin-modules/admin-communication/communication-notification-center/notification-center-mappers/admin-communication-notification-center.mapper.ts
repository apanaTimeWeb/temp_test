// RESPONSIBILITY: Pure mapper transforming admin_notifications rows with LIKE escaping and safe actionLink guard.
// FLOW: repositories | services -> admin-communication-notification-center.mapper.ts -> domain model

import type {
  AdminCommunicationNotificationDomain,
  AdminNotificationPriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';
import type { AdminNotificationSqlRow } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-types/admin-communication-notification-center.types.js';

export function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** Allows relative app paths (single leading slash) or http/https URLs; blocks javascript:/data:/protocol-relative. */
export function isSafeActionLink(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (/^\/(?!\/)/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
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
