// RESPONSIBILITY: Domain record, repository port, and pagination/audit contracts for superadmin-support-tickets.
// FLOW: services/repositories/controllers -> superadmin-support-tickets-record.types.ts

export type SupportTicketStatus = 'Open' | 'In-Progress' | 'Escalated' | 'Resolved' | 'Closed' | 'Reopened';
export type SupportTicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface SupportTicketRecord {
  id: string;
  libraryId: string;
  branchId?: string;
  tenantName: string;
  category: string;
  priority: SupportTicketPriority;
  subject: string;
  desc?: string;
  contact?: string;
  phone?: string;
  email?: string;
  status: SupportTicketStatus;
  assignedTo: string;
  escalatedTo?: string;
  escalation?: Record<string, unknown>;
  resolutionNotes?: string;
  resolution?: Record<string, unknown>;
  internalNotes?: Array<Record<string, unknown>>;
  attachmentsList?: Array<Record<string, unknown>>;
  timeLimitedAccess?: Record<string, unknown>;
  messages?: Array<Record<string, unknown>>;
  replies: number;
  hasAttachment: boolean;
  slaBreach: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketsListQuery {
  status?: string;
  priority?: string;
  category?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface SupportTicketsSummary {
  total: number;
  openCount: number;
  slaBreachCount: number;
  resolvedCount: number;
  avgFirstResponseMinutes?: number | null;
  slaCompliancePercent?: number | null;
}

export interface SupportTicketLibraryOption {
  id: string;
  code: string;
  name: string;
  city: string;
  ownerName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  status: string;
}

export interface SupportTicketAgentOption {
  id: string;
  displayName: string;
  email: string;
  roleName: string;
}

export interface SupportTicketsPageResult {
  items: SupportTicketRecord[];
  total: number;
  page: number;
  limit: number;
  summary: SupportTicketsSummary;
}

export interface SupportTicketsAuditMeta {
  actorId: string;
  roleId?: string;
  requestId?: string;
  ipAddress?: string | null;
}

export interface SupportTicketsRepositoryPort {
  findPageAsync(query: {
    status?: string;
    priority?: string;
    category?: string;
    search?: string;
    page: number;
    limit: number;
  }): Promise<SupportTicketsPageResult>;
  findByIdAsync(id: string): Promise<SupportTicketRecord | null>;
  saveAsync(
    record: SupportTicketRecord,
    operation: 'create' | 'transition',
    auditMeta: SupportTicketsAuditMeta,
  ): Promise<SupportTicketRecord>;
  listLibrariesAsync?(search?: string): Promise<SupportTicketLibraryOption[]>;
  listAgentsAsync?(): Promise<SupportTicketAgentOption[]>;
  getAttachmentAsync?(ticketId: string): Promise<{ buffer: Buffer; displayName: string; mimeType: string; sizeBytes: number }>;
}
