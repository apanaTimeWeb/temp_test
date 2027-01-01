// RESPONSIBILITY: AI/RAG structured projection mapper for admin-staff-payroll (Rule 117).
// FLOW: AdminStaffPayrollCommandController | AdminStaffPayrollQueryController -> admin-staff-payroll-rag.mapper.ts -> mapped output

import { isCanonicalRagPiiKey, redactRagInlinePii, sanitizeRagId, scrubRagPayload } from '@/core/utils/rag-pii.utils.js';

export interface AdminStaffPayrollRagDocument {
  readonly id: string;
  readonly source: 'admin-staff-payroll';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS_LOWER = new Set([
  'email', 'phone', 'phone_number', 'staffphone', 'staff_phone', 'mobile', 'mobile_number', 'password', 'passwordhash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'bankdetails', 'bank_details', 'bankname', 'bank_name', 'accountnomasked', 'account_no_masked', 'ifsc', 'upiid', 'upi_id', 'transactionref', 'transaction_ref',
  'staffcode', 'staff_code', 'staffname', 'staff_name', 'name', 'fullname', 'full_name', 'actorname', 'actor_name',
  'libraryid', 'library_id', 'branchid', 'branch_id', 'branchname', 'branch_name', 'tenantid', 'tenant_id',
  'staffid', 'staff_id', 'userid', 'user_id', 'actorid', 'actor_id', 'createdby', 'created_by', 'disbursedby', 'disbursed_by',
  'basesalaryminor', 'base_salary_minor', 'netsalaryminor', 'net_salary_minor', 'netamountminor', 'net_amount_minor',
  'grosssalaryminor', 'gross_salary_minor', 'grossamountminor', 'gross_amount_minor',
  'allowancesminor', 'allowances_minor', 'bonusminor', 'bonus_minor', 'deductionsminor', 'deductions_minor',
  'advancesminor', 'advances_minor', 'advancesalarydeductionminor', 'advance_salary_deduction_minor',
  'suggestedlopminor', 'suggested_lop_minor', 'notes', 'remarks',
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

export function mapAdminStaffPayrollToRag(item: unknown, index = 0): AdminStaffPayrollRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata = scrubRagValue(rec) as Record<string, unknown>;
  const id = sanitizeRagId(rec.id, 'admin-staff-payroll-' + String(index));
  const title =
    redactRagInlinePii((typeof rec.title === 'string' && rec.title) ||
    (typeof rec.payrollMonth === 'string' && rec.payrollMonth) ||
    (typeof rec.code === 'string' && rec.code) ||
    id);
  return {
    id,
    source: 'admin-staff-payroll',
    title,
    summary: 'admin-staff-payroll record ' + title,
    metadata,
  };
}

export function mapAdminStaffPayrollListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminStaffPayrollToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminStaffPayrollToRag(item, idx))
      : mapAdminStaffPayrollToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminStaffPayrollToRag(payload, 0);
}
