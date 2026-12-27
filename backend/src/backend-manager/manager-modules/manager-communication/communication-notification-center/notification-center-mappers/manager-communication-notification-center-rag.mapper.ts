// RESPONSIBILITY: AI/RAG structured projection mapper stripping PII for manager-communication-notification-center (Rule 117).
// FLOW: QueryController -> manager-communication-notification-center-rag.mapper.ts -> envelope-preserving RAG response

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerCommunicationNotificationCenterRagDocument {
  readonly id: string;
  readonly source: 'manager-communication-notification-center';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'parentPhone',
  'parent_phone',
  'parentEmail',
  'parent_email',
  'recipient',
  'title',
  'name',
  'memberCode',
  'member_code',
  'libraryId',
  'library_id',
  'branchId',
  'branch_id',
  'memberId',
  'member_id',
  'userId',
  'user_id',
  'actorId',
  'recipientPhone',
  'recipientEmail',
  'deviceToken',
  'password',
  'passwordHash',
  'password_hash',
  'token',
  'secret',
  'otp',
  'aadhaar',
  'pan',
  'address',
]);

export function mapManagerCommunicationNotificationCenterToRag(
  item: unknown,
  index = 0,
): ManagerCommunicationNotificationCenterRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-communication-notification-center-${String(index)}`;
  const rawTitle =
    (typeof rec.category === 'string' && rec.category.trim()) ||
    (typeof rec.templateKey === 'string' && rec.templateKey.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id;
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
