// RESPONSIBILITY: Shared SQL helpers for WhatsApp log projection, phone masking, audit logs, and outbox events.
// FLOW: repositories -> manager-communication-whatsapp-logs-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { MANAGER_WHATSAPP_LOGS_EVENTS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';

import type { EntityManager } from 'typeorm';
import type { ManagerWhatsappLogsActorContext } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-types/manager-communication-whatsapp-logs.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const WHATSAPP_LOG_SELECT_COLUMNS = `
  w.id,
  w.branch_id AS "branchId",
  w.member_id AS "memberId",
  m.name AS "studentName",
  w.template_id AS "templateId",
  CASE
    WHEN w.recipient_phone IS NULL OR BTRIM(w.recipient_phone) = '' THEN ''
    WHEN LENGTH(REGEXP_REPLACE(w.recipient_phone, '\\D', '', 'g')) < 4 THEN '••••'
    ELSE REPEAT('•', GREATEST(4, LENGTH(REGEXP_REPLACE(w.recipient_phone, '\\D', '', 'g')) - 4)) || RIGHT(REGEXP_REPLACE(w.recipient_phone, '\\D', '', 'g'), 4)
  END AS "recipientPhone",
  w.status::text AS status,
  w.message_type AS "messageType",
  w.dispatch_mode AS "dispatchMode",
  w.message_content AS "messageContent",
  w.error_message AS "errorMessage",
  w.provider_message_id AS "providerMessageId",
  w.revision,
  w.created_at::text AS "createdAt"
`;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

export function maskPhoneForAudit(phone: string): string {
  const digits = phone.trim();
  if (digits.length <= 4) return '****';
  return `${'*'.repeat(Math.max(2, digits.length - 4))}${digits.slice(-4)}`;
}

/**
 * Records a redacted audit log and registered outbox event for a re-queued WhatsApp message.
 */
export async function recordWhatsappResendAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerWhatsappLogsActorContext;
    readonly libraryId: string;
    readonly branchId: string;
    readonly sourceLogId: string;
    readonly newLogId: string;
    readonly recipientPhone: string;
    readonly messageType: string;
    readonly dispatchMode: string;
    readonly operation?: string;
    readonly detail?: string;
    readonly status?: string;
    readonly providerStatus?: 'NOT_CONFIGURED' | 'QUEUED';
  },
): Promise<void> {
  const actorId = toUuidOrNull(input.actor.actorId);
  const requestId = toUuidOrNull(input.actor.requestId);
  const maskedPhone = maskPhoneForAudit(input.recipientPhone);
  const operation = input.operation ?? 'WHATSAPP_LOG_RESEND_QUEUED';
  const status = input.status ?? 'QUEUED';
  const detail = input.detail ?? `Re-queued WhatsApp message from log ${input.sourceLogId}`;

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $10, NOW(), 'SUCCESS',
       'admin_whatsapp_logs', $4::text, $5::uuid, $6::uuid, $7::jsonb, $8::jsonb, $9
     )`,
    [
      randomUUID(),
      actorId,
      input.actor.actorRole ?? null,
      input.newLogId,
      requestId,
      input.libraryId,
      JSON.stringify({ sourceLogId: input.sourceLogId }),
      JSON.stringify({
        newLogId: input.newLogId,
        branchId: input.branchId,
        status,
        messageType: input.messageType,
        dispatchMode: input.dispatchMode,
        recipientPhoneMasked: maskedPhone,
      }),
      detail,
      operation,
    ],
  );

  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version,
       available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      MANAGER_WHATSAPP_LOGS_EVENTS.DISPATCHED,
      input.newLogId,
      JSON.stringify({
        libraryId: input.libraryId,
        branchId: input.branchId,
        actorId,
        requestId,
        logId: input.newLogId,
        sourceLogId: input.sourceLogId,
        messageType: input.messageType,
        dispatchMode: input.dispatchMode,
        status,
        ...(input.providerStatus ? { providerStatus: input.providerStatus } : {}),
      }),
    ],
  );
}
