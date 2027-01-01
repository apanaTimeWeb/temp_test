// RESPONSIBILITY: AI/RAG structured projection mapper for admin-communication-notification-center (Rule 117).
// FLOW: AdminCommunicationNotificationCenterCommandController | AdminCommunicationNotificationCenterQueryController -> admin-communication-notification-center-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminCommunicationNotificationCenterRagDocument {
  readonly id: string;
  readonly source: 'admin-communication-notification-center';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordhash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'userid', 'user_id', 'actorid', 'actor_id', 'memberid', 'member_id', 'staffid', 'staff_id',
  'message', 'body', 'notes', 'actionlink', 'action_link',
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

export function mapAdminCommunicationNotificationCenterToRag(item: unknown, index = 0): AdminCommunicationNotificationCenterRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-communication-notification-center-' + String(index));
  const rawTitle =
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  const title = redactInlinePii(rawTitle);
  return {
    id,
    source: 'admin-communication-notification-center',
    title,
    summary: 'admin-communication-notification-center record ' + title,
    metadata,
  };
}

export function mapAdminCommunicationNotificationCenterListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminCommunicationNotificationCenterToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminCommunicationNotificationCenterToRag(item, idx))
      : mapAdminCommunicationNotificationCenterToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminCommunicationNotificationCenterToRag(payload, 0);
}
