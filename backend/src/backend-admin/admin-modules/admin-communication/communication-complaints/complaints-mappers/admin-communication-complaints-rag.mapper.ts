// RESPONSIBILITY: AI/RAG structured projection mapper with strict PII & anonymous redaction (Rule 117).
// FLOW: AdminCommunicationComplaintsQueryController -> admin-communication-complaints-rag.mapper.ts -> RAG output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminCommunicationComplaintsRagDocument {
  readonly id: string;
  readonly source: 'admin-communication-complaints';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'studentname', 'studentphone', 'memberid', 'resolvedby', 'student_name', 'student_phone', 'member_id', 'resolved_by',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id', 'userid', 'user_id', 'actorid', 'actor_id',
  'name', 'student', 'description', 'resolvednote', 'resolved_note', 'notes',
  'phone_number', 'mobile_number', 'password_hash', 'full_name', 'actor_name',
]);

const redactInlinePii = (text: string): string =>
  redactRagInlinePii(text);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return undefined;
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

export function mapAdminCommunicationComplaintsToRag(item: unknown, index = 0): AdminCommunicationComplaintsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `admin-communication-complaints-${String(index)}`);
  const rawTitle =
    (typeof rec.subject === 'string' && rec.subject) ||
    (typeof rec.title === 'string' && rec.title) ||
    id;
  const title = redactInlinePii(rawTitle);
  return {
    id,
    source: 'admin-communication-complaints',
    title,
    summary: `admin-communication-complaints record ${title}`,
    metadata,
  };
}

export function mapAdminCommunicationComplaintsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminCommunicationComplaintsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminCommunicationComplaintsToRag(item, idx))
      : mapAdminCommunicationComplaintsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminCommunicationComplaintsToRag(payload, 0);
}
