// RESPONSIBILITY: AI/RAG structured projection mapper for admin-staff-payroll (Rule 117).
// FLOW: AdminStaffPayrollCommandController | AdminStaffPayrollQueryController -> admin-staff-payroll-rag.mapper.ts -> mapped output

export interface AdminStaffPayrollRagDocument {
  readonly id: string;
  readonly source: 'admin-staff-payroll';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'password_hash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
  'bankDetails', 'bank_details', 'accountNoMasked', 'ifsc', 'transactionRef', 'transaction_ref', 'staffCode',
]);

export function mapAdminStaffPayrollToRag(item: unknown, index = 0): AdminStaffPayrollRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'admin-staff-payroll-' + String(index);
  const title =
    (typeof rec.staffName === 'string' && rec.staffName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.payrollMonth === 'string' && rec.payrollMonth) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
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
