// RESPONSIBILITY: PII-free AI/RAG structured projection mapper for manager-settings-help-support (Rule 117).
// FLOW: ManagerSettingsHelpSupportQueryController -> manager-settings-help-support-rag.mapper.ts -> envelope output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerSettingsHelpSupportRagDocument {
  readonly id: string;
  readonly source: 'manager-settings-help-support';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const REDACTED_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryId', 'library_id',
]);

export function mapManagerSettingsHelpSupportToRag(item: unknown, index = 0): ManagerSettingsHelpSupportRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!REDACTED_KEYS.has(k) && !isCanonicalRagPiiKey(k)) metadata[k] = scrubRagPayload(v);
  }
  const id = typeof rec.id === 'string' ? rec.id : `manager-settings-help-support-${String(index)}`;
  const title =
    (typeof rec.subject === 'string' && rec.subject) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.ticketCode === 'string' && rec.ticketCode) ||
    (typeof rec.name === 'string' && rec.name) ||
    id;
  return {
    id,
    source: 'manager-settings-help-support',
    title,
    summary: `manager-settings-help-support record ${title}`,
    metadata,
  };
}

export function mapManagerSettingsHelpSupportListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerSettingsHelpSupportToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerSettingsHelpSupportToRag(item, idx))
      : mapManagerSettingsHelpSupportToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerSettingsHelpSupportToRag(payload, 0);
}
