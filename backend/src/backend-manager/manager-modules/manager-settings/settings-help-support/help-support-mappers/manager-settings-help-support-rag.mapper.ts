// RESPONSIBILITY: PII-free AI/RAG structured projection mapper for manager-settings-help-support (Rule 117).
// FLOW: ManagerSettingsHelpSupportQueryController -> manager-settings-help-support-rag.mapper.ts -> envelope output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerSettingsHelpSupportRagDocument {
  readonly id: string;
  readonly source: 'manager-settings-help-support';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'contactemail', 'contact_email', 'useremail', 'user_email', 'actoremail', 'actor_email',
  'phone', 'mobile', 'phonenumber', 'mobilenumber', 'contactphone', 'contact_phone',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'userid', 'user_id', 'memberid', 'member_id', 'assigneeid', 'assignee_id',
  'createdbyuserid', 'created_by_user_id', 'createdbyname', 'created_by_name',
  'superadminticketid', 'superadmin_ticket_id', 'attachmentstoragekey', 'attachment_storage_key',
  'messages', 'description', 'body', 'notes', 'internalnotes', 'internal_notes', 'resolutionnotes', 'resolution_notes', 'attachments',
  'ipaddress', 'ip_address',
]);

const redactInlinePii = (text: string): string => redactRagInlinePii(text);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return undefined;
  if (typeof value === 'string') return redactInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapManagerSettingsHelpSupportToRag(item: unknown, index = 0): ManagerSettingsHelpSupportRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-settings-help-support-${String(index)}`);
  const title = redactInlinePii(
    (typeof rec.subject === 'string' && rec.subject) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.ticketCode === 'string' && rec.ticketCode) ||
    (typeof rec.name === 'string' && rec.name) ||
    id,
  );
  return {
    id,
    source: 'manager-settings-help-support',
    title,
    summary: `manager-settings-help-support record ${title}`,
    metadata,
  };
}

export function mapManagerSettingsHelpSupportListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerSettingsHelpSupportToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerSettingsHelpSupportToRag(item, idx))
      : mapManagerSettingsHelpSupportToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerSettingsHelpSupportToRag(payload, 0);
}
