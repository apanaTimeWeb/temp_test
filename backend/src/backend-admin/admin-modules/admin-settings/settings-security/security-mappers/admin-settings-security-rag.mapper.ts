// RESPONSIBILITY: AI/RAG structured projection mapper for admin-settings-security (Rule 117).
// FLOW: AdminSettingsSecurityQueryController -> admin-settings-security-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminSettingsSecurityRagDocument {
  readonly id: string;
  readonly source: 'admin-settings-security';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'useremail', 'user_email', 'actoremail', 'actor_email',
  'username', 'user_name', 'displayname', 'display_name', 'name',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'userid', 'user_id', 'actorid', 'actor_id', 'sessionid', 'session_id',
  'useragent', 'user_agent', 'phone', 'mobile', 'account', 'notes', 'details',
  'reason', 'ipaddress', 'ip_address', 'ipallowlist', 'ip_allowlist',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'oldvalue', 'old_value', 'newvalue', 'new_value',
]);
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?:\+?\d[\d\s-]{8,14}\d)/g;

function redactRagString(value: string): string {
  return value.replace(EMAIL_RE, '[REDACTED_EMAIL]').replace(PHONE_RE, '[REDACTED_PHONE]');
}

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v, 5, PII_KEYS_LOWER), depth + 1);
    }
  }
  return out;
}

export function mapAdminSettingsSecurityToRag(item: unknown, index = 0): AdminSettingsSecurityRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-settings-security-${String(index)}`);
  const rawTitle =
    (typeof rec.actionTitle === 'string' && rec.actionTitle) ||
    (typeof rec.operation === 'string' && rec.operation) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  const title =
    redactRagInlinePii(redactRagString(rawTitle));
  return {
    id,
    source: 'admin-settings-security',
    title,
    summary: `admin-settings-security record ${title}`,
    metadata,
  };
}

export function mapAdminSettingsSecurityListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminSettingsSecurityToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminSettingsSecurityToRag(item, idx))
      : mapAdminSettingsSecurityToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminSettingsSecurityToRag(payload, 0);
}
