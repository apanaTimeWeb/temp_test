import { SUPERADMIN_SUPPORT_TICKET_SLA_HOURS } from '@/app/frontend_superadmin/superadmin_support/support_tickets/constants/SuperadminSupportTicketsOverviewConstants';
import type { SuperadminSupportTicket } from '@/app/frontend_superadmin/superadmin_support/support_tickets/types/SuperadminSupportTicketsOverviewTypes';

export function formatFirstResponseDuration(minutes: number | null | undefined): string {
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 0) return '—';
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded}m`;
  const hours = Math.floor(rounded / 60);
  const rem = rounded % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

export function formatAccessLeaseRemaining(expiresAt?: string): { expired: boolean; label: string } {
  if (!expiresAt) return { expired: true, label: 'Expired' };
  const ms = Date.parse(expiresAt);
  if (!Number.isFinite(ms)) return { expired: false, label: expiresAt };
  const diffMin = Math.ceil((ms - Date.now()) / 60_000);
  if (diffMin <= 0) return { expired: true, label: 'Expired' };
  return { expired: false, label: diffMin < 60 ? `${diffMin}m left` : `${Math.floor(diffMin / 60)}h${diffMin % 60 ? ` ${diffMin % 60}m` : ''} left` };
}

function computeSlaDisplay(
  priority: SuperadminSupportTicket['priority'],
  status: SuperadminSupportTicket['status'],
  createdAt?: string,
): { slaTargetHours: number; slaRemaining: string } {
  const slaTargetHours = SUPERADMIN_SUPPORT_TICKET_SLA_HOURS[priority] ?? SUPERADMIN_SUPPORT_TICKET_SLA_HOURS.Medium;
  if (status === 'Resolved' || status === 'Closed') return { slaTargetHours, slaRemaining: 'Closed' };
  const createdMs = createdAt ? Date.parse(createdAt) : Number.NaN;
  if (!Number.isFinite(createdMs)) return { slaTargetHours, slaRemaining: `${slaTargetHours}h target` };
  const diffMin = Math.round((createdMs + slaTargetHours * 3_600_000 - Date.now()) / 60_000);
  if (diffMin <= 0) return { slaTargetHours, slaRemaining: `Overdue by ${Math.max(1, Math.round(Math.abs(diffMin) / 60))}h` };
  const hrs = Math.floor(diffMin / 60);
  return { slaTargetHours, slaRemaining: hrs > 0 ? `${hrs}h ${diffMin % 60}m remaining` : `${diffMin % 60}m remaining` };
}

export function mapBackendTicketToUi(
  raw: Record<string, unknown>,
  fallback?: Partial<SuperadminSupportTicket>,
): SuperadminSupportTicket {
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : undefined;
  const age = typeof raw.age === 'string' ? raw.age : createdAt ? new Date(createdAt).toLocaleDateString() : (fallback?.age ?? 'Just now');
  const priority = (raw.priority ?? fallback?.priority ?? 'Medium') as SuperadminSupportTicket['priority'];
  const status = (raw.status ?? fallback?.status ?? 'Open') as SuperadminSupportTicket['status'];
  const { slaTargetHours, slaRemaining } = computeSlaDisplay(priority, status, createdAt);
  const escalatedTo = raw.escalatedTo as SuperadminSupportTicket['escalation'] extends infer E ? (E extends { escalatedTo?: infer T } ? T : never) : never;
  const resolutionNotes = typeof raw.resolutionNotes === 'string' ? raw.resolutionNotes : undefined;
  const escalation = raw.escalation && typeof raw.escalation === 'object'
    ? (raw.escalation as SuperadminSupportTicket['escalation'])
    : escalatedTo ? { ...(fallback?.escalation ?? {}), isEscalated: true, escalatedTo } : fallback?.escalation;
  const resolution = raw.resolution && typeof raw.resolution === 'object'
    ? (raw.resolution as SuperadminSupportTicket['resolution'])
    : resolutionNotes ? { ...(fallback?.resolution ?? {}), notes: resolutionNotes } : fallback?.resolution;

  return {
    ...(fallback ?? {}),
    id: String(raw.id ?? fallback?.id ?? ''),
    ...(typeof raw.libraryId === 'string' && raw.libraryId.trim() ? { libraryId: raw.libraryId.trim() } : fallback?.libraryId ? { libraryId: fallback.libraryId } : {}),
    subject: String(raw.subject ?? fallback?.subject ?? ''),
    tenant: String(raw.tenantName ?? raw.tenant ?? fallback?.tenant ?? 'Unknown Tenant'),
    priority,
    status,
    category: (raw.category ?? fallback?.category ?? 'Technical issue') as SuperadminSupportTicket['category'],
    assignee: String(raw.assignedTo ?? raw.assignee ?? fallback?.assignee ?? 'Unassigned'),
    slaBreach: typeof raw.slaBreach === 'boolean' ? raw.slaBreach : Boolean(fallback?.slaBreach),
    slaTargetHours,
    slaRemaining,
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
    ...(raw.timeLimitedAccess && typeof raw.timeLimitedAccess === 'object' ? { timeLimitedAccess: raw.timeLimitedAccess as SuperadminSupportTicket['timeLimitedAccess'] } : {}),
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
    ...(updated.attachmentsList ? { attachmentsList: updated.attachmentsList, hasAttachment: updated.attachmentsList.length > 0 } : {}),
    ...(updated.timeLimitedAccess ? { timeLimitedAccess: updated.timeLimitedAccess } : {}),
  };
}

export function buildSupportTicketCreatePayload(newTicket: SuperadminSupportTicket): Record<string, unknown> {
  return {
    libraryId: newTicket.libraryId?.trim() ?? '',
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
