// RESPONSIBILITY: Phone masking, safe error mapping, and formula-safe masked CSV export for WhatsApp logs.

import { MANAGER_WHATSAPP_LOGS_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/constants/ManagerCommunicationWhatsappLogsConstants';
import type {
  ManagerWhatsappLogsErrorKey,
  WaLog,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

export function maskManagerWhatsappLogsPhone(phone: string | null | undefined): string {
  const raw = (phone ?? '').trim();
  if (!raw) return '—';
  const existingMask = /^(?:\+?\d{1,3}[\s-]*)?(\d{2,4})[\s*•xX]+(\d{2,4})$/i.exec(raw);
  if (existingMask) return `${existingMask[1]}••••${existingMask[2]}`;
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '—';
  const local = digits.slice(-10);
  if (local.length < 4) return '••••';
  return `${local.slice(0, 2)}••••${local.slice(-2)}`;
}

export class WhatsappLogsRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly safeMessage?: string;

  constructor(statusCode: number, errorCode: string, safeMessage?: string) {
    super(errorCode);
    this.name = 'WhatsappLogsRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.safeMessage = safeMessage;
  }
}

const WA_LOGS_ERROR_CODE_MAP: Readonly<Record<string, ManagerWhatsappLogsErrorKey>> = {
  INVALID_RESPONSE_SCHEMA: 'INVALID_RESPONSE_SCHEMA',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  'MANAGER.WA_LOGS.FORBIDDEN': 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  'MANAGER.WA_LOGS.NOT_FOUND': 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  'MANAGER.WA_LOGS.CONFLICT': 'CONFLICT',
  'MANAGER.WA_LOGS.MANUAL_WEB_RESEND_BLOCKED': 'MANUAL_WEB_RESEND_BLOCKED',
  'IDEMPOTENCY.KEY_CONFLICT': 'CONFLICT',
  'IDEMPOTENCY.REQUEST_IN_PROGRESS': 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  'MANAGER.WA_LOGS.DATABASE_UNAVAILABLE': 'SERVER_ERROR',
  'MANAGER.WA_LOGS.TRANSACTION_FAILED': 'SERVER_ERROR',
};

export function resolveWhatsappLogsErrorKey(
  error: unknown,
  fallback: ManagerWhatsappLogsErrorKey = 'LOAD_FAILED',
): ManagerWhatsappLogsErrorKey {
  const errObj = error as { statusCode?: unknown; errorCode?: unknown } | null | undefined;
  const statusCode = error instanceof WhatsappLogsRequestError ? error.statusCode : typeof errObj?.statusCode === 'number' ? errObj.statusCode : undefined;
  const code = (error instanceof WhatsappLogsRequestError ? error.errorCode : typeof errObj?.errorCode === 'string' ? errObj.errorCode : '').toUpperCase();
  if (code && code in WA_LOGS_ERROR_CODE_MAP) return WA_LOGS_ERROR_CODE_MAP[code];
  const S = MANAGER_WHATSAPP_LOGS_HTTP_STATUS;
  if (statusCode === S.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (statusCode === S.FORBIDDEN) return 'FORBIDDEN';
  if (statusCode === S.NOT_FOUND) return 'NOT_FOUND';
  if (statusCode === S.CONFLICT) return 'CONFLICT';
  if (statusCode === S.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (typeof statusCode === 'number' && statusCode >= S.INTERNAL_SERVER_ERROR) return 'SERVER_ERROR';
  return fallback;
}

export function resolveWhatsappLogsErrorMessage(
  error: unknown,
  tErrors: (key: ManagerWhatsappLogsErrorKey) => string,
  fallback: ManagerWhatsappLogsErrorKey = 'LOAD_FAILED',
): string {
  const key = resolveWhatsappLogsErrorKey(error, fallback);
  const localizedFallback = tErrors(key);
  if (!(error instanceof WhatsappLogsRequestError)) return localizedFallback;
  const code = error.errorCode.toUpperCase();
  if (
    code === 'INVALID_RESPONSE_SCHEMA' ||
    code === 'NETWORK_ERROR' ||
    code === 'TIMEOUT' ||
    code === 'MANAGER.WA_LOGS.DATABASE_UNAVAILABLE' ||
    code === 'MANAGER.WA_LOGS.TRANSACTION_FAILED' ||
    error.statusCode === MANAGER_WHATSAPP_LOGS_HTTP_STATUS.UNAUTHORIZED ||
    error.statusCode < MANAGER_WHATSAPP_LOGS_HTTP_STATUS.BAD_REQUEST ||
    error.statusCode >= MANAGER_WHATSAPP_LOGS_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return localizedFallback;
  }
  return resolveSafeApiErrorMessage(error.safeMessage, error.statusCode, localizedFallback);
}

export function formatWhatsappLogsLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function escapeWhatsappLogsCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const safeText = /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

export function exportWhatsappLogsToCsv(logs: WaLog[]): void {
  const headers = ['ID', 'Date Time', 'Phone', 'Student', 'Dispatch Mode', 'Type', 'Status', 'Error', 'Message']
    .map(escapeWhatsappLogsCsvCell)
    .join(',');
  const rows = logs
    .map((l) =>
      [
        l.id,
        l.dateTime,
        maskManagerWhatsappLogsPhone(l.phone),
        l.student,
        l.channelType || 'Unknown',
        l.type,
        l.status,
        l.error || '',
        l.message,
      ]
        .map(escapeWhatsappLogsCsvCell)
        .join(','),
    )
    .join('\r\n');
  const blob = new Blob([`\uFEFF${headers}\r\n${rows}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `whatsapp_logs_${formatWhatsappLogsLocalIsoDate(new Date())}.csv`;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
