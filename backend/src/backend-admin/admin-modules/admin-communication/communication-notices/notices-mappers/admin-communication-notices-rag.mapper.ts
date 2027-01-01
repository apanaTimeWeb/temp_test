// RESPONSIBILITY: AI/RAG structured projection mapper for admin-communication-notices (Rule 117).
// FLOW: AdminCommunicationNoticesCommandController | AdminCommunicationNoticesQueryController -> admin-communication-notices-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminCommunicationNoticesRagDocument {
  readonly id: string;
  readonly source: 'admin-communication-notices';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'createdby', 'created_by', 'updatedby', 'updated_by', 'actorid', 'actor_id', 'userid', 'user_id', 'authorname',
  'phone_number', 'mobile_number', 'password_hash', 'full_name', 'actor_name', 'memberid', 'member_id',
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

export function mapAdminCommunicationNoticesToRag(item: unknown, index = 0): AdminCommunicationNoticesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-communication-notices-' + String(index));
  const rawTitle =
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  const title = redactInlinePii(rawTitle);
  return {
    id,
    source: 'admin-communication-notices',
    title,
    summary: 'admin-communication-notices record ' + title,
    metadata,
  };
}

export function mapAdminCommunicationNoticesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminCommunicationNoticesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminCommunicationNoticesToRag(item, idx))
      : mapAdminCommunicationNoticesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminCommunicationNoticesToRag(payload, 0);
}
