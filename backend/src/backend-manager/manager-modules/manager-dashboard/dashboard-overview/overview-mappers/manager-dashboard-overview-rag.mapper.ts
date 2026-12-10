// RESPONSIBILITY: AI/RAG structured projection mapper for manager-dashboard-overview (Rule 117).
// FLOW: ManagerDashboardOverviewQueryController -> manager-dashboard-overview-rag.mapper.ts -> mapped output

export interface ManagerDashboardOverviewRagDocument {
  readonly id: string;
  readonly source: 'manager-dashboard-overview';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerDashboardOverviewToRag(item: unknown, index = 0): ManagerDashboardOverviewRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-dashboard-overview-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-dashboard-overview',
    title,
    summary: 'manager-dashboard-overview record ' + title,
    metadata,
  };
}

export function mapManagerDashboardOverviewListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerDashboardOverviewToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerDashboardOverviewToRag(item, idx))
      : mapManagerDashboardOverviewToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerDashboardOverviewToRag(payload, 0);
}
