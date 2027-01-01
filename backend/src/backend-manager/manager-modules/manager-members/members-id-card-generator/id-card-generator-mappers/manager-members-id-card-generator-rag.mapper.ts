// RESPONSIBILITY: Envelope-preserving AI/RAG mapper stripping member, QR, and Wi-Fi PII (Rule 117).
// FLOW: QueryController -> manager-members-id-card-generator-rag.mapper.ts -> RAG response envelope

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerMembersIdCardGeneratorRagDocument {
  readonly id: string;
  readonly source: 'manager-members-id-card-generator';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'membername', 'member_name', 'name', 'studentname', 'student_name',
  'smartid', 'smart_id', 'membercode', 'member_code',
  'photourl', 'photo_url', 'photostoragekey', 'photo_storage_key',
  'qrpayload', 'qr_payload',
  'wifissid', 'wifi_ssid', 'wifipassword', 'wifi_password', 'wificonfigured', 'wifi_configured',
  'helpdeskphone', 'helpdesk_phone', 'emergencyphone', 'emergency_phone',
  'branch', 'branchid', 'branch_id', 'branchname', 'branch_name', 'brandname', 'brand_name',
  'libraryid', 'library_id', 'tenantid', 'tenant_id', 'college',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
]);

function deepScrubIdCardRag(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((entry) => deepScrubIdCardRag(entry, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = deepScrubIdCardRag(scrubRagPayload(v), depth + 1);
    }
  }
  return out;
}

export function mapManagerMembersIdCardGeneratorToRag(
  item: unknown,
  index = 0,
): ManagerMembersIdCardGeneratorRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = deepScrubIdCardRag(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-members-id-card-generator-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.cardNumber === 'string' && rec.cardNumber.trim()) ||
    (typeof rec.templateCode === 'string' && rec.templateCode.trim()) ||
    (typeof rec.status === 'string' && rec.status.trim()) ||
    id);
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
