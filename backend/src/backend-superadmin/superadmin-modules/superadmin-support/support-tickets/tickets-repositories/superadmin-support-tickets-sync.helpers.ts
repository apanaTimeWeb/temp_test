// RESPONSIBILITY: Pure two-way sync mapping, dynamic SLA math, and fail-closed public message filtering for support-tickets.
// FLOW: Repository & Service -> superadmin-support-tickets-sync.helpers.ts

import { SUPERADMIN_SUPPORT_TICKET_SLA_HOURS } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-constants/superadmin-support-tickets-constants.js';
import type { SupportTicketPriority, SupportTicketStatus } from '@/backend-superadmin/superadmin-modules/superadmin-support/support-tickets/tickets-types/superadmin-support-tickets-record.types.js';

export const SLA_BREACH_EXPR_SQL = `(status IN ('Open', 'In-Progress', 'Escalated', 'Reopened') AND ((priority = 'Urgent' AND created_at < NOW() - INTERVAL '4 hours') OR (priority = 'High' AND created_at < NOW() - INTERVAL '24 hours') OR (priority = 'Medium' AND created_at < NOW() - INTERVAL '48 hours') OR (priority = 'Low' AND created_at < NOW() - INTERVAL '72 hours')))`;
export interface TenantSyncedMessage {
  id: string;
  sender: string;
  role: 'tenant_admin' | 'library_admin' | 'manager' | 'branch_manager' | 'admin' | 'superadmin' | 'support_agent' | 'system';
  timestamp: string;
  text: string;
}

const ALLOWED_ROLES = new Set([
  'tenant_admin',
  'library_admin',
  'manager',
  'branch_manager',
  'admin',
  'superadmin',
  'support_agent',
  'system',
]);

function readSafeOwnValue(obj: Record<string, unknown>, key: string): { ok: true; value: unknown } | { ok: false } {
  const desc = Object.getOwnPropertyDescriptor(obj, key);
  if (!desc) return { ok: true, value: undefined };
  if (!('value' in desc)) return { ok: false };
  return { ok: true, value: desc.value };
}

function isExplicitlyPublicNoteFlag(msg: Record<string, unknown>): boolean {
  for (const key of ['isInternalNote', 'is_internal_note', 'internal'] as const) {
    const flag = readSafeOwnValue(msg, key);
    if (!flag.ok) return false;
    const isPublic = flag.value === undefined || flag.value === false || (typeof flag.value === 'string' && flag.value.toLowerCase() === 'false');
    if (!isPublic) return false;
  }
  return true;
}

export function mapSaStatusToAdminEnum(status: SupportTicketStatus): 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' {
  if (status === 'Resolved') return 'RESOLVED';
  if (status === 'Closed') return 'CLOSED';
  return status === 'In-Progress' || status === 'Escalated' ? 'IN_PROGRESS' : 'OPEN';
}

export function mapSaPriorityToAdminEnum(priority: SupportTicketPriority): 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT' {
  return priority === 'Urgent' ? 'URGENT' : priority === 'High' ? 'HIGH' : priority === 'Low' ? 'LOW' : 'MEDIUM';
}

export function normalizeSupportCategory(raw: string): string {
  const clean = raw.trim();
  const key = clean.toLowerCase();
  const map: Record<string, string> = {
    technical: 'Technical issue', 'technical issue': 'Technical issue', tech: 'Technical issue',
    billing: 'Billing issue', 'billing issue': 'Billing issue', finance: 'Billing issue',
    'branch creation request': 'Branch creation request', 'plan upgrade request': 'Plan upgrade request',
    account: 'Account access issue', 'account access': 'Account access issue', 'account access issue': 'Account access issue',
    'data correction request': 'Data correction request', feature: 'Feature request', 'feature request': 'Feature request',
    bug: 'Bug report', 'bug report': 'Bug report', security: 'Security complaint', 'security complaint': 'Security complaint',
    '': 'Other', other: 'Other', general: 'Other', support: 'Other',
  };
  return map[key] ?? clean;
}

/** Fail-closed filter: excludes getters, non-false internalNote flags, unknown roles, and blank text. */
export function buildTenantSyncedMessages(rawMessages: unknown): TenantSyncedMessage[] {
  if (!Array.isArray(rawMessages)) return [];
  const safe: TenantSyncedMessage[] = [];
  for (const entry of rawMessages) {
    if (!entry || typeof entry !== 'object') continue;
    const msg = entry as Record<string, unknown>;
    if (!isExplicitlyPublicNoteFlag(msg)) continue;
    const roleDesc = readSafeOwnValue(msg, 'role');
    const senderRoleDesc = readSafeOwnValue(msg, 'senderRole');
    if (!roleDesc.ok || !senderRoleDesc.ok) continue;
    const roleRaw = String(roleDesc.value ?? senderRoleDesc.value ?? '').trim().toLowerCase();
    if (!ALLOWED_ROLES.has(roleRaw)) continue;
    const textDesc = readSafeOwnValue(msg, 'text');
    if (!textDesc.ok) continue;
    const text = String(textDesc.value ?? '').trim();
    if (!text) continue;
    safe.push({
      id: String(msg.id ?? ''),
      sender: String(msg.sender ?? 'Support Team').trim() || 'Support Team',
      role: roleRaw as TenantSyncedMessage['role'],
      timestamp: String(msg.timestamp ?? new Date().toISOString()),
      text,
    });
  }
  return safe;
}

export function countSupportReplies(messages: ReadonlyArray<TenantSyncedMessage>): number {
  return messages.filter((m) => m.role === 'support_agent' || m.role === 'superadmin' || m.role === 'system').length;
}

export function getSlaTargetHours(priority: SupportTicketPriority): number {
  return SUPERADMIN_SUPPORT_TICKET_SLA_HOURS[priority] ?? SUPERADMIN_SUPPORT_TICKET_SLA_HOURS.Medium;
}

/** Computes real average first support-agent reply duration (minutes) across parseable ISO timestamps. */
export function computeSupportAvgFirstResponseMinutes(rows: ReadonlyArray<{ created_at: Date | string; messages: unknown }>): number | null {
  const durations: number[] = [];
  for (const row of rows) {
    const createdMs = row.created_at instanceof Date ? row.created_at.getTime() : Date.parse(String(row.created_at));
    if (!Number.isFinite(createdMs)) continue;
    const list = typeof row.messages === 'string' ? (() => { try { return JSON.parse(row.messages) as unknown; } catch { return null; } })() : row.messages;
    if (!Array.isArray(list)) continue;
    let earliest = Number.POSITIVE_INFINITY;
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const msg = item as Record<string, unknown>;
      if (!isExplicitlyPublicNoteFlag(msg)) continue;
      const roleDesc = readSafeOwnValue(msg, 'role');
      const senderRoleDesc = readSafeOwnValue(msg, 'senderRole');
      if (!roleDesc.ok || !senderRoleDesc.ok || String(roleDesc.value ?? senderRoleDesc.value ?? '').trim().toLowerCase() !== 'support_agent') continue;
      const ts = Date.parse(String(msg.timestamp ?? ''));
      if (Number.isFinite(ts) && ts >= createdMs && ts < earliest) earliest = ts;
    }
    if (Number.isFinite(earliest)) durations.push((earliest - createdMs) / 60_000);
  }
  return durations.length === 0 ? null : Math.round(durations.reduce((s, v) => s + v, 0) / durations.length);
}
