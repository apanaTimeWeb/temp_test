// RESPONSIBILITY: AI/RAG structured projection mapper for admin-members-coupons (Rule 117).
// FLOW: AdminMembersCouponsCommandController | AdminMembersCouponsQueryController -> admin-members-coupons-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminMembersCouponsRagDocument {
  readonly id: string;
  readonly source: 'admin-members-coupons';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'studentphone', 'studentemail', 'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'tenantid', 'tenant_id', 'branchid', 'branch_id', 'branchname', 'branch_name',
]);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (Array.isArray(value)) return value.map((item) => scrubRagValue(item, depth + 1));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!PII_KEYS.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
        out[k] = scrubRagValue(scrubRagPayload(v, 5, PII_KEYS), depth + 1);
      }
    }
    return out;
  }
  return value;
}

export function mapAdminMembersCouponsToRag(item: unknown, index = 0): AdminMembersCouponsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-members-coupons-' + String(index));
  const title =
    redactRagInlinePii((typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  return {
    id,
    source: 'admin-members-coupons',
    title,
    summary: 'admin-members-coupons record ' + title,
    metadata,
  };
}

export function mapAdminMembersCouponsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminMembersCouponsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminMembersCouponsToRag(item, idx))
      : mapAdminMembersCouponsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminMembersCouponsToRag(payload, 0);
}
