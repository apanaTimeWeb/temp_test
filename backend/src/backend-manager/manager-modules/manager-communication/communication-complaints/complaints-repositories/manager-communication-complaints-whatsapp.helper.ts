// RESPONSIBILITY: Enqueues real QUEUED admin_whatsapp_logs + COMMUNICATION.WHATSAPP_LOG.DISPATCHED outbox event on complaint resolution.
// FLOW: ManagerCommunicationComplaintsService -> queueComplaintResolutionWhatsappDispatch -> CoreExternalNotificationDispatcherService

import { randomUUID } from 'node:crypto';

import { MANAGER_COMPLAINTS_OUTBOX_SCHEMA_VERSION } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';

import type { EntityManager } from 'typeorm';

export interface ComplaintWhatsappQueueInput {
  readonly libraryId: string;
  readonly branchId: string;
  readonly complaintId: string;
  readonly memberId: string | null;
  readonly recipientPhone: string;
  readonly messageContent: string;
  readonly actorId: string;
  readonly requestId: string;
}

/**
 * Inserts a QUEUED admin_whatsapp_logs row and matching COMMUNICATION.WHATSAPP_LOG.DISPATCHED outbox event
 * atomically inside the active transaction (dispatcher marks FAILED/PROVIDER_NOT_CONFIGURED when keys absent).
 */
export async function queueComplaintResolutionWhatsappDispatch(
  manager: EntityManager,
  input: ComplaintWhatsappQueueInput,
): Promise<string> {
  const logId = randomUUID();
  const phone = input.recipientPhone.trim().slice(0, 32);
  const content = input.messageContent.slice(0, 1000);
  await manager.query(
    `INSERT INTO public.admin_whatsapp_logs (
       id, library_id, branch_id, member_id, template_id, recipient_phone,
       status, message_type, dispatch_mode, message_content, revision
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid, NULL, $5,
       'QUEUED'::public.admin_whatsapp_logs_status_enum, 'complaint', 'AUTO_API_SINGLE', $6, 0
     )`,
    [logId, input.libraryId, input.branchId, input.memberId, phone, content],
  );
  await manager.query(
    `INSERT INTO public.outbox_events (
      id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
    ) VALUES ($1::uuid, $2::uuid, 'COMMUNICATION.WHATSAPP_LOG.DISPATCHED', $3::uuid, $4::jsonb, $5::int, clock_timestamp(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      logId,
      JSON.stringify({
        eventName: 'COMMUNICATION.WHATSAPP_LOG.DISPATCHED',
        eventVersion: MANAGER_COMPLAINTS_OUTBOX_SCHEMA_VERSION,
        tenantScope: { libraryId: input.libraryId, branchId: input.branchId },
        aggregateId: logId,
        actorId: input.actorId,
        occurredAt: new Date().toISOString(),
        correlationId: input.requestId,
        libraryId: input.libraryId,
        branchId: input.branchId,
        logId,
        complaintId: input.complaintId,
        channel: 'WHATSAPP',
        recipientPhone: phone,
        messageContent: content,
      }),
      MANAGER_COMPLAINTS_OUTBOX_SCHEMA_VERSION,
    ],
  );
  return logId;
}
