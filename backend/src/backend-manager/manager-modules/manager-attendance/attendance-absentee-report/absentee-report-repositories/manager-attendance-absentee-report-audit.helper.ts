// RESPONSIBILITY: Helper for redacted audit_logs and optional registered outbox_events persistence on absentee report mutations (Rules 8A.1, 30, 50).
// FLOW: ManagerAttendanceAbsenteeReportService -> absentee-report-audit.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { MANAGER_ABSENTEE_REPORT_OUTBOX_SCHEMA_VERSION } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';

import type { EntityManager } from 'typeorm';

/**
 * Persists a redacted audit_logs row and optional registered outbox_events row atomically inside the active transaction.
 */
export async function recordAbsenteeAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly actorId: string;
    readonly actorRole: string;
    readonly requestId: string;
    readonly operation: string;
    readonly eventType?: string;
    readonly memberId: string;
    readonly oldValue: Readonly<Record<string, unknown>> | null;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly detail: string;
  },
): Promise<void> {
  await manager.query(
    `INSERT INTO public.audit_logs (
      id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id,
      request_id, library_id, old_value, new_value, detail
    ) VALUES (
      $1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', 'manager_member_attendances', $5::text,
      $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
    )`,
    [
      randomUUID(),
      input.actorId,
      input.actorRole,
      input.operation,
      input.memberId,
      input.requestId,
      input.libraryId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      JSON.stringify(input.newValue),
      input.detail,
    ],
  );

  if (!input.eventType) return;

  await manager.query(
    `INSERT INTO public.outbox_events (
      id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
    ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, clock_timestamp(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      input.eventType,
      input.memberId,
      JSON.stringify({
        eventName: input.eventType,
        eventVersion: MANAGER_ABSENTEE_REPORT_OUTBOX_SCHEMA_VERSION,
        tenantScope: { libraryId: input.libraryId, branchId: input.branchId },
        aggregateId: input.memberId,
        occurredAt: new Date().toISOString(),
        correlationId: input.requestId,
        ...input.newValue,
      }),
      MANAGER_ABSENTEE_REPORT_OUTBOX_SCHEMA_VERSION,
    ],
  );
}

/**
 * Inserts a real QUEUED row in public.admin_whatsapp_logs inside the active transaction
 * so WhatsApp Logs always reflects absentee alerts even when the outbox relay is offline.
 * Never casts dispatch_mode to a nonexistent PG enum (varchar column).
 */
export async function recordAbsenteeWhatsappLogTx(
  manager: EntityManager,
  input: {
    readonly id: string;
    readonly libraryId: string;
    readonly branchId: string;
    readonly memberId: string;
    readonly recipientPhone: string | null | undefined;
    readonly messageContent: string;
  },
): Promise<boolean> {
  const digits = (input.recipientPhone ?? '').replace(/\D/g, '');
  if (digits.length < 10) return false;
  const normalizedPhone = (input.recipientPhone ?? '').trim().slice(0, 32) || digits.slice(-15);
  await manager.query(
    `INSERT INTO public.admin_whatsapp_logs (
       id, library_id, branch_id, member_id, recipient_phone,
       status, message_type, dispatch_mode, message_content, revision
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5,
       'QUEUED'::public.admin_whatsapp_logs_status_enum, 'absentee_alert', 'MANUAL_FREE_WEB', $6, 0
     )`,
    [input.id, input.libraryId, input.branchId, input.memberId, normalizedPhone, input.messageContent.slice(0, 2000)],
  );
  return true;
}
