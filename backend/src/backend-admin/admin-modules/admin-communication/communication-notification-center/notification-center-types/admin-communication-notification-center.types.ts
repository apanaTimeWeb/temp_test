// RESPONSIBILITY: Internal SQL row, filter, write, audit, and outbox types for notification center.
// FLOW: mappers | repositories | services -> admin-communication-notification-center.types.ts

import type { AdminNotificationPriorityType } from '@/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-domain/admin-communication-notification-center.domain.js';

export interface AdminNotificationSqlRow {
  readonly id: string;
  readonly library_id: string;
  readonly branch_id: string | null;
  readonly branch_name?: string | null;
  readonly title: string;
  readonly message: string;
  readonly category: string;
  readonly priority: string;
  readonly icon: string | null;
  readonly action_link: string | null;
  readonly is_read: boolean;
  readonly created_at: Date | string;
  readonly updated_at: Date | string;
}

export interface AdminNotificationListFilter {
  readonly libraryId: string;
  readonly userId?: string;
  readonly branchId?: string;
  readonly category?: string;
  readonly priority?: AdminNotificationPriorityType;
  readonly unreadOnly?: boolean;
  readonly highOnly?: boolean;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
}

export interface AdminNotificationCreateInput {
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly title: string;
  readonly message: string;
  readonly category: string;
  readonly priority: AdminNotificationPriorityType;
  readonly icon: string | null;
  readonly actionLink: string | null;
}

export interface AdminNotificationAuditLogInput {
  readonly libraryId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly operation: string;
  readonly resourceId: string;
  readonly requestId: string;
  readonly detail?: string | null;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
}

export interface AdminNotificationOutboxEventInput {
  readonly eventType: string;
  readonly aggregateId: string;
  readonly libraryId?: string;
  readonly branchId?: string | null;
  readonly actorId?: string | null;
  readonly requestId?: string | null;
  readonly payload: Record<string, unknown>;
}
