// RESPONSIBILITY: Domain contracts for manager help & support tickets, announcements, and system status.
export interface ManagerSupportTicketDomain {
  id: string;
  branchId: string;
  ticketCode: string;
  category: string;
  subject: string;
  description: string;
  repliesCount: number;
  priority: string;
  status: string;
  createdAt: string;
}

export interface ManagerSupportAnnouncementDomain {
  id: string;
  title: string;
  message: string;
  priority: string;
  createdAt: string;
}

export interface ManagerSystemStatusDomain {
  databaseConnected: boolean;
  serverTimeUtc: string;
  services: Array<{ name: string; status: 'OPERATIONAL' | 'DEGRADED' }>;
}
