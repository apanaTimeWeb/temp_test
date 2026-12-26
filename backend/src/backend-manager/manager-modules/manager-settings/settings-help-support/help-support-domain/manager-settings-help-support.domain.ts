// RESPONSIBILITY: Domain contracts for manager help & support tickets, announcements, and system status.
// FLOW: controllers | repository | service -> manager-settings-help-support.domain.ts

export type ManagerSupportMessageRole =
  | 'tenant_admin'
  | 'library_admin'
  | 'manager'
  | 'branch_manager'
  | 'admin'
  | 'superadmin'
  | 'support_agent'
  | 'system';

export interface ManagerSupportTicketMessage {
  id: string;
  sender: string;
  role: ManagerSupportMessageRole;
  timestamp: string;
  text: string;
}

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
  createdByRole?: string | null;
  messages?: ManagerSupportTicketMessage[];
  resolutionNotes?: string | null;
  attachmentName?: string | null;
  attachmentMime?: string | null;
  attachmentSizeBytes?: number | null;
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
