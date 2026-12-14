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

  const escalation =
    raw.escalation && typeof raw.escalation === 'object'
      ? (raw.escalation as SuperadminSupportTicket['escalation'])
      : escalatedTo
        ? { ...(fallback?.escalation ?? {}), isEscalated: true, escalatedTo }
        : fallback?.escalation;
  const resolution =
    raw.resolution && typeof raw.resolution === 'object'
      ? (raw.resolution as SuperadminSupportTicket['resolution'])
      : resolutionNotes
        ? { ...(fallback?.resolution ?? {}), notes: resolutionNotes }
        : fallback?.resolution;

  return {
    ...(fallback ?? {}),
    id: String(raw.id ?? fallback?.id ?? ''),
    subject: String(raw.subject ?? fallback?.subject ?? ''),
    tenant: String(raw.tenantName ?? raw.tenant ?? fallback?.tenant ?? 'Unknown Tenant'),
    priority: (raw.priority ?? fallback?.priority ?? 'Medium') as SuperadminSupportTicket['priority'],
    status: (raw.status ?? fallback?.status ?? 'Open') as SuperadminSupportTicket['status'],
    category: (raw.category ?? fallback?.category ?? 'Technical issue') as SuperadminSupportTicket['category'],
    assignee: String(raw.assignedTo ?? raw.assignee ?? fallback?.assignee ?? 'Unassigned'),
    slaBreach: typeof raw.slaBreach === 'boolean' ? raw.slaBreach : Boolean(fallback?.slaBreach),
    age,
    replies: typeof raw.replies === 'number' ? raw.replies : (fallback?.replies ?? 0),
    hasAttachment: typeof raw.hasAttachment === 'boolean' ? raw.hasAttachment : Boolean(fallback?.hasAttachment),
    desc: String(raw.desc ?? fallback?.desc ?? raw.subject ?? ''),
    ...(typeof raw.contact === 'string' ? { contact: raw.contact } : {}),
    ...(typeof raw.phone === 'string' ? { phone: raw.phone } : {}),
    ...(typeof raw.email === 'string' ? { email: raw.email } : {}),
    ...(Array.isArray(raw.messages) ? { messages: raw.messages as SuperadminSupportTicket['messages'] } : {}),
    ...(Array.isArray(raw.internalNotes) ? { internalNotes: raw.internalNotes as SuperadminSupportTicket['internalNotes'] } : {}),
    ...(Array.isArray(raw.attachmentsList) ? { attachmentsList: raw.attachmentsList as SuperadminSupportTicket['attachmentsList'] } : {}),
    ...(raw.timeLimitedAccess && typeof raw.timeLimitedAccess === 'object'
      ? { timeLimitedAccess: raw.timeLimitedAccess as SuperadminSupportTicket['timeLimitedAccess'] }
      : {}),
    escalation,
    resolution,
  };
}
