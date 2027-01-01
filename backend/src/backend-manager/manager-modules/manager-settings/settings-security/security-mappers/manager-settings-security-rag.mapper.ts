// RESPONSIBILITY: Deeply redacted PII- and secret-free AI/RAG mapper for manager-settings-security (Rule 117).
// FLOW: ManagerSettingsSecurityQueryController -> manager-settings-security-rag.mapper.ts -> envelope output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerSettingsSecurityRagDocument {
  readonly id: string;
  readonly source: 'manager-settings-security';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const REDACTED_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'secretKey', 'secretRef',
  'qrPayload', 'backupCodes', 'ip', 'ipAddress', 'otp', 'aadhaar', 'pan', 'libraryId', 'library_id',
  'profile', 'twoFactor', 'activeSessions', 'loginHistory', 'managerName',
]);

function scrubValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((entry) => scrubValue(entry));
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!REDACTED_KEYS.has(k) && !isCanonicalRagPiiKey(k)) out[k] = scrubRagPayload(scrubValue(v));
    }
    return out;
  }
  return value;
}

export function mapManagerSettingsSecurityToRag(item: unknown, index = 0): ManagerSettingsSecurityRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, `manager-settings-security-${String(index)}`);
  const title = redactRagInlinePii((typeof rec.actionTitle === 'string' && rec.actionTitle) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    'security-overview');
  return {
    id,
    source: 'manager-settings-security',
    title,
    summary: `manager-settings-security record ${title}`,
    metadata,
  };
}

export function mapManagerSettingsSecurityListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerSettingsSecurityToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerSettingsSecurityToRag(item, idx))
      : mapManagerSettingsSecurityToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerSettingsSecurityToRag(payload, 0);
}
