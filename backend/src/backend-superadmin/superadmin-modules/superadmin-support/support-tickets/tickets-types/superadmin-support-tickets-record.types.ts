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
  readonly createdAt: string;
  readonly updatedAt: string;
}
