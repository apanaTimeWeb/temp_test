// RESPONSIBILITY: AI/RAG structured projection mapper for manager-settings-branch-info (Rule 117).
// FLOW: ManagerSettingsBranchInfoCommandController | ManagerSettingsBranchInfoQueryController -> manager-settings-branch-info-rag.mapper.ts -> mapped output

export interface ManagerSettingsBranchInfoRagDocument {
  readonly id: string;
  readonly source: 'manager-settings-branch-info';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'supportEmail', 'phone', 'supportPhone', 'mobile', 'password', 'wifiPassword', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerSettingsBranchInfoToRag(item: unknown, index = 0): ManagerSettingsBranchInfoRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-settings-branch-info-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-settings-branch-info',
    title,
    summary: 'manager-settings-branch-info record ' + title,
    metadata,
  };
}

export function mapManagerSettingsBranchInfoListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerSettingsBranchInfoToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerSettingsBranchInfoToRag(item, idx))
      : mapManagerSettingsBranchInfoToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerSettingsBranchInfoToRag(payload, 0);
}
