import type { SuperadminSupportTicket } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

export function mapBackendTicketToUi(
  raw: Record<string, unknown>,
  fallback?: Partial<SuperadminSupportTicket>,
): SuperadminSupportTicket {
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : undefined;
  const age =
    typeof raw.age === 'string'
      ? raw.age
      : createdAt
        ? new Date(createdAt).toLocaleDateString()
        : (fallback?.age ?? 'Just now');
  const escalatedTo = raw.escalatedTo as SuperadminSupportTicket['escalation'] extends infer E
    ? E extends { escalatedTo?: infer T }
      ? T
      : never
    : never;
  const resolutionNotes = typeof raw.resolutionNotes === 'string' ? raw.resolutionNotes : undefined;

  return {
    ...(fallback ?? {}),
    id: String(raw.id ?? fallback?.id ?? ''),
    subject: String(raw.subject ?? fallback?.subject ?? ''),
    tenant: String(raw.tenantName ?? raw.tenant ?? fallback?.tenant ?? 'Unknown Tenant'),
    priority: (raw.priority ?? fallback?.priority ?? 'Medium') as SuperadminSupportTicket['priority'],
    status: (raw.status ?? fallback?.status ?? 'Open') as SuperadminSupportTicket['status'],
    category: (raw.category ?? fallback?.category ?? 'Technical issue') as SuperadminSupportTicket['category'],
    assignee: String(raw.assignee ?? fallback?.assignee ?? 'Unassigned'),
    slaBreach: typeof raw.slaBreach === 'boolean' ? raw.slaBreach : Boolean(fallback?.slaBreach),
    age,
    replies: typeof raw.replies === 'number' ? raw.replies : (fallback?.replies ?? 0),
    hasAttachment: typeof raw.hasAttachment === 'boolean' ? raw.hasAttachment : Boolean(fallback?.hasAttachment),
    desc: String(raw.desc ?? fallback?.desc ?? raw.subject ?? ''),
    escalation: escalatedTo
      ? { ...(fallback?.escalation ?? {}), isEscalated: true, escalatedTo }
      : fallback?.escalation,
    resolution: resolutionNotes
      ? { ...(fallback?.resolution ?? {}), notes: resolutionNotes }
      : fallback?.resolution,
  };
}
