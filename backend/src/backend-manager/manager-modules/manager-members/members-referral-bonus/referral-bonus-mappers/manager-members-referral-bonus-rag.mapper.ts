// RESPONSIBILITY: Envelope-preserving AI/RAG mapper stripping referrer/referred PII (Rule 117).
// FLOW: QueryController -> manager-members-referral-bonus-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerMembersReferralBonusRagDocument {
  readonly id: string;
  readonly source: 'manager-members-referral-bonus';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'referrer', 'referred', 'name', 'studentName', 'smartId',
  'libraryId', 'library_id', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

export function mapManagerMembersReferralBonusToRag(
  item: unknown,
  index = 0,
): ManagerMembersReferralBonusRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-members-referral-bonus-${String(index)}`;
  const title =
    (typeof rec.status === 'string' && rec.status.trim()) ||
    (typeof rec.method === 'string' && rec.method.trim()) ||
    id;
  return {
    id,
    source: 'manager-members-referral-bonus',
    title,
    summary: `manager-members-referral-bonus record ${title}`,
    metadata,
  };
}

export function mapManagerMembersReferralBonusListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersReferralBonusToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersReferralBonusToRag(item, idx))
      : mapManagerMembersReferralBonusToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersReferralBonusToRag(payload, 0);
}
