// RESPONSIBILITY: Pure DTO-to-UI mapping helpers for admin settings_support tickets (keeps hook <= 150L).
import { displayValue } from '@/lib/display_value';

export type SupportTicketPriority = 'low' | 'medium' | 'high' | 'critical';
export type SupportTicketLifecycleStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export type SupportTicketMessageRole =
  | 'tenant_admin'
  | 'library_admin'
  | 'manager'
  | 'branch_manager'
  | 'admin'
  | 'superadmin'
  | 'support_agent'
  | 'system';

const ALLOWED_PUBLIC_ROLES = new Set<SupportTicketMessageRole>([
  'tenant_admin',
  'library_admin',
  'manager',
  'branch_manager',
  'admin',
  'superadmin',
  'support_agent',
  'system',
]);

export interface LiveSupportTicketMessage {
  id: string;
  sender: string;
  role: SupportTicketMessageRole;
  timestamp: string;
  text: string;
}

export interface LiveSupportTicketItem {
  id: string;
  ticketCode: string;
  subject: string;
  description: string;
  category: string;
  priority: SupportTicketPriority;
  status: 'open' | 'resolved';
  rawStatus: SupportTicketLifecycleStatus;
  replies: number;
  superadminTicketId: string | null;
  messages: LiveSupportTicketMessage[];
  resolutionNotes: string | null;
  attachmentName: string | null;
  attachmentMime: string | null;
  attachmentSizeBytes: number | null;
  createdByUserId: string | null;
  createdByName: string | null;
  createdByRole: string | null;
  date: string;
}

function normalizePriority(raw: unknown): SupportTicketPriority {
  const p = String(raw ?? 'MEDIUM').toUpperCase();
  return p === 'URGENT' || p === 'CRITICAL' ? 'critical' : p === 'HIGH' ? 'high' : p === 'LOW' ? 'low' : 'medium';
}

function normalizeRawStatus(raw: unknown): SupportTicketLifecycleStatus {
  const s = String(raw ?? 'OPEN').toUpperCase();
  return s === 'IN_PROGRESS' || s === 'RESOLVED' || s === 'CLOSED' ? s : 'OPEN';
}

function mapPublicMessages(raw: unknown): LiveSupportTicketMessage[] {
  if (!Array.isArray(raw)) return [];
  const out: LiveSupportTicketMessage[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const msg = entry as Record<string, unknown>;
    const isInternal = msg.isInternalNote;
    if (isInternal !== undefined && isInternal !== false && String(isInternal).toLowerCase() !== 'false') continue;
    const role = String(msg.role ?? '').trim().toLowerCase() as SupportTicketMessageRole;
    if (!ALLOWED_PUBLIC_ROLES.has(role)) continue;
    const text = String(msg.text ?? '').trim();
    if (!text) continue;
    out.push({
      id: String(msg.id ?? `${role}-${out.length}`),
      sender: String(msg.sender ?? 'Support Team'),
      role,
      timestamp: String(msg.timestamp ?? ''),
      text,
    });
  }
  return out;
}

export function mapAdminSupportTicketDto(raw: Record<string, unknown>): LiveSupportTicketItem {
  const rawStatus = normalizeRawStatus(raw.status);
  return {
    id: String(raw.id ?? ''),
    ticketCode: typeof raw.ticketCode === 'string' && raw.ticketCode.trim() ? raw.ticketCode.trim() : '',
    subject: displayValue(raw.subject),
    description: typeof raw.description === 'string' ? raw.description : '',
    category: displayValue(raw.category),
    priority: normalizePriority(raw.priority),
    status: rawStatus === 'RESOLVED' || rawStatus === 'CLOSED' ? 'resolved' : 'open',
    rawStatus,
    replies: Number(raw.repliesCount ?? raw.replies ?? 0),
    superadminTicketId: typeof raw.superadminTicketId === 'string' ? raw.superadminTicketId : null,
    messages: mapPublicMessages(raw.messages),
    resolutionNotes: typeof raw.resolutionNotes === 'string' && raw.resolutionNotes.trim() ? raw.resolutionNotes.trim() : null,
    attachmentName: typeof raw.attachmentName === 'string' && raw.attachmentName.trim() ? raw.attachmentName.trim() : null,
    attachmentMime: typeof raw.attachmentMime === 'string' && raw.attachmentMime.trim() ? raw.attachmentMime.trim() : null,
    attachmentSizeBytes: typeof raw.attachmentSizeBytes === 'number' ? raw.attachmentSizeBytes : null,
    createdByUserId: typeof raw.createdByUserId === 'string' && raw.createdByUserId.trim() ? raw.createdByUserId.trim() : null,
    createdByName: typeof raw.createdByName === 'string' && raw.createdByName.trim() ? raw.createdByName.trim() : null,
    createdByRole: typeof raw.createdByRole === 'string' && raw.createdByRole.trim() ? raw.createdByRole.trim() : null,
    date: displayValue(String(raw.createdAt ?? '').slice(0, 10)),
  };
}

export function mapAdminSupportTicketList(data: unknown): LiveSupportTicketItem[] {
  const rows = Array.isArray(data)
    ? data
    : data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)
      ? (data as { items: unknown[] }).items
      : [];
  return rows.map((raw) => mapAdminSupportTicketDto((raw ?? {}) as Record<string, unknown>));
}
