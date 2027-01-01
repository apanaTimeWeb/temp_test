// RESPONSIBILITY: AI/RAG structured projection mapper for admin-settings-branches (Rule 117).
// FLOW: AdminSettingsBranchesQueryController -> admin-settings-branches-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminSettingsBranchesRagDocument {
  readonly id: string;
  readonly source: 'admin-settings-branches';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'id', 'name', 'branch', 'branchname', 'branch_name', 'libraryname', 'library_name',
  'email', 'phone', 'mobile', 'supportphone', 'support_phone', 'supportemail', 'support_email',
  'address', 'managername', 'manager_name', 'manager', 'wifipassword', 'wifi_password', 'wifissid', 'wifi_ssid',
  'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id', 'managerid', 'manager_id', 'userid', 'user_id',
]);

const ISO_DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}(?:[T\s]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;

function redactInlinePii(text: string): string {
  if (ISO_DATE_ONLY_RE.test(text.trim())) return text;
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
    .replace(/(?<!\d)(?:\+?\d[\d\s()]{7,}\d|\+\d{1,3}[-\s]?\d{3,5}[-\s]?\d{4,6}|\d{3}-\d{3}-\d{4})(?!\d)/g, '[REDACTED_PHONE]');
}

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

export function mapAdminSettingsBranchesToRag(item: unknown, index = 0): AdminSettingsBranchesRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = `admin-settings-branches-${String(index)}`;
  const rawTitle =
    (typeof rec.code === 'string' && rec.code.trim()) ||
    (typeof rec.branchCode === 'string' && rec.branchCode.trim()) ||
    (typeof rec.status === 'string' && `Branch (${rec.status})`) ||
    id;
  const title = redactInlinePii(rawTitle);
  return {
    id,
    source: 'admin-settings-branches',
    title,
    summary: `admin-settings-branches record ${title}`,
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
