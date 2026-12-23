// RESPONSIBILITY: Pure SQL filter, row mapping, JSON parsing, and parameter-binding helpers for support-tickets repository.
// FLOW: SuperadminSupportTicketsSearchRepository -> superadmin-support-tickets-search.helpers.ts

import type { SupportTicketRecord } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const TICKET_SELECT_COLUMNS =
  'id, library_id, tenant_name, category, priority, subject, description, contact, phone, email, status, assigned_to, escalated_to, escalation, resolution_notes, resolution, internal_notes, attachments_list, time_limited_access, messages, replies, has_attachment, sla_breach, created_at, updated_at';

export interface SupportTicketRow {
  readonly id: string; readonly library_id: string; readonly tenant_name: string; readonly category: string;
  readonly priority: SupportTicketRecord['priority']; readonly subject: string; readonly description: string | null;
  readonly contact: string | null; readonly phone: string | null; readonly email: string | null;
  readonly status: SupportTicketRecord['status']; readonly assigned_to: string; readonly escalated_to: string | null;
  readonly escalation: SupportTicketRecord['escalation'] | string | null; readonly resolution_notes: string | null;
  readonly resolution: SupportTicketRecord['resolution'] | string | null;
  readonly internal_notes: SupportTicketRecord['internalNotes'] | string | null;
  readonly attachments_list: SupportTicketRecord['attachmentsList'] | string | null;
  readonly time_limited_access: SupportTicketRecord['timeLimitedAccess'] | string | null;
  readonly messages: SupportTicketRecord['messages'] | string | null;
  readonly replies: number; readonly has_attachment: boolean; readonly sla_breach: boolean;
  readonly created_at: Date | string; readonly updated_at: Date | string;
}

export function parseTicketJson<T>(value: T | string | null | undefined): T | undefined {
  if (value == null) return undefined;
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value) as T; } catch { return undefined; }
}

export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export function mapTicketRow(row: SupportTicketRow): SupportTicketRecord {
  const escalation = parseTicketJson(row.escalation);
  const resolution = parseTicketJson(row.resolution);
  const internalNotes = parseTicketJson(row.internal_notes);
  const attachmentsList = parseTicketJson(row.attachments_list);
  const timeLimitedAccess = parseTicketJson(row.time_limited_access);
  const messages = parseTicketJson(row.messages);
  return {
    id: row.id, libraryId: row.library_id, tenantName: row.tenant_name, category: row.category,
    priority: row.priority, subject: row.subject,
    ...(row.description != null ? { desc: row.description } : {}),
    ...(row.contact != null ? { contact: row.contact } : {}),
    ...(row.phone != null ? { phone: row.phone } : {}),
    ...(row.email != null ? { email: row.email } : {}),
    status: row.status, assignedTo: row.assigned_to,
    ...(row.escalated_to != null ? { escalatedTo: row.escalated_to } : {}),
    ...(escalation !== undefined ? { escalation } : {}),
    ...(row.resolution_notes != null ? { resolutionNotes: row.resolution_notes } : {}),
    ...(resolution !== undefined ? { resolution } : {}),
    ...(internalNotes !== undefined ? { internalNotes } : {}),
    ...(attachmentsList !== undefined ? { attachmentsList } : {}),
    ...(timeLimitedAccess !== undefined ? { timeLimitedAccess } : {}),
    ...(messages !== undefined ? { messages } : {}),
    replies: Number(row.replies ?? 0), hasAttachment: Boolean(row.has_attachment), slaBreach: Boolean(row.sla_breach),
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

export function buildTicketFilterClause(query: { status?: string; priority?: string; category?: string; search?: string }): { whereClause: string; params: unknown[] } {
  const conditions: string[] = ['deleted_at IS NULL'];
  const params: unknown[] = [];
  for (const [col, val] of [['status', query.status], ['priority', query.priority], ['category', query.category]] as const) {
    const clean = val?.trim();
    if (clean && clean.toLowerCase() !== 'all') {
      params.push(clean);
      conditions.push(`LOWER(${col}) = LOWER($${params.length})`);
    }
  }
  const search = query.search?.trim();
  if (search) {
    params.push(`%${escapeLikePattern(search)}%`);
    const p = `$${params.length}`;
    conditions.push(`(id ILIKE ${p} ESCAPE '\\' OR subject ILIKE ${p} ESCAPE '\\' OR tenant_name ILIKE ${p} ESCAPE '\\' OR assigned_to ILIKE ${p} ESCAPE '\\' OR category ILIKE ${p} ESCAPE '\\')`);
  }
  return { whereClause: conditions.join(' AND '), params };
}

export function buildTicketWriteParams(record: SupportTicketRecord): unknown[] {
  return [
    record.id, record.libraryId, record.tenantName, record.category, record.priority,
    record.subject, record.desc ?? null, record.contact ?? null, record.phone ?? null, record.email ?? null,
    record.status, record.assignedTo, record.escalatedTo ?? null,
    record.escalation ? JSON.stringify(record.escalation) : null,
    record.resolutionNotes ?? null,
    record.resolution ? JSON.stringify(record.resolution) : null,
    record.internalNotes ? JSON.stringify(record.internalNotes) : null,
    record.attachmentsList ? JSON.stringify(record.attachmentsList) : null,
    record.timeLimitedAccess ? JSON.stringify(record.timeLimitedAccess) : null,
    record.messages ? JSON.stringify(record.messages) : null,
    Number(record.replies ?? 0), Boolean(record.hasAttachment), Boolean(record.slaBreach), record.createdAt,
  ];
}
