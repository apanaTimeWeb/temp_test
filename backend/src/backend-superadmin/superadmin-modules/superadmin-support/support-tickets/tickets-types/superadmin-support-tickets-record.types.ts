// RESPONSIBILITY: Shared domain record type for support-tickets.
// FLOW: SuperadminSupportTicketsSearchRepository | SuperadminSupportTicketsService -> superadmin-support-tickets-record.types.ts

export type SupportTicketStatus =
  | 'Open'
  | 'In-Progress'
  | 'Escalated'
  | 'Resolved'
  | 'Closed'
  | 'Reopened';

export type SupportTicketPriority = 'Urgent' | 'High' | 'Medium' | 'Low';

export interface SupportTicketRecord {
  readonly id: string;
  readonly ticketNumber: string;
  readonly libraryId: string;
  readonly tenantName: string;
  readonly category: string;
  readonly priority: SupportTicketPriority;
  readonly status: SupportTicketStatus;
  readonly subject: string;
  readonly assignedTo?: string;
  readonly escalatedTo?: string;
  readonly resolutionNotes?: string;
  readonly desc?: string;
  readonly contact?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly replies?: number;
  readonly hasAttachment?: boolean;
  readonly escalation?: Record<string, unknown>;
  readonly resolution?: Record<string, unknown>;
  readonly messages?: Array<Record<string, unknown>>;
  readonly internalNotes?: Array<Record<string, unknown>>;
  readonly attachmentsList?: Array<Record<string, unknown>>;
  readonly timeLimitedAccess?: Record<string, unknown>;
  readonly createdAt: string;
  readonly updatedAt: string;
}
