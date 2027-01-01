// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII and preserving envelope (Rule 117).
// FLOW: QueryController -> manager-finance-payment-promises-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerFinancePaymentPromisesRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-payment-promises';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'name', 'studentname', 'student_name',
  'smartid', 'smart_id', 'membercode', 'member_code', 'memberid', 'member_id',
  'notes', 'remark', 'remarks', 'reason', 'txnid', 'txn_id', 'receivedby', 'received_by',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

function deepScrubPaymentPromisesRag(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => deepScrubPaymentPromisesRag(entry, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = deepScrubPaymentPromisesRag(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapManagerFinancePaymentPromisesToRag(
  item: unknown,
  index = 0,
): ManagerFinancePaymentPromisesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubPaymentPromisesRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-finance-payment-promises-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.status === 'string' && rec.status.trim()) ||
    (typeof rec.expectedDate === 'string' && rec.expectedDate.trim()) ||
    id);
  return {
    id,
    source: 'manager-finance-payment-promises',
    title,
    summary: `manager-finance-payment-promises record ${title}`,
    metadata,
  };
}

export function mapManagerFinancePaymentPromisesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinancePaymentPromisesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinancePaymentPromisesToRag(item, idx))
      : mapManagerFinancePaymentPromisesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinancePaymentPromisesToRag(payload, 0);
}
