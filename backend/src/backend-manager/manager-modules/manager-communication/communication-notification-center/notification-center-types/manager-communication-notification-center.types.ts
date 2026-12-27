// RESPONSIBILITY: Internal TypeScript contracts for manager notification center repository and actor scope.
// FLOW: controllers | services | repositories | mappers -> manager-communication-notification-center.types.ts

import type {
  ManagerNotificationChannel,
  ManagerNotificationPriority,
  ManagerNotificationTargetRole,
} from '@/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-constants/manager-communication-notification-center.constants.js';

export interface ManagerNotificationActorContext {
  readonly actorId?: string;
  readonly actorBranchId?: string;
  readonly actorRole?: string;
  readonly requestId?: string;
}

export interface ManagerNotificationListFilters {
  readonly branchId?: string;
  readonly page?: number;
  readonly limit?: number;
  readonly userId?: string;
  readonly view?: 'inbox' | 'history';
}

export interface ManagerNotificationMemberOptionsFilters {
  readonly branchId?: string;
  readonly search?: string;
  readonly limit?: number;
}

export interface ManagerNotificationRow {
  readonly id: string;
  readonly branchId: string | null;
  readonly title: string;
  readonly message: string;
  readonly category: string;
  readonly priority: ManagerNotificationPriority | string;
  readonly icon: string | null;
  readonly actionLink: string | null;
  readonly isRead: boolean;
  readonly revision: number;
  readonly createdAt: string;
  readonly targetRoles?: readonly string[] | null;
}

export interface ManagerNotificationMemberOption {
  readonly id: string;
  readonly memberCode: string | null;
  readonly name: string;
  readonly phone: string;
  readonly email: string | null;
  readonly hasPhone: boolean;
  readonly hasEmail: boolean;
  readonly seatCode: string | null;
  readonly status: string;
}

export interface ManagerNotificationQuickTemplate {
  readonly id: string;
  readonly templateKey: string;
  readonly title: string;
  readonly category: string | null;
  readonly icon: string | null;
  readonly body: string;
  readonly dispatchMode: string;
}

export interface ManagerNotificationClearAllResult {
  readonly cleared: boolean;
  readonly affectedCount: number;
}

export interface ManagerNotificationDismissResult {
  readonly deleted: boolean;
  readonly id: string;
}

export interface ManagerNotificationAuditEventInput {
  readonly actor: ManagerNotificationActorContext;
  readonly libraryId: string;
  readonly operation: string;
  readonly eventType: string;
  readonly resourceId: string;
  readonly aggregateId: string;
  readonly detail: string;
  readonly oldValue?: Readonly<Record<string, unknown>> | null;
  readonly newValue?: Readonly<Record<string, unknown>> | null;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface ManagerNotificationWriteInput {
  readonly branchId: string;
  readonly recipient: string;
  readonly type: string;
  readonly channel: ManagerNotificationChannel;
  readonly message: string;
  readonly priority: ManagerNotificationPriority;
  readonly targetRoles: readonly ManagerNotificationTargetRole[];
  readonly recipientPhone?: string;
  readonly recipientEmail?: string;
  readonly deviceToken?: string;
}
