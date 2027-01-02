// RESPONSIBILITY: Pure helpers for notification error mapping, PII masking, row mapping, and formula-safe CSV export.

import { MANAGER_NOTIFICATION_CENTER_HTTP_STATUS } from '@/app/frontend_manager/manager_communication/communication_notification_center/constants/ManagerCommunicationNotificationCenterConstants';
import type { ManagerNotificationRawRecord } from '@/app/frontend_manager/manager_communication/communication_notification_center/schemas/ManagerCommunicationNotificationCenterApiSchema';
import type {
  ManagerCommunicationNotificationCenterNotificationHistoryRow,
  ManagerNotificationCenterErrorKey,
  NotificationCenterDeliveryStatus,
  NotificationCenterDisplayChannel,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/types/ManagerCommunicationNotificationCenterComponentTypes';
import { resolveSafeApiErrorMessage } from '@/lib/safeErrorMessage';

export class NotificationCenterRequestError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly safeMessage?: string;
  constructor(statusCode: number, errorCode: string, safeMessage?: string) {
    super(errorCode);
    this.name = 'NotificationCenterRequestError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.safeMessage = safeMessage;
  }
}

const NOTIF_ERROR_CODE_MAP: Readonly<Record<string, ManagerNotificationCenterErrorKey>> = {
  INVALID_RESPONSE_SCHEMA: 'INVALID_RESPONSE_SCHEMA',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  'MANAGER.NOTIF.FORBIDDEN': 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  'MANAGER.NOTIF.NOT_FOUND': 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  'MANAGER.NOTIF.CONFLICT': 'CONFLICT',
  'IDEMPOTENCY.KEY_CONFLICT': 'CONFLICT',
  'IDEMPOTENCY.REQUEST_IN_PROGRESS': 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  'MANAGER.NOTIF.DATABASE_UNAVAILABLE': 'SERVER_ERROR',
  'MANAGER.NOTIF.TRANSACTION_FAILED': 'SERVER_ERROR',
};

export function resolveNotificationCenterErrorKey(
  error: unknown,
  fallback: ManagerNotificationCenterErrorKey = 'LOAD_FAILED',
): ManagerNotificationCenterErrorKey {
  const errObj = error as { statusCode?: unknown; errorCode?: unknown } | null | undefined;
  const statusCode = error instanceof NotificationCenterRequestError ? error.statusCode : typeof errObj?.statusCode === 'number' ? errObj.statusCode : undefined;
  const code = (error instanceof NotificationCenterRequestError ? error.errorCode : typeof errObj?.errorCode === 'string' ? errObj.errorCode : '').toUpperCase();
  if (code && code in NOTIF_ERROR_CODE_MAP) return NOTIF_ERROR_CODE_MAP[code];
  const S = MANAGER_NOTIFICATION_CENTER_HTTP_STATUS;
  if (statusCode === S.UNAUTHORIZED) return 'UNAUTHORIZED';
  if (statusCode === S.FORBIDDEN) return 'FORBIDDEN';
  if (statusCode === S.NOT_FOUND) return 'NOT_FOUND';
  if (statusCode === S.CONFLICT) return 'CONFLICT';
  if (statusCode === S.TOO_MANY_REQUESTS) return 'RATE_LIMITED';
  if (typeof statusCode === 'number' && statusCode >= S.INTERNAL_SERVER_ERROR) return 'SERVER_ERROR';
  return fallback;
}

export function resolveNotificationCenterErrorMessage(
  error: unknown,
  tErrors: (key: ManagerNotificationCenterErrorKey) => string,
  fallback: ManagerNotificationCenterErrorKey = 'LOAD_FAILED',
): string {
  const key = resolveNotificationCenterErrorKey(error, fallback);
  const localizedFallback = tErrors(key);
  if (!(error instanceof NotificationCenterRequestError)) return localizedFallback;
  const code = error.errorCode.toUpperCase();
  if (
    code === 'INVALID_RESPONSE_SCHEMA' ||
    code === 'NETWORK_ERROR' ||
    code === 'TIMEOUT' ||
    code === 'MANAGER.NOTIF.DATABASE_UNAVAILABLE' ||
    code === 'MANAGER.NOTIF.TRANSACTION_FAILED' ||
    error.statusCode === MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.UNAUTHORIZED ||
    error.statusCode < MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.BAD_REQUEST ||
    error.statusCode >= MANAGER_NOTIFICATION_CENTER_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return localizedFallback;
  }
  return resolveSafeApiErrorMessage(error.safeMessage, error.statusCode, localizedFallback);
}

export function maskNotificationPhone(phone?: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `${'•'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

export function normalizeNotificationChannel(raw: string | null | undefined): NotificationCenterDisplayChannel {
  const val = (raw ?? '').trim().toLowerCase();
  if (val === 'sms') return 'SMS';
  if (val === 'email') return 'Email';
  if (val === 'whatsapp') return 'WhatsApp';
  return 'In-App';
}

export function normalizeNotificationStatus(raw: string | null | undefined): NotificationCenterDeliveryStatus {
  const val = (raw ?? '').trim().toLowerCase();
  if (val === 'delivered') return 'Delivered';
  if (val === 'failed') return 'Failed';
  if (val === 'not configured' || val === 'provider_not_configured') return 'Not Configured';
  return 'Queued';
}

export function mapRawToHistoryRow(
  row: ManagerNotificationRawRecord,
): ManagerCommunicationNotificationCenterNotificationHistoryRow {
  const rawDate = row.createdAt ?? row.time ?? '';
  const date = /^\d{4}-\d{2}-\d{2}/.test(rawDate) ? rawDate.slice(0, 10) : rawDate || '—';
  const iconChannel = normalizeNotificationChannel(row.icon);
  return {
    id: row.id,
    branchId: row.branchId ?? null,
    recipient: (row.recipient || row.title || '—').trim(),
    type: (row.category || 'Manual member notification').trim(),
    date,
    status: normalizeNotificationStatus(row.status),
    channel: iconChannel !== 'In-App' ? iconChannel : normalizeNotificationChannel(row.channel),
    message: row.message ?? row.body ?? row.desc ?? '',
  };
}

export function formatNotificationLocalIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function escapeNotificationCsvCell(value: unknown): string {
  const text = String(value ?? '');
  return `"${(/^[\u0000-\u0020]*[=+\-@]/.test(text) ? `'${text}` : text).replace(/"/g, '""')}"`;
}

export function exportNotificationHistoryCsv(rows: ManagerCommunicationNotificationCenterNotificationHistoryRow[]): void {
  const headers = ['Recipient', 'Type', 'Channel', 'Date', 'Status'].map(escapeNotificationCsvCell).join(',');
  const body = rows.map((h) => [h.recipient, h.type, h.channel, h.date, h.status].map(escapeNotificationCsvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([`\uFEFF${headers}\r\n${body}`], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  Object.assign(anchor, { href: url, download: `notification_history_${formatNotificationLocalIsoDate(new Date())}.csv`, hidden: true });
  document.body.appendChild(anchor); anchor.click(); document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
