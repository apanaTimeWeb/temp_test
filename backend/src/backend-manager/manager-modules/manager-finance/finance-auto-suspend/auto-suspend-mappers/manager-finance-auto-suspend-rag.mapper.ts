// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-finance-auto-suspend (Rule 117).
// FLOW: QueryController -> manager-finance-auto-suspend-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerFinanceAutoSuspendRagDocument {
  readonly id: string;
  readonly source: 'manager-finance-auto-suspend';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'studentName',
  'student_name',
  'smartId',
  'smart_id',
  'name',
  'title',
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

export function mapManagerFinanceAutoSuspendToRag(
  item: unknown,
  index = 0,
): ManagerFinanceAutoSuspendRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-finance-auto-suspend-${String(index)}`;
  const rawTitle =
    (typeof rec.reason === 'string' && rec.reason.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id;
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
