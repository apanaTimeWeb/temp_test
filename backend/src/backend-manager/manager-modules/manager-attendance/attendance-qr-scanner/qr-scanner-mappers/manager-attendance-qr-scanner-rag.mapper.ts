// RESPONSIBILITY: AI/RAG structured projection mapper for manager-attendance-qr-scanner (Rule 117).
// FLOW: ManagerAttendanceQrScannerCommandController | ManagerAttendanceQrScannerQueryController -> manager-attendance-qr-scanner-rag.mapper.ts -> mapped output

export interface ManagerAttendanceQrScannerRagDocument {
  readonly id: string;
  readonly source: 'manager-attendance-qr-scanner';
  readonly title: string;
  readonly summary: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

const PII_KEYS = new Set([
  'email', 'phone', 'mobile', 'password', 'passwordHash', 'token', 'secret', 'otp', 'aadhaar', 'pan',
]);

export function mapManagerAttendanceQrScannerToRag(item: unknown, index = 0): ManagerAttendanceQrScannerRagDocument {
  const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
  const metadata: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (!PII_KEYS.has(k)) metadata[k] = v;
  }
  const id = typeof rec.id === 'string' ? rec.id : 'manager-attendance-qr-scanner-' + String(index);
  const title =
    (typeof rec.name === 'string' && rec.name) ||
    (typeof rec.title === 'string' && rec.title) ||
    (typeof rec.code === 'string' && rec.code) ||
    id;
  return {
    id,
    source: 'manager-attendance-qr-scanner',
    title,
    summary: 'manager-attendance-qr-scanner record ' + title,
    metadata,
  };
}

export function mapManagerAttendanceQrScannerListToRag(payload: unknown): unknown {
  if (Array.isArray(payload)) {
    return payload.map((item, idx) => mapManagerAttendanceQrScannerToRag(item, idx));
  }
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const envelope = payload as { data?: unknown; [key: string]: unknown };
    const mapped = Array.isArray(envelope.data)
      ? envelope.data.map((item, idx) => mapManagerAttendanceQrScannerToRag(item, idx))
      : mapManagerAttendanceQrScannerToRag(envelope.data, 0);
    return { ...envelope, format: 'rag', data: mapped };
  }
  return mapManagerAttendanceQrScannerToRag(payload, 0);
}
