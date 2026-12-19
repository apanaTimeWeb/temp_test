// RESPONSIBILITY: Pure helpers for notification error mapping, PII masking, row mapping, and formula-safe CSV export.

import { MANAGER_NOTIFICATION_CENTER_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';
import type { ManagerNotificationRawRecord } from '@/app/frontend_manager/manager_communication/communication_notification_center/schemas/ManagerCommunicationNotificationCenterApiSchema';
import type {
  ManagerCommunicationNotificationCenterNotificationHistoryRow,
  ManagerNotificationCenterErrorKey,
  NotificationCenterChannel,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';

export class NotificationCenterRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;

  constructor(statusCode: number, errorCode: string) {
    super(errorCode);
    this.name = 'NotificationCenterRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export function resolveNotificationCenterErrorKey(
  error: unknown,
  fallback: ManagerNotificationCenterErrorKey = 'LOAD_FAILED',
): ManagerNotificationCenterErrorKey {
  const statusCode =
    error instanceof NotificationCenterRequestError
      ? error.statusCode
      : typeof (error as { statusCode?: unknown })?.statusCode === 'number'
        ? (error as { statusCode: number }).statusCode
        : undefined;
  const code =
    error instanceof NotificationCenterRequestError
      ? error.errorCode
      : typeof (error as { errorCode?: unknown })?.errorCode === 'string'
        ? (error as { errorCode: string }).errorCode
        : undefined;

  if (code === 'INVALID_RESPONSE_SCHEMA') return 'INVALID_RESPONSE_SCHEMA';
  if (statusCode === MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (statusCode === MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.FORBIDDEN) return 'FORBIDDEN';
  if (statusCode === MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.NOT_FOUND) return 'NOT_FOUND';
  if (statusCode === MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.CONFLICT) return 'CONFLICT';
  if (statusCode === MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (
    typeof statusCode === 'number' &&
    statusCode >= MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return 'SERVER_ERROR';
  }
  return fallback;
}

export function maskNotificationPhone(phone?: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function normalizeNotificationChannel(raw: string | null | undefined): NotificationCenterChannel {
  const val = (raw ?? '').trim().toLowerCase();
  if (val === 'sms') return 'SMS';
  if (val === 'email') return 'Email';
  return 'WhatsApp';
}

export function mapRawToHistoryRow(
  row: ManagerNotificationRawRecord,
): ManagerCommunicationNotificationCenterNotificationHistoryRow {
  const recipient = (row.recipient || row.title || '—').trim();
  const type = (row.category || 'Manual member notification').trim();
  const rawDate = row.createdAt ?? row.time ?? '';
  const date = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : rawDate || '—';
  return {
    id: row.id,
    recipient,
    type,
    date,
    status: row.status === 'Failed' ? 'Failed' : 'Delivered',
    channel: normalizeNotificationChannel(row.icon ?? row.channel),
    message: row.message ?? row.body ?? row.desc ?? '',
  };
}

export function escapeNotificationCsvCell(value: unknown): string {
  const text = String(value ?? '');
  const safeText = /^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replace(/"/g, '""')}"`;
}

export function exportNotificationHistoryCsv(
  rows: ManagerCommunicationNotificationCenterNotificationHistoryRow[],
): void {
  const headers = ['Recipient', 'Type', 'Channel', 'Date', 'Status']
    .map(escapeNotificationCsvCell)
    .join(',');
  const body = rows
    .map((h) => [h.recipient, h.type, h.channel, h.date, h.status].map(escapeNotificationCsvCell).join(','))
    .join('\r\n');
  const blob = new Blob([`\uFEFF${headers}\r\n${body}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `notification_history_${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.hidden = true;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
