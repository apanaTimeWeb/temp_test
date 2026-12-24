// RESPONSIBILITY: Pure domain model for persistent admin notifications.
// FLOW: AdminCommunicationNotificationCenterCommandController | AdminCommunicationNotificationCenterQueryController | AdminCommunicationNotificationCenterRepository | AdminCommunicationNotificationCenterService | +2 more -> admin-communication-notification-center.domain.ts

export type AdminNotificationPriorityType = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface AdminCommunicationNotificationDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly branchName: string | null;
  readonly title: string;
  readonly message: string;
  readonly category: string;
  readonly priority: AdminNotificationPriorityType;
  readonly icon: string | null;
  readonly actionLink: string | null;
  readonly isRead: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}
