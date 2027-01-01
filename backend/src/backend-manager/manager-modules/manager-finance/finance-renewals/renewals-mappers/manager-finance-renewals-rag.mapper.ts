// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII and preserving envelope (Rule 117).
// FLOW: QueryController -> manager-finance-renewals-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerFinanceRenewalsRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-renewals';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'name', 'studentname', 'student_name',
  'smartid', 'smart_id', 'membercode', 'member_code', 'memberid', 'member_id',
  'remark', 'remarks', 'notes', 'txnid', 'txn_id', 'receivedby', 'received_by',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

function deepScrubRenewalsRag(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => deepScrubRenewalsRag(entry, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = deepScrubRenewalsRag(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapManagerFinanceRenewalsToRag(
  item: unknown,
  index = 0,
): ManagerFinanceRenewalsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubRenewalsRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-finance-renewals-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.planName === 'string' && rec.planName.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id);
  return {
    id,
    source: 'manager-finance-renewals',
    title,
    summary: `manager-finance-renewals record ${title}`,
    metadata,
  };
}

export function mapManagerFinanceRenewalsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinanceRenewalsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinanceRenewalsToRag(item, idx))
      : mapManagerFinanceRenewalsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinanceRenewalsToRag(payload, 0);
}
