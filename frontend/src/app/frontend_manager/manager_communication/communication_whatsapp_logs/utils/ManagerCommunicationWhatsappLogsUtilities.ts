// RESPONSIBILITY: Phone masking, safe error mapping, and formula-safe masked CSV export for WhatsApp logs.

import { MANAGER_WHATSAPP_LOGS_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/constants/ManagerCommunicationWhatsappLogsConstants';
import type {
  ManagerWhatsappLogsErrorKey,
  WaLog,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/types/ManagerCommunicationWhatsappLogsComponentTypes';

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

  constructor(statusCode: number, errorCode: string) {
    super(errorCode);
    this.name = 'WhatsappLogsRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export function resolveWhatsappLogsErrorKey(
  error: unknown,
  fallback: ManagerWhatsappLogsErrorKey = 'LOAD_FAILED',
): ManagerWhatsappLogsErrorKey {
  const statusCode =
    error instanceof WhatsappLogsRequestError
      ? error.statusCode
      : typeof (error as { statusCode?: unknown })?.statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : undefined;
  const code =
    error instanceof WhatsappLogsRequestError
      ? error.errorCode
      : typeof (error as { errorCode?: unknown })?.errorCode === 'string'
        ? (error as { errorCode: string }).errorCode
        : undefined;

  if (code === 'INVALID_RESPONSE_SCHEMA') return 'INVALID_RESPONSE_SCHEMA';
  if (statusCode === MANAGER_WHATSAPP_LOGS_HTTP_STATUS.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (statusCode === MANAGER_WHATSAPP_LOGS_HTTP_STATUS.FORBIDDEN) return 'FORBIDDEN';
  if (statusCode === MANAGER_WHATSAPP_LOGS_HTTP_STATUS.NOT_FOUND) return 'NOT_FOUND';
  if (statusCode === MANAGER_WHATSAPP_LOGS_HTTP_STATUS.CONFLICT) return 'CONFLICT';
  if (statusCode === MANAGER_WHATSAPP_LOGS_HTTP_STATUS.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (
    typeof statusCode === 'number' &&
    statusCode >= MANAGER_WHATSAPP_LOGS_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return 'SERVER_ERROR';
  }
  return fallback;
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
        l.channelType || 'WhatsApp Web (Free)',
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
  anchor.download = `whatsapp_logs_${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
