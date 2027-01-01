// RESPONSIBILITY: AI/RAG structured projection mapper for admin-staff-attendance (Rule 117).
// FLOW: AdminStaffAttendanceCommandController | AdminStaffAttendanceQueryController -> admin-staff-attendance-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminStaffAttendanceRagDocument {
  readonly id: string;
  readonly source: 'admin-staff-attendance';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'contactemail', 'contact_email', 'useremail', 'user_email', 'actoremail', 'actor_email',
  'phone', 'mobile', 'phonenumber', 'phone_number', 'mobilenumber', 'mobile_number', 'contactphone', 'contact_phone',
  'ipaddress', 'ip_address', 'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'staffname', 'staff_name', 'name', 'fullname', 'full_name', 'actorname', 'actor_name', 'managername', 'manager_name',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'tenantid', 'tenant_id',
  'staffid', 'staff_id', 'staffcode', 'staff_code', 'employeecode', 'employee_code', 'userid', 'user_id', 'actorid', 'actor_id', 'approvedby', 'approved_by',
  'regularizationnote', 'regularization_note', 'reason', 'notes', 'remarks',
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

export function mapAdminStaffAttendanceToRag(item: unknown, index = 0): AdminStaffAttendanceRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-staff-attendance-' + String(index));
  const title =
    redactRagInlinePii((typeof rec.title === 'string' && rec.title) ||
    (typeof rec.attendanceDate === 'string' && rec.attendanceDate) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  return {
    id,
    source: 'admin-staff-attendance',
    title,
    summary: 'admin-staff-attendance record ' + title,
    metadata,
  };
}

export function mapAdminStaffAttendanceListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminStaffAttendanceToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminStaffAttendanceToRag(item, idx))
      : mapAdminStaffAttendanceToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminStaffAttendanceToRag(payload, 0);
}
