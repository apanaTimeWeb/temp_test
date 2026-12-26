// RESPONSIBILITY: Parameterized write SQL queries for public.admin_whatsapp_logs, audit_logs, and outbox_events.
// FLOW: AdminCommunicationWhatsappLogsRepository -> write.repository.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import { ADMIN_WA_LOGS_OUTBOX_SCHEMA_VERSION } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-constants/admin-communication-whatsapp-logs.constants.js';
import { AdminWhatsappLogsTransactionFailedException } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/admin-communication-whatsapp-logs.exceptions.js';

import { mapAdminWhatsappLogRow } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-mappers/admin-communication-whatsapp-logs.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminCommunicationWhatsappLogDomain,
  AdminWhatsappDeliveryStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';
import type {
  AdminWhatsappLogAuditLogInput,
  AdminWhatsappLogCreateInput,
  AdminWhatsappLogOutboxEventInput,
  AdminWhatsappLogSqlRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-types/admin-communication-whatsapp-logs.types.js';

const RETURNING_WITH_JOINS = `RETURNING *,
  (SELECT b.name FROM public.branches b WHERE b.id = public.admin_whatsapp_logs.branch_id AND b.library_id = public.admin_whatsapp_logs.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name,
  (SELECT m.name FROM public.admin_members m WHERE m.id = public.admin_whatsapp_logs.member_id AND m.library_id = public.admin_whatsapp_logs.library_id AND m.branch_id = public.admin_whatsapp_logs.branch_id AND m.deleted_at IS NULL LIMIT 1) AS student_name`;

const INSERT_SQL = `INSERT INTO public.admin_whatsapp_logs (
  library_id, branch_id, member_id, template_id, recipient_phone,
  status, message_type, dispatch_mode, message_content, provider_message_id
) VALUES (
  $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5,
  $6::public.admin_whatsapp_logs_status_enum, $7, $8, $9, $10
) ${RETURNING_WITH_JOINS}`;

export async function insertAdminWhatsappLog(
  manager: EntityManager,
  input: AdminWhatsappLogCreateInput,
): Promise<AdminCommunicationWhatsappLogDomain> {
  const rows = extractReturningRows(
    await manager.query(INSERT_SQL, [
      input.libraryId,
      input.branchId,
      input.memberId,
      input.templateId,
      input.recipientPhone,
      input.status,
      input.messageType,
      input.dispatchMode,
      input.messageContent,
      input.providerMessageId,
    ]),
  ) as AdminWhatsappLogSqlRow[];
  const row = rows[0];
  if (!row) throw new AdminWhatsappLogsTransactionFailedException();
  return mapAdminWhatsappLogRow(row);
}

export async function updateAdminWhatsappLogStatusRow(
  manager: EntityManager,
  libraryId: string,
  id: string,
  status: AdminWhatsappDeliveryStatusType,
  errorMessage?: string | null,
  providerMessageId?: string | null,
  branchId?: string,
): Promise<AdminCommunicationWhatsappLogDomain | null> {
  const rows = extractReturningRows(
    await manager.query(
      `UPDATE public.admin_whatsapp_logs
          SET status = $3::public.admin_whatsapp_logs_status_enum,
              error_message = CASE WHEN $3::text = 'FAILED' THEN COALESCE($4, error_message) ELSE $4 END,
              provider_message_id = COALESCE($5, provider_message_id),
              updated_at = NOW(),
              revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($6::uuid IS NULL OR branch_id = $6::uuid) AND deleted_at IS NULL
        ${RETURNING_WITH_JOINS}`,
      [libraryId, id, status, errorMessage ?? null, providerMessageId ?? null, branchId ?? null],
    ),
  ) as AdminWhatsappLogSqlRow[];
  return rows[0] ? mapAdminWhatsappLogRow(rows[0]) : null;
}

export async function insertWhatsappLogAuditLog(manager: EntityManager, input: AdminWhatsappLogAuditLogInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
       id, library_id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id, request_id, old_value, new_value
     ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, NOW(), 'SUCCESS', 'admin_whatsapp_log', $6, $7::uuid, $8::jsonb, $9::jsonb)`,
    [randomUUID(), input.libraryId, input.actorId, input.actorRole, input.operation, input.resourceId, input.requestId, input.oldValue ? JSON.stringify(input.oldValue) : null, input.newValue ? JSON.stringify(input.newValue) : null],
  );
}

export async function insertWhatsappLogOutboxEvent(manager: EntityManager, input: AdminWhatsappLogOutboxEventInput): Promise<void> {
  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      input.eventType,
      input.aggregateId,
      JSON.stringify(input.payload),
      ADMIN_WA_LOGS_OUTBOX_SCHEMA_VERSION,
    ],
  );
}
