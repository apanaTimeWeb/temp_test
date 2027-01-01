// RESPONSIBILITY: PII- and secret-free AI/RAG projection mapper for manager-settings-branch-info (Rule 117).
// FLOW: ManagerSettingsBranchInfoQueryController -> manager-settings-branch-info-rag.mapper.ts -> envelope-preserving output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface ManagerSettingsBranchInfoRagDocument {
  readonly id: string;
  readonly source: 'manager-settings-branch-info';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'id', 'name', 'branch', 'branchname', 'branch_name', 'libraryname', 'library_name',
  'email', 'supportemail', 'support_email', 'phone', 'supportphone', 'support_phone', 'mobile',
  'password', 'wifipassword', 'wifi_password', 'wifissid', 'wifi_ssid',
  'wifiinstructions', 'wifi_instructions', 'passwordhash', 'password_hash',
  'token', 'secret', 'otp', 'aadhaar', 'pan', 'address',
  'managername', 'manager_name', 'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
]);

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function redactInlinePii(text: string): string { return redactRagInlinePii(text); }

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

export function mapManagerSettingsBranchInfoToRag(item: unknown, index = 0): ManagerSettingsBranchInfoRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = `manager-settings-branch-info-${String(index)}`;
  const rawTitle =
    (typeof rec.branchCode === 'string' && rec.branchCode.trim()) ||
    (typeof rec.status === 'string' && `Branch Info (${rec.status})`) ||
    id;
  const title = redactInlinePii(rawTitle);
  return {
    id,
    source: 'manager-settings-branch-info',
    title,
    summary: `manager-settings-branch-info record ${title}`,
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
