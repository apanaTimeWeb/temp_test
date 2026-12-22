// RESPONSIBILITY: AI/RAG structured projection mapper with PII redaction for admin-finance-referrals (Rule 117).
// FLOW: AdminFinanceReferralsQueryController -> admin-finance-referrals-rag.mapper.ts -> RAG output

export interface AdminFinanceReferralsRagDocument {
  readonly id: string;
  readonly source: 'admin-finance-referrals';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email',
  'phone',
  'referrerPhone',
  'referrerEmail',
  'referrerCode',
  'referredMemberNames',
  'mobile',
  'contact',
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

export function mapAdminFinanceReferralsToRag(item: unknown, index = 0): AdminFinanceReferralsRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' && rec.id ? rec.id : `admin-finance-referrals-${String(index)}`;
  const title =
    (typeof rec.referrerName === 'string' && rec.referrerName) ||
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'admin-finance-referrals',
    title,
    summary: `admin-finance-referrals record ${title}`,
    metadata,
  };
}

export function mapAdminFinanceReferralsListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapAdminFinanceReferralsToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapAdminFinanceReferralsToRag(item, idx))
      : mapAdminFinanceReferralsToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapAdminFinanceReferralsToRag(payload, 0);
}
