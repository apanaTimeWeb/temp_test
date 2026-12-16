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

export function buildSupportTicketTransitionPayload(updated: SuperadminSupportTicket): Record<string, unknown> {
  return {
    status: updated.status,
    priority: updated.priority,
    assignedTo: updated.assignee,
    ...(updated.escalation?.escalatedTo ? { escalatedTo: updated.escalation.escalatedTo } : {}),
    ...(updated.escalation ? { escalation: updated.escalation } : {}),
    ...(updated.resolution?.notes ? { resolutionNotes: updated.resolution.notes } : {}),
    ...(updated.resolution ? { resolution: updated.resolution } : {}),
    ...(updated.messages ? { messages: updated.messages, replies: updated.messages.length } : {}),
    ...(updated.internalNotes ? { internalNotes: updated.internalNotes } : {}),
    ...(updated.attachmentsList
      ? { attachmentsList: updated.attachmentsList, hasAttachment: updated.attachmentsList.length > 0 }
      : {}),
    ...(updated.timeLimitedAccess ? { timeLimitedAccess: updated.timeLimitedAccess } : {}),
  };
}

export function buildSupportTicketCreatePayload(newTicket: SuperadminSupportTicket): Record<string, unknown> {
  return {
    libraryId: newTicket.tenant.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'lib-default',
    tenantName: newTicket.tenant.trim(),
    category: newTicket.category,
    priority: newTicket.priority,
    subject: newTicket.subject.trim(),
    ...(newTicket.desc?.trim() ? { desc: newTicket.desc.trim() } : {}),
    ...(newTicket.contact?.trim() ? { contact: newTicket.contact.trim() } : {}),
    ...(newTicket.phone?.trim() ? { phone: newTicket.phone.trim() } : {}),
    ...(newTicket.email?.trim() ? { email: newTicket.email.trim() } : {}),
    ...(newTicket.messages && newTicket.messages.length > 0 ? { messages: newTicket.messages } : {}),
  };
}
