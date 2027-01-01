// RESPONSIBILITY: AI/RAG structured projection mapper stripping all PII and preserving envelope (Rule 117).
// FLOW: QueryController -> manager-finance-trust-scores-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerFinanceTrustScoresRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-trust-scores';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'name',
  'studentName',
  'smartId',
  'memberId',
  'member_id',
  'branchId',
  'branch_id',
  'libraryId',
  'library_id',
  'password',
  'passwordHash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
  'address',
]);

export function mapManagerFinanceTrustScoresToRag(
  item: unknown,
  index = 0,
): ManagerFinanceTrustScoresRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v, 5, new Set(Array.from(PII_KEYS, (x) => x.toLowerCase())));
  }
  const id = sanitizeRagId(rec.id, `manager-finance-trust-scores-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.badge === 'string' && rec.badge.trim()) ||
    (typeof rec.shift === 'string' && rec.shift.trim()) ||
    id);
  return {
    id,
    source: 'manager-finance-trust-scores',
    title,
    summary: `manager-finance-trust-scores record ${title}`,
    metadata,
  };
}

export function mapManagerFinanceTrustScoresListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerFinanceTrustScoresToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerFinanceTrustScoresToRag(item, idx))
      : mapManagerFinanceTrustScoresToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerFinanceTrustScoresToRag(payload, 0);
}
