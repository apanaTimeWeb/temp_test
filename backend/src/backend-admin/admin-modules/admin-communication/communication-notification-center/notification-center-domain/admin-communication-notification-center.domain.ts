// RESPONSIBILITY: Pure domain model for persistent admin notifications.
export type AdminNotificationPriorityType = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface AdminCommunicationNotificationDomain {
  readonly id: string;
  readonly libraryId: string;
  readonly branchId: string;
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
