// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-communication-notification-center (Rule 117).
// FLOW: QueryController -> manager-communication-notification-center-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerCommunicationNotificationCenterRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-notification-center';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'parentphone', 'parent_phone', 'parentemail', 'parent_email',
  'recipient', 'recipientphone', 'recipient_phone', 'recipientemail', 'recipient_email',
  'title', 'name', 'message', 'body', 'notes', 'actionlink', 'action_link',
  'membercode', 'member_code', 'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name',
  'memberid', 'member_id', 'userid', 'user_id', 'actorid', 'actor_id', 'devicetoken', 'device_token',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

const redactInlinePii = (text: string): string => redactRagInlinePii(text);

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

export function mapManagerCommunicationNotificationCenterToRag(
  item: unknown,
  index = 0,
): ManagerCommunicationNotificationCenterRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-communication-notification-center-${String(index)}`);
  const rawTitle = redactInlinePii(
    (typeof rec.category === 'string' && rec.category.trim()) ||
    (typeof rec.templateKey === 'string' && rec.templateKey.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id,
  );
  return {
    id,
    source: 'manager-communication-notification-center',
    title: rawTitle,
    summary: `manager-communication-notification-center record ${rawTitle}`,
    metadata,
  };
}

export function mapManagerCommunicationNotificationCenterListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerCommunicationNotificationCenterToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerCommunicationNotificationCenterToRag(item, idx))
      : mapManagerCommunicationNotificationCenterToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerCommunicationNotificationCenterToRag(payload, 0);
}
