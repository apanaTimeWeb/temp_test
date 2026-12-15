// RESPONSIBILITY: Domain contracts for manager notification center.
// FLOW: ManagerCommunicationNotificationCenterCommandController | ManagerCommunicationNotificationCenterQueryController | ManagerCommunicationNotificationCenterRepository | ManagerCommunicationNotificationCenterService -> manager-communication-notification-center.domain.ts

export interface ManagerNotificationDomain {
  id: string;
  branchId: string;
  title: string;
  message: string;
  category: string;
  priority: string;
  icon: string | null;
  actionLink: string | null;
  isRead: boolean;
  createdAt: string;
  recipient?: string;
  channel?: string;
  status?: string;
}
