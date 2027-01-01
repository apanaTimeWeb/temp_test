// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-finance-collect-fee (Rule 117).
// FLOW: QueryController -> manager-finance-collect-fee-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerFinanceCollectFeeRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-collect-fee';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'id', 'email', 'phone', 'mobile', 'name', 'studentname', 'student_name',
  'membername', 'member_name', 'smartid', 'smart_id', 'membercode', 'member_code',
  'branch', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'libraryid', 'library_id', 'libraryname', 'library_name', 'tenantid', 'tenant_id',
  'memberid', 'member_id', 'userid', 'user_id', 'staffid', 'staff_id',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function redactInlinePii(text: string): string { return redactRagInlinePii(text); }

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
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

export function mapManagerFinanceCollectFeeToRag(
  item: unknown,
  index = 0,
): ManagerFinanceCollectFeeRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = `manager-finance-collect-fee-${String(index)}`;
  const rawTitle = redactInlinePii(
    (typeof rec.planName === 'string' && rec.planName.trim()) ||
    (typeof rec.feeStatus === 'string' && rec.feeStatus.trim()) ||
    id,
  );
  return {
    id,
    source: 'manager-finance-collect-fee',
    title: rawTitle,
    summary: `manager-finance-collect-fee record ${rawTitle}`,
    metadata,
  };
}

export function mapManagerFinanceCollectFeeListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinanceCollectFeeToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinanceCollectFeeToRag(item, idx))
      : mapManagerFinanceCollectFeeToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinanceCollectFeeToRag(payload, 0);
}
