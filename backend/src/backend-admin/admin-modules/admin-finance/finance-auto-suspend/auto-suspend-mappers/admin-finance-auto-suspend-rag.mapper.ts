// RESPONSIBILITY: AI/RAG structured projection mapper with PII redaction for admin-finance-auto-suspend (Rule 117).
// FLOW: AdminFinanceAutoSuspendQueryController -> admin-finance-auto-suspend-rag.mapper.ts -> RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminFinanceAutoSuspendRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-auto-suspend';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'contact', 'name', 'fullname', 'studentname', 'membername', 'actorname',
  'membercode', 'member_code', 'smartid', 'smart_id',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'memberid', 'member_id', 'userid', 'user_id', 'actorid', 'actor_id', 'createdby', 'created_by',
  'password', 'passwordhash', 'password_hash', 'token', 'accesstoken', 'refreshtoken',
  'secret', 'apikey', 'api_key', 'otp', 'aadhaar', 'pan', 'address',
  'bankaccount', 'bankaccountnumber', 'upiid', 'cardnumber', 'notes', 'reason', 'remarks',
  'phone_number', 'mobile_number', 'full_name', 'actor_name',
  'branchname', 'branch_name', 'suspensionreason', 'suspension_reason', 'seatcode', 'seat_code',
]);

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

export function mapAdminFinanceAutoSuspendToRag(item: unknown, index = 0): AdminFinanceAutoSuspendRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-finance-auto-suspend-${String(index)}`);
  const title =
    redactRagInlinePii((typeof rec.status === 'string' && `Auto-suspend ${rec.status}`) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  return {
    id,
    source: 'admin-finance-auto-suspend',
    title,
    summary: `admin-finance-auto-suspend record ${title}`,
    metadata,
  };
}

export function mapAdminFinanceAutoSuspendListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminFinanceAutoSuspendToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminFinanceAutoSuspendToRag(item, idx))
      : mapAdminFinanceAutoSuspendToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminFinanceAutoSuspendToRag(payload, 0);
}
