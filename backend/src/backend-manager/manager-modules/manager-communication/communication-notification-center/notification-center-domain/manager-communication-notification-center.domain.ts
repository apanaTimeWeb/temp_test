// RESPONSIBILITY: Domain contracts for manager notification center.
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
}
