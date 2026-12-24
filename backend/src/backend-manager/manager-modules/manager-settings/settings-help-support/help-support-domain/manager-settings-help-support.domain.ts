// RESPONSIBILITY: Domain contracts for manager help & support tickets, announcements, and system status.
// FLOW: ManagerSettingsHelpSupportCommandController | ManagerSettingsHelpSupportQueryController | ManagerSettingsHelpSupportRepository | ManagerSettingsHelpSupportService -> manager-settings-help-support.domain.ts

export interface ManagerSupportTicketMessage {
  id: string;
  sender: string;
  role: 'tenant_admin' | 'support_agent' | 'system';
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
