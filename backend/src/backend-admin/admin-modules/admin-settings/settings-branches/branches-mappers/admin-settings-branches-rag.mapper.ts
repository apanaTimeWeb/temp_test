// RESPONSIBILITY: AI/RAG structured projection mapper for admin-settings-branches (Rule 117).
// FLOW: AdminSettingsBranchesQueryController -> admin-settings-branches-rag.mapper.ts -> mapped output

export interface AdminSettingsBranchesRagDocument {
  readonly id: string;
  readonly source: 'admin-settings-branches';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'supportPhone', 'supportEmail', 'address', 'managerName', 'manager', 'wifiPassword', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapAdminSettingsBranchesToRag(item: unknown, index = 0): AdminSettingsBranchesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-settings-branches-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-settings-branches',
    title,
    summary: 'admin-settings-branches record ' + title,
    metadata,
  };
}

export function mapAdminSettingsBranchesListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminSettingsBranchesToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminSettingsBranchesToRag(item, idx))
      : mapAdminSettingsBranchesToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminSettingsBranchesToRag(payload, 0);
}
