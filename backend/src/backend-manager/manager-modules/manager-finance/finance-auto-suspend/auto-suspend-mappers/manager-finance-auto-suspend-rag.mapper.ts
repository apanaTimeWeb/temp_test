// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-finance-auto-suspend (Rule 117).
// FLOW: QueryController -> manager-finance-auto-suspend-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerFinanceAutoSuspendRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-auto-suspend';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'studentname', 'student_name', 'smartid', 'smart_id',
  'membercode', 'member_code', 'name', 'title', 'reason', 'suspensionreason', 'suspension_reason',
  'notes', 'remarks', 'seatcode', 'seat_code', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'memberid', 'member_id', 'libraryid', 'library_id', 'tenantid', 'tenant_id',
  'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

function deepScrubAutoSuspendRag(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(deepScrubAutoSuspendRag);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (PII_KEYS_LOWER.has(k.toLowerCase()) || isCanonicalRagPiiKey(k)) continue;
      out[k] = deepScrubAutoSuspendRag(scrubRagPayload(v));
    }
    return out;
  }
  return value;
}

export function mapManagerFinanceAutoSuspendToRag(
  item: unknown,
  index = 0,
): ManagerFinanceAutoSuspendRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubAutoSuspendRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-finance-auto-suspend-${String(index)}`);
  const rawTitle = redactRagInlinePii((typeof rec.status === 'string' && rec.status.trim()) ||
    id);
  return {
    id,
    source: 'manager-finance-auto-suspend',
    title: rawTitle,
    summary: `manager-finance-auto-suspend record ${rawTitle}`,
    metadata,
  };
}

export function mapManagerFinanceAutoSuspendListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinanceAutoSuspendToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const data = envelope.data as { items?: unknown[]; [key: string]: unknown } | unknown[];
    const items = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : [data];
    const mapped = items.map((item, idx) => mapManagerFinanceAutoSuspendToRag(item, idx));
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinanceAutoSuspendToRag(payload, 0);
}
