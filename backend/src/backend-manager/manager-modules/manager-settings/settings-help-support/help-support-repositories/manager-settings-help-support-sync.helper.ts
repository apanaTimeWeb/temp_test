// RESPONSIBILITY: Local canonical priority/category normalization and fail-closed public reply filtering for manager-settings-help-support.
// FLOW: ManagerSettingsHelpSupportRepository -> manager-settings-help-support-sync.helper.ts

import type {
  ManagerSupportMessageRole,
  ManagerSupportTicketDomain,
  ManagerSupportTicketMessage,
} from '@/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-domain/manager-settings-help-support.domain.js';

const PUBLIC_ROLES = new Set<string>([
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

export function mapManagerPriorityToSuperadmin(priority: string): 'Low' | 'Medium' | 'High' | 'Urgent' {
  const upper = priority.trim().toUpperCase();
  if (upper === 'URGENT' || upper === 'CRITICAL') return 'Urgent';
  if (upper === 'HIGH') return 'High';
  if (upper === 'LOW') return 'Low';
  return 'Medium';
}

export function normalizeManagerCategoryForSuperadmin(raw: string): string {
  const clean = raw.trim();
  const key = clean.toLowerCase();
  const map: Record<string, string> = {
    technical: 'Technical issue', 'technical issue': 'Technical issue', tech: 'Technical issue',
    billing: 'Billing issue', 'billing issue': 'Billing issue', finance: 'Billing issue',
    bug: 'Bug report', 'bug report': 'Bug report', feature: 'Feature request', 'feature request': 'Feature request',
    security: 'Security complaint', 'security complaint': 'Security complaint',
    account: 'Account access issue', 'account access': 'Account access issue', 'account access issue': 'Account access issue',
    '': 'Other', other: 'Other', general: 'Other', support: 'Other',
  };
  return map[key] ?? clean;
}

export function sanitizeManagerTicketRow(row: ManagerSupportTicketDomain): ManagerSupportTicketDomain {
  const raw = (row as ManagerSupportTicketDomain & { messages?: unknown }).messages;
  const parsed = typeof raw === 'string'
    ? (() => { try { return JSON.parse(raw) as unknown; } catch { return []; } })()
    : raw;
  const messages: ManagerSupportTicketMessage[] = [];
  if (Array.isArray(parsed)) {
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const msg = entry as Record<string, unknown>;
      let isInternal = false;
      for (const key of ['isInternalNote', 'is_internal_note', 'internal'] as const) {
        const flag = readSafeOwnValue(msg, key);
        if (!flag.ok) { isInternal = true; break; }
        if (!(flag.value === undefined || flag.value === false || (typeof flag.value === 'string' && flag.value.toLowerCase() === 'false'))) {
          isInternal = true;
          break;
        }
      }
      if (isInternal) continue;
      const roleDesc = readSafeOwnValue(msg, 'role');
      const senderRoleDesc = readSafeOwnValue(msg, 'senderRole');
      if (!roleDesc.ok || !senderRoleDesc.ok) continue;
      const role = String(roleDesc.value ?? senderRoleDesc.value ?? '').trim().toLowerCase();
      if (!PUBLIC_ROLES.has(role)) continue;
      const textDesc = readSafeOwnValue(msg, 'text');
      if (!textDesc.ok) continue;
      const text = String(textDesc.value ?? '').trim();
      if (!text) continue;
      messages.push({
        id: String(msg.id ?? ''),
        sender: String(msg.sender ?? 'Support Team').trim() || 'Support Team',
        role: role as ManagerSupportMessageRole,
        timestamp: String(msg.timestamp ?? ''),
        text,
      });
    }
  }
  return { ...row, messages, resolutionNotes: row.resolutionNotes ?? null };
}
