// RESPONSIBILITY: Envelope-preserving AI/RAG mapper stripping member, QR, and Wi-Fi PII (Rule 117).
// FLOW: QueryController -> manager-members-id-card-generator-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerMembersIdCardGeneratorRagDocument {
  readonly id: string;
  readonly source: 'manager-members-id-card-generator';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'memberName', 'name', 'studentName', 'smartId',
  'qrPayload', 'qr_payload', 'wifiSsid', 'wifiPassword', 'helpdeskPhone', 'emergencyPhone',
  'libraryId', 'library_id', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

export function mapManagerMembersIdCardGeneratorToRag(
  item: unknown,
  index = 0,
): ManagerMembersIdCardGeneratorRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' && rec.id.trim()
    ? rec.id
    : `manager-members-id-card-generator-${String(index)}`;
  const title =
    (typeof rec.cardNumber === 'string' && rec.cardNumber.trim()) ||
    (typeof rec.templateCode === 'string' && rec.templateCode.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id;
  return {
    id,
    source: 'manager-members-id-card-generator',
    title,
    summary: `manager-members-id-card-generator record ${title}`,
    metadata,
  };
}

export function mapManagerMembersIdCardGeneratorListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerMembersIdCardGeneratorToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerMembersIdCardGeneratorToRag(item, idx))
      : mapManagerMembersIdCardGeneratorToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerMembersIdCardGeneratorToRag(payload, 0);
}
