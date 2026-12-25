// RESPONSIBILITY: Maps Meta WhatsApp webhook delivery statuses and updates admin_whatsapp_logs forward-only.
// FLOW: CoreWhatsappWebhookController -> syncDeliveryStatuses -> parameterized PostgreSQL UPDATE (forward-only)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

export type WhatsappWebhookDeliveryStatus = 'SENT' | 'DELIVERED' | 'READ' | 'FAILED';

export interface WhatsappStatusEvent {
  readonly providerMessageId: string;
  readonly status: WhatsappWebhookDeliveryStatus;
  readonly errorMessage: string | null;
}

export const ALLOWED_PRIOR_STATUSES: Readonly<Record<WhatsappWebhookDeliveryStatus, readonly string[]>> = Object.freeze({
  SENT: Object.freeze(['QUEUED']),
  DELIVERED: Object.freeze(['QUEUED', 'SENT']),
  READ: Object.freeze(['QUEUED', 'SENT', 'DELIVERED']),
  FAILED: Object.freeze(['QUEUED', 'SENT']),
});

const META_STATUS_MAP: Readonly<Record<string, WhatsappWebhookDeliveryStatus>> = Object.freeze({
  sent: 'SENT',
  delivered: 'DELIVERED',
  read: 'READ',
  failed: 'FAILED',
});

const MAX_PROVIDER_MESSAGE_ID_LENGTH = 128;
const MAX_ERROR_MESSAGE_LENGTH = 255;

const UPDATE_STATUS_SQL = `UPDATE public.admin_whatsapp_logs
   SET status = $2::public.admin_whatsapp_logs_status_enum,
       error_message = CASE WHEN $2::text = 'FAILED' THEN COALESCE($3::varchar, error_message) ELSE error_message END,
       updated_at = NOW(),
       revision = revision + 1
 WHERE provider_message_id = $1::varchar
   AND deleted_at IS NULL
   AND status::text = ANY($4::text[])
RETURNING id`;

/** Maps a Meta Cloud API status string to canonical uppercase delivery status. */
export function mapMetaDeliveryStatus(raw: unknown): WhatsappWebhookDeliveryStatus | null {
  if (typeof raw !== 'string') return null;
  return META_STATUS_MAP[raw.trim().toLowerCase()] ?? null;
}

/** Checks whether transitioning from currentStatus to nextStatus satisfies forward-only rules. */
export function canTransitionWhatsappStatus(currentStatus: string, nextStatus: WhatsappWebhookDeliveryStatus): boolean {
  return ALLOWED_PRIOR_STATUSES[nextStatus].includes(currentStatus.trim().toUpperCase());
}

function extractErrorMessage(item: Record<string, unknown>): string | null {
  const first = Array.isArray(item.errors) ? item.errors[0] : null;
  if (!first || typeof first !== 'object') return null;
  const rec = first as Record<string, unknown>;
  const raw = typeof rec.title === 'string' ? rec.title : typeof rec.message === 'string' ? rec.message : '';
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed.slice(0, MAX_ERROR_MESSAGE_LENGTH) : null;
}

/** Extracts validated delivery status events from Meta entry[].changes[].value.statuses[]. */
export function extractWhatsappStatusEvents(payload: unknown): readonly WhatsappStatusEvent[] {
  if (!payload || typeof payload !== 'object') return [];
  const entries = (payload as Record<string, unknown>).entry;
  if (!Array.isArray(entries)) return [];
  const events: WhatsappStatusEvent[] = [];
  for (const entry of entries) {
    const changes = entry && typeof entry === 'object' ? (entry as Record<string, unknown>).changes : null;
    if (!Array.isArray(changes)) continue;
    for (const change of changes) {
      const value = change && typeof change === 'object' ? (change as Record<string, unknown>).value : null;
      const statuses = value && typeof value === 'object' ? (value as Record<string, unknown>).statuses : null;
      if (!Array.isArray(statuses)) continue;
      for (const rawStatus of statuses) {
        if (!rawStatus || typeof rawStatus !== 'object') continue;
        const rec = rawStatus as Record<string, unknown>;
        const id = typeof rec.id === 'string' ? rec.id.trim() : '';
        const status = mapMetaDeliveryStatus(rec.status);
        if (!id || id.length > MAX_PROVIDER_MESSAGE_ID_LENGTH || !status) continue;
        events.push({ providerMessageId: id, status, errorMessage: status === 'FAILED' ? extractErrorMessage(rec) : null });
      }
    }
  }
  return events;
}

function countUpdatedRows(result: unknown): number {
  if (!Array.isArray(result)) return 0;
  if (result.length === 2 && Array.isArray(result[0]) && typeof result[1] === 'number') return result[1];
  if (result.length === 2 && Array.isArray(result[0])) return result[0].length;
  return result.length;
}

@Injectable()
export class CoreWhatsappWebhookService {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  /** Applies Meta delivery status callbacks forward-only to matching active WhatsApp log rows. */
  async syncDeliveryStatuses(payload: unknown): Promise<{ updated: number }> {
    const events = extractWhatsappStatusEvents(payload);
    if (events.length === 0 || !this.dataSource || this.dataSource.isInitialized === false) {
      return { updated: 0 };
    }
    let updated = 0;
    for (const event of events) {
      const result: unknown = await this.dataSource.query(UPDATE_STATUS_SQL, [
        event.providerMessageId,
        event.status,
        event.errorMessage,
        [...ALLOWED_PRIOR_STATUSES[event.status]],
      ]);
      updated += countUpdatedRows(result);
    }
    return { updated };
  }
}
