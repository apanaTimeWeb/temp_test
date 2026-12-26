// RESPONSIBILITY: AI/RAG structured projection mapper for admin-settings-branches (Rule 117).
// FLOW: AdminSettingsBranchesQueryController -> admin-settings-branches-rag.mapper.ts -> mapped output

export interface AdminSettingsBranchesRagDocument {
  readonly id: string;
  readonly source: 'admin-settings-branches';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'mobile', 'supportphone', 'support_phone', 'supportemail', 'support_email',
  'address', 'managername', 'manager_name', 'manager', 'wifipassword', 'wifi_password',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id', 'managerid', 'manager_id', 'userid', 'user_id',
]);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 4 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase())) out[k] = scrubRagValue(v, depth + 1);
  }
  return out;
}

export function mapAdminSettingsBranchesToRag(item: unknown, index = 0): AdminSettingsBranchesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = typeof rec.id === 'string' && rec.id ? rec.id : 'admin-settings-branches-' + String(index);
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
