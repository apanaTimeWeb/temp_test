// RESPONSIBILITY: AI/RAG structured projection mapper for admin-staff-directory (Rule 117).
// FLOW: AdminStaffDirectoryCommandController | AdminStaffDirectoryQueryController -> admin-staff-directory-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminStaffDirectoryRagDocument {
  readonly id: string;
  readonly source: 'admin-staff-directory';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'contactemail', 'contact_email', 'useremail', 'user_email', 'actoremail', 'actor_email',
  'phone', 'phonenumber', 'phone_number', 'mobile', 'mobilenumber', 'mobile_number', 'contactphone', 'contact_phone',
  'username', 'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'staffcode', 'staff_code',
  'bankdetails', 'bank_details', 'accountnomasked', 'ifsc', 'ipaddress', 'ip_address',
  'name', 'fullname', 'full_name', 'managername', 'manager_name', 'staffname', 'staff_name', 'actorname', 'actor_name',
  'basesalaryminor', 'base_salary_minor', 'salaryminor', 'salary_minor', 'monthlysalary',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'userid', 'user_id', 'actorid', 'actor_id', 'staffid', 'staff_id', 'managerid', 'manager_id',
  'authuserid', 'auth_user_id', 'masteruserid', 'master_user_id',
]);

function scrubRagValue(value: unknown, depth = 0): unknown {
  if (depth > 5) return undefined;
  if (typeof value === 'string') return redactRagInlinePii(value);
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => scrubRagValue(v, depth + 1));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (!PII_KEYS_LOWER.has(k.toLowerCase()) && !isCanonicalRagPiiKey(k)) {
      out[k] = scrubRagValue(scrubRagPayload(v, 5, PII_KEYS_LOWER), depth + 1);
    }
  }
  return out;
}

export function mapAdminStaffDirectoryToRag(item: unknown, index = 0): AdminStaffDirectoryRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-staff-directory-' + String(index));
  const title =
    redactRagInlinePii((typeof rec.role === 'string' && rec.role) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  return {
    id,
    source: 'admin-staff-directory',
    title,
    summary: 'admin-staff-directory record ' + title,
    metadata,
  };
}

export function mapAdminStaffDirectoryListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminStaffDirectoryToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminStaffDirectoryToRag(item, idx))
      : mapAdminStaffDirectoryToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminStaffDirectoryToRag(payload, 0);
}
