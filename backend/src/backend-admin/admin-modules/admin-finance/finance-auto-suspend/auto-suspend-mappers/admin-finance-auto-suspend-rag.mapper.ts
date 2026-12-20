// RESPONSIBILITY: AI/RAG structured projection mapper with PII redaction for admin-finance-auto-suspend (Rule 117).
// FLOW: AdminFinanceAutoSuspendQueryController -> admin-finance-auto-suspend-rag.mapper.ts -> RAG output

export interface AdminFinanceAutoSuspendRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-auto-suspend';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'mobile',
  'contact',
  'memberCode',
  'member_code',
  'password',
  'passwordHash',
  'token',
  'secret',
  'apiKey',
  'otp',
  'aadhaar',
  'pan',
  'address',
  'bankAccount',
  'upiId',
  'cardNumber',
]);

export function mapAdminFinanceAutoSuspendToRag(item: unknown, index = 0): AdminFinanceAutoSuspendRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' && rec.id ? rec.id : `admin-finance-auto-suspend-${String(index)}`;
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.branchName === 'string' && rec.branchName) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-finance-auto-suspend',
    title,
    summary: `admin-finance-auto-suspend record ${title}`,
    metadata,
  };
}

export function mapAdminFinanceAutoSuspendListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminFinanceAutoSuspendToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminFinanceAutoSuspendToRag(item, idx))
      : mapAdminFinanceAutoSuspendToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminFinanceAutoSuspendToRag(payload, 0);
}
