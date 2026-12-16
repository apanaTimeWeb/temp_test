import type { LucideIcon } from 'lucide-react';

export type ManagerSettingsHelpSupportTabName = 'Help Center' | 'Documentation' | 'Support Tickets' | 'Announcements' | 'System Status';
export type ManagerSettingsHelpSupportTicketTab = 'My Tickets' | 'Create Ticket';
export type ManagerSettingsHelpSupportDocumentationCategory = 'All' | 'Student Management';

export interface ManagerSettingsHelpSupportTicket {
  id: string;
  backendId?: string;
  branchId?: string;
  subject: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  date: string;
}

export interface ManagerSettingsHelpSupportAnnouncement {
  id: string;
  tagKey: string;
  colorClass: string;
  date: string;
  titleKey: string;
  descriptionKey: string;
}

export interface ManagerSettingsHelpSupportTab { name: ManagerSettingsHelpSupportTabName; icon: LucideIcon; color: string; bg: string; }
export interface ManagerSettingsHelpSupportTabsProps { tabs: readonly ManagerSettingsHelpSupportTab[]; activeTab: string; onSelect: (tabName: ManagerSettingsHelpSupportTabName) => void; }
export interface ManagerSettingsHelpSupportToastProps { message: string; }
