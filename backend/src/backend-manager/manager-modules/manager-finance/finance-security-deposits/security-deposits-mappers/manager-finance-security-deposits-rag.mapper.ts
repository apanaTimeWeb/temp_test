// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII and preserving envelope (Rule 117).
// FLOW: QueryController -> manager-finance-security-deposits-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerFinanceSecurityDepositsRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-security-deposits';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'name', 'studentname', 'student_name', 'smartid', 'smart_id',
  'memberid', 'member_id', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'libraryid', 'library_id', 'tenantid', 'tenant_id', 'collectedby', 'collected_by',
  'seatcode', 'seat_code', 'deductionreason', 'deduction_reason', 'notes',
  'transactionref', 'transaction_ref', 'transactionutr', 'transaction_utr', 'utr',
  'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

function deepScrubManagerDepositsRag(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(deepScrubManagerDepositsRag);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (PII_KEYS_LOWER.has(k.toLowerCase()) || isCanonicalRagPiiKey(k)) continue;
      out[k] = deepScrubManagerDepositsRag(scrubRagPayload(v));
    }
    return out;
  }
  return value;
}

export function mapManagerFinanceSecurityDepositsToRag(
  item: unknown,
  index = 0,
): ManagerFinanceSecurityDepositsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubManagerDepositsRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-finance-security-deposits-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.status === 'string' && rec.status.trim()) ||
    id);
  return {
    id,
    source: 'manager-finance-security-deposits',
    title,
    summary: `manager-finance-security-deposits record ${title}`,
    metadata,
  };
}

export function mapManagerFinanceSecurityDepositsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinanceSecurityDepositsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinanceSecurityDepositsToRag(item, idx))
      : mapManagerFinanceSecurityDepositsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinanceSecurityDepositsToRag(payload, 0);
}
