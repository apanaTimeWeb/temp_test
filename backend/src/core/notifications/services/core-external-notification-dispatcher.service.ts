// RESPONSIBILITY: Fail-closed outbox dispatcher routing registered notification events to WhatsApp Cloud, SMS, and Push webhook adapters.
// FLOW: CoreAdminDomainEventConsumerService -> dispatchEvent -> readiness probe + real adapters + forward-only admin_whatsapp_logs update

import { Logger } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import {
  getExternalTransportReadiness,
  sendEmailViaWebhook,
  sendPushViaWebhook,
  sendSmsViaWebhook,
  type ExternalTransportReadiness,
} from '@/core/notifications/adapters/core-webhook-sms-push.adapter.js';
import {
  isSmtpConfigured,
  sendEmailViaSmtp,
} from '@/core/notifications/adapters/core-smtp-mailer.adapter.js';
import {
  sendWhatsappCloudMessage,
  type ExternalTransportResult,
  type TransportFetchFn,
} from '@/core/notifications/adapters/core-whatsapp-cloud.adapter.js';

export type ExternalNotificationChannel = 'WHATSAPP' | 'SMS' | 'PUSH' | 'EMAIL';

export const EXTERNAL_NOTIFICATION_EVENT_TYPES = Object.freeze([
  'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
  'COMMUNICATION.NOTICE.BROADCASTED',
  'COMMUNICATION.NOTICE.BROADCAST',
  'COMMUNICATION.NOTIFICATION.CREATED',
  'COMMUNICATION.NOTIFICATION.DISPATCHED',
  'COMMUNICATION.NOTIFICATION.RETRIED',
] as const);

const SUPPORTED_EVENT_SET: ReadonlySet<string> = new Set(EXTERNAL_NOTIFICATION_EVENT_TYPES);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_ERROR_LENGTH = 255;

const SELECT_QUEUED_LOG_SQL = `SELECT recipient_phone, message_content FROM public.admin_whatsapp_logs
  WHERE id = $1::uuid AND status::text = 'QUEUED' AND deleted_at IS NULL AND ($2::uuid IS NULL OR library_id = $2::uuid) LIMIT 1`;

const SELECT_NOTICE_RECIPIENTS_SQL = `SELECT email, phone FROM public.admin_members
  WHERE library_id = $1::uuid AND ($2::uuid IS NULL OR branch_id = $2::uuid)
    AND status::text = 'ACTIVE' AND deleted_at IS NULL
  ORDER BY created_at ASC LIMIT 500`;

const UPDATE_QUEUED_LOG_SQL = `UPDATE public.admin_whatsapp_logs
    SET status = $2::public.admin_whatsapp_logs_status_enum,
        provider_message_id = CASE WHEN $2::text = 'SENT' THEN $3::varchar ELSE provider_message_id END,
        error_message = CASE WHEN $2::text = 'FAILED' THEN $4::varchar ELSE error_message END,
        updated_at = NOW(), revision = revision + 1
  WHERE id = $1::uuid AND status::text = 'QUEUED' AND deleted_at IS NULL AND ($5::uuid IS NULL OR library_id = $5::uuid) RETURNING id`;

export interface ExternalNotificationChannelResult extends ExternalTransportResult {
  readonly channel: ExternalNotificationChannel;
  readonly logUpdated?: boolean;
}
export interface ExternalNotificationDispatchOutcome {
  readonly handled: boolean;
  readonly eventType: string;
  readonly readiness: ExternalTransportReadiness | null;
  readonly results: readonly ExternalNotificationChannelResult[];
}
export interface ExternalNotificationDispatchDeps {
  readonly env?: NodeJS.ProcessEnv;
  readonly fetchFn?: TransportFetchFn;
  readonly dataSource?: DataSource;
  readonly logger?: Pick<Logger, 'log' | 'warn'>;
}
export type CoreExternalNotificationDispatcherOptions = ExternalNotificationDispatchDeps;

function readString(payload: Readonly<Record<string, unknown>>, keys: readonly string[]): string {
  for (const key of keys) {
    const val = payload[key];
    if (typeof val === 'string' && val.trim().length > 0) return val.trim();
  }
  return '';
}
function readUuid(payload: Readonly<Record<string, unknown>>, keys: readonly string[]): string | null {
  const raw = readString(payload, keys).toLowerCase();
  return raw && UUID_RE.test(raw) ? raw : null;
}
function extractChannels(payload: Readonly<Record<string, unknown>>): readonly ExternalNotificationChannel[] {
  const rawList = Array.isArray(payload.channels) ? payload.channels : typeof payload.channel === 'string' ? [payload.channel] : null;
  if (!rawList) return ['WHATSAPP'];
  const selected = new Set<ExternalNotificationChannel>();
  for (const item of rawList) {
    const upper = typeof item === 'string' ? item.trim().toUpperCase() : '';
    if (upper === 'WHATSAPP' || upper === 'SMS' || upper === 'PUSH' || upper === 'EMAIL') selected.add(upper);
  }
  return [...selected];
}
function countUpdatedRows(result: unknown): number {
  if (!Array.isArray(result)) return 0;
  if (result.length === 2 && Array.isArray(result[0]) && typeof result[1] === 'number') return result[1];
  if (result.length === 2 && Array.isArray(result[0])) return result[0].length;
  return result.length;
}
function safeErrorCode(status: string): string {
  return status.replace(/[^\x20-\x7E]/g, '').trim().slice(0, MAX_ERROR_LENGTH) || 'DISPATCH_FAILED';
}
function buildPushMetadata(payload: Readonly<Record<string, unknown>>): Record<string, string> | undefined {
  const noticeId = readUuid(payload, ['noticeId']);
  const notificationId = readUuid(payload, ['notificationId']);
  if (!noticeId && !notificationId) return undefined;
  return { ...(noticeId ? { noticeId } : {}), ...(notificationId ? { notificationId } : {}) };
}

/** Dispatches registered outbox notification events to real external transports without faking sends. */
export class CoreExternalNotificationDispatcherService {
  private readonly defaultDeps: CoreExternalNotificationDispatcherOptions;
  private readonly defaultLogger: Pick<Logger, 'log' | 'warn'>;

  constructor(options: CoreExternalNotificationDispatcherOptions = {}) {
    this.defaultDeps = { ...options };
    this.defaultLogger = options.logger ?? new Logger(CoreExternalNotificationDispatcherService.name);
  }

  /** Routes one event to configured adapters; fails closed with PROVIDER_NOT_CONFIGURED when env keys are missing. */
  async dispatchEvent(
    eventType: string,
    payload: Readonly<Record<string, unknown>>,
    deps: ExternalNotificationDispatchDeps = {},
  ): Promise<ExternalNotificationDispatchOutcome> {
    if (!SUPPORTED_EVENT_SET.has(eventType)) return { handled: false, eventType, readiness: null, results: [] };
    const env = deps.env ?? this.defaultDeps.env ?? process.env;
    const fetchFn = deps.fetchFn ?? this.defaultDeps.fetchFn;
    const dataSource = deps.dataSource ?? this.defaultDeps.dataSource;
    const logger = deps.logger ?? this.defaultLogger;
    const readiness = getExternalTransportReadiness(env);
    const results = eventType === 'COMMUNICATION.WHATSAPP_LOG.DISPATCHED'
      ? [await this.dispatchWhatsappLog(payload, readiness, env, fetchFn, dataSource, logger)]
      : await this.dispatchMultiChannel(eventType, payload, env, fetchFn, dataSource, logger);
    for (const r of results) {
      logger.log({ event: 'NOTIFICATION_DISPATCH.RESULT', eventType, channel: r.channel, ok: r.ok, status: r.status, hasProviderMessageId: Boolean(r.providerMessageId), ...(r.logUpdated !== undefined ? { logUpdated: r.logUpdated } : {}) });
    }
    return { handled: true, eventType, readiness, results };
  }

  private async dispatchWhatsappLog(
    payload: Readonly<Record<string, unknown>>, readiness: ExternalTransportReadiness,
    env: NodeJS.ProcessEnv, fetchFn: TransportFetchFn | undefined, dataSource: DataSource | undefined, logger: Pick<Logger, 'log' | 'warn'>,
  ): Promise<ExternalNotificationChannelResult> {
    const logId = readUuid(payload, ['logId']);
    const libraryId = readUuid(payload, ['libraryId']);
    if (!readiness.whatsappCloud) {
      const notConfigured: ExternalTransportResult = { ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null };
      const logUpdated = logId && dataSource?.isInitialized
        ? await this.persistWhatsappLogResult(dataSource, logId, libraryId, notConfigured, logger)
        : false;
      return { channel: 'WHATSAPP', ...notConfigured, logUpdated };
    }
    const templateName = readString(payload, ['templateName', 'template']) || undefined;
    let to = readString(payload, ['recipientPhone', 'phone', 'to']);
    let text = readString(payload, ['messageContent', 'message', 'text', 'body']);
    if (!to && logId && dataSource?.isInitialized) {
      const row = await this.loadQueuedWhatsappLog(dataSource, logId, libraryId, logger);
      if (!row) return { channel: 'WHATSAPP', ok: false, status: 'SKIPPED_NOT_QUEUED', providerMessageId: null, logUpdated: false };
      to = row.to;
      text = text || row.text;
    }
    const res = await sendWhatsappCloudMessage({ to, text, templateName, env, fetchFn });
    const logUpdated = logId && dataSource?.isInitialized
      ? await this.persistWhatsappLogResult(dataSource, logId, libraryId, res, logger)
      : false;
    return { channel: 'WHATSAPP', ...res, logUpdated };
  }

  private async sendEmailPreferWebhookThenSmtp(
    to: string,
    subject: string,
    text: string,
    env: NodeJS.ProcessEnv,
    fetchFn: TransportFetchFn | undefined,
  ): Promise<ExternalTransportResult> {
    if ((env.EMAIL_WEBHOOK_URL ?? '').trim() && (env.EMAIL_API_KEY ?? '').trim()) {
      return sendEmailViaWebhook({ to, subject, text, env, fetchFn });
    }
    if (isSmtpConfigured(env)) {
      return sendEmailViaSmtp({ to, subject, text, env });
    }
    return { ok: false, status: 'PROVIDER_NOT_CONFIGURED', providerMessageId: null };
  }

  private async dispatchMultiChannel(
    eventType: string,
    payload: Readonly<Record<string, unknown>>,
    env: NodeJS.ProcessEnv,
    fetchFn: TransportFetchFn | undefined,
    dataSource: DataSource | undefined,
    logger: Pick<Logger, 'log' | 'warn'>,
  ): Promise<ExternalNotificationChannelResult[]> {
    const out: ExternalNotificationChannelResult[] = [];
    const text = readString(payload, ['messageContent', 'message', 'text', 'body']);
    const title = readString(payload, ['title', 'subject']) || 'Notification';
    const templateName = readString(payload, ['templateName', 'template']) || undefined;
    const data = buildPushMetadata(payload);
    const channels = extractChannels(payload);

    const directPhone = readString(payload, ['recipientPhone', 'phone', 'smsTo', 'to']);
    const directEmail = readString(payload, ['recipientEmail', 'email', 'to']);
    const directPush = readString(payload, ['deviceToken', 'pushToken', 'fcmToken', 'to']);
    const isNoticeBroadcast = eventType === 'COMMUNICATION.NOTICE.BROADCASTED' || eventType === 'COMMUNICATION.NOTICE.BROADCAST';
    const libraryId = readUuid(payload, ['libraryId']);
    const branchId = readUuid(payload, ['branchId']);

    // INF-02: For notice broadcasts without explicit recipients, resolve active library/branch members from DB.
    if (isNoticeBroadcast && !directPhone && !directEmail && !directPush && libraryId && dataSource?.isInitialized) {
      const recipients = await this.loadNoticeRecipients(dataSource, libraryId, branchId, logger);
      for (const recipient of recipients) {
        for (const channel of channels) {
          if (channel === 'WHATSAPP' && recipient.phone) {
            out.push({ channel, ...(await sendWhatsappCloudMessage({ to: recipient.phone, text, templateName, env, fetchFn })) });
          } else if (channel === 'SMS' && recipient.phone) {
            out.push({ channel, ...(await sendSmsViaWebhook({ to: recipient.phone, text, env, fetchFn })) });
          } else if (channel === 'EMAIL' && recipient.email) {
            out.push({ channel, ...(await this.sendEmailPreferWebhookThenSmtp(recipient.email, title, text, env, fetchFn)) });
          }
        }
      }
      if (out.length === 0) {
        out.push({ channel: channels[0] ?? 'EMAIL', ok: false, status: 'NO_RECIPIENTS_FOUND', providerMessageId: null });
      }
      return out;
    }

    for (const channel of channels) {
      if (channel === 'WHATSAPP') out.push({ channel, ...(await sendWhatsappCloudMessage({ to: readString(payload, ['recipientPhone', 'phone', 'to']), text, templateName, env, fetchFn })) });
      else if (channel === 'SMS') out.push({ channel, ...(await sendSmsViaWebhook({ to: directPhone, text, env, fetchFn })) });
      else if (channel === 'EMAIL') out.push({ channel, ...(await this.sendEmailPreferWebhookThenSmtp(directEmail, title, text, env, fetchFn)) });
      else out.push({ channel, ...(await sendPushViaWebhook({ to: directPush, title, body: text, data, env, fetchFn })) });
    }
    return out;
  }

  private async loadNoticeRecipients(
    ds: DataSource,
    libraryId: string,
    branchId: string | null,
    logger: Pick<Logger, 'log' | 'warn'>,
  ): Promise<Array<{ readonly email: string; readonly phone: string }>> {
    try {
      const rows = (await ds.query(SELECT_NOTICE_RECIPIENTS_SQL, [libraryId, branchId])) as Array<{ email?: unknown; phone?: unknown }>;
      if (!Array.isArray(rows)) return [];
      return rows.map((r) => ({
        email: typeof r.email === 'string' ? r.email.trim() : '',
        phone: typeof r.phone === 'string' ? r.phone.trim() : '',
      }));
    } catch {
      logger.warn({ event: 'NOTIFICATION_DISPATCH.NOTICE_RECIPIENTS_LOAD_FAILED', libraryId });
      return [];
    }
  }

  private async loadQueuedWhatsappLog(ds: DataSource, logId: string, libraryId: string | null, logger: Pick<Logger, 'log' | 'warn'>): Promise<{ readonly to: string; readonly text: string } | null> {
    try {
      const rows = (await ds.query(SELECT_QUEUED_LOG_SQL, [logId, libraryId])) as Array<{ recipient_phone?: unknown; message_content?: unknown }>;
      if (!Array.isArray(rows) || rows.length === 0) return null;
      return { to: typeof rows[0]?.recipient_phone === 'string' ? rows[0].recipient_phone.trim() : '', text: typeof rows[0]?.message_content === 'string' ? rows[0].message_content.trim() : '' };
    } catch {
      logger.warn({ event: 'NOTIFICATION_DISPATCH.DB_LOAD_FAILED', logId });
      return null;
    }
  }

  private async persistWhatsappLogResult(ds: DataSource, logId: string, libraryId: string | null, res: ExternalTransportResult, logger: Pick<Logger, 'log' | 'warn'>): Promise<boolean> {
    const nextStatus = res.ok ? 'SENT' : 'FAILED';
    try {
      const raw: unknown = await ds.query(UPDATE_QUEUED_LOG_SQL, [logId, nextStatus, res.ok ? res.providerMessageId : null, res.ok ? null : safeErrorCode(res.status), libraryId]);
      return countUpdatedRows(raw) > 0;
    } catch {
      logger.warn({ event: 'NOTIFICATION_DISPATCH.DB_SYNC_FAILED', logId, nextStatus });
      return false;
    }
  }
}
