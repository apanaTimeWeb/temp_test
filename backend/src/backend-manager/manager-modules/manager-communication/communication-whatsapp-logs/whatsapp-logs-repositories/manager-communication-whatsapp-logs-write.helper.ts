// RESPONSIBILITY: Parameterized SQL helpers for WhatsApp log insert/lookup/bulk-queue and resend eligibility checks.
// FLOW: ManagerCommunicationWhatsappLogsRepository -> write.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { MANAGER_WHATSAPP_LOGS_ERRORS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import {
  ManagerCommunicationWhatsappLogsConflictException,
  ManagerCommunicationWhatsappLogsForbiddenException,
  ManagerCommunicationWhatsappLogsNotFoundException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.js';
import { WHATSAPP_LOG_SELECT_COLUMNS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-audit.helper.js';

import { isWhatsappCloudConfigured } from '@/core/notifications/adapters/core-whatsapp-cloud.adapter.js';
import type { EntityManager } from 'typeorm';
import type {
  ManagerWhatsappLogRow,
  ManagerWhatsappLogsActorContext,
  ManagerWhatsappLogSourceRow,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-types/manager-communication-whatsapp-logs.types.js';

export function isWhatsappProviderConfigured(): boolean {
  return isWhatsappCloudConfigured(process.env);
}

export function assertResendableWhatsappSource(
  src: ManagerWhatsappLogSourceRow | undefined,
  actor: ManagerWhatsappLogsActorContext,
): { source: ManagerWhatsappLogSourceRow; dispatchMode: string } {
  if (!src) {
    throw new ManagerCommunicationWhatsappLogsNotFoundException('WhatsApp log entry not found');
  }
  if (actor.actorBranchId && src.branch_id.toLowerCase() !== actor.actorBranchId.toLowerCase()) {
    throw new ManagerCommunicationWhatsappLogsForbiddenException('Cross-branch WhatsApp log resend denied');
  }
  if (String(src.status).toUpperCase() !== 'FAILED') {
    throw new ManagerCommunicationWhatsappLogsConflictException('Only FAILED WhatsApp messages can be resent');
  }
  const dispatchModeRaw = (src.dispatch_mode ?? 'AUTO_API_SINGLE').trim().toUpperCase();
  if (dispatchModeRaw === 'MANUAL_FREE_WEB') {
    throw new ManagerCommunicationWhatsappLogsConflictException(
      'Manual WhatsApp Web dispatches cannot be resent from the server',
      MANAGER_WHATSAPP_LOGS_ERRORS.MANUAL_WEB_RESEND_BLOCKED.errorCode,
    );
  }
  return { source: src, dispatchMode: dispatchModeRaw.slice(0, 32) };
}

export async function insertWhatsappLogRow(
  manager: EntityManager,
  params: {
    id: string;
    libraryId: string;
    branchId: string;
    memberId: string | null;
    templateId: string | null;
    recipientPhone: string;
    status: 'QUEUED' | 'SENT';
    messageType: string;
    dispatchMode: string;
    messageContent: string;
  },
): Promise<void> {
  const statusLiteral = params.status === 'SENT'
    ? `'SENT'::public.admin_whatsapp_logs_status_enum`
    : `'QUEUED'::public.admin_whatsapp_logs_status_enum`;
  await manager.query(
    `INSERT INTO public.admin_whatsapp_logs (
       id, library_id, branch_id, member_id, template_id, recipient_phone,
       status, message_type, dispatch_mode, message_content, revision
     ) VALUES (
       $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6,
       ${statusLiteral}, $7, $8, $9, 0
     )`,
    [
      params.id,
      params.libraryId,
      params.branchId,
      params.memberId,
      params.templateId,
      params.recipientPhone,
      params.messageType,
      params.dispatchMode,
      params.messageContent,
    ],
  );
}

export async function fetchWhatsappLogJoinedRow(
  manager: EntityManager,
  libraryId: string,
  logId: string,
  notFoundMessage: string,
): Promise<ManagerWhatsappLogRow> {
  const createdRows = (await manager.query(
    `SELECT ${WHATSAPP_LOG_SELECT_COLUMNS}
       FROM public.admin_whatsapp_logs w
       LEFT JOIN public.admin_members m
         ON m.id = w.member_id
        AND m.library_id = w.library_id
        AND m.branch_id = w.branch_id
        AND m.deleted_at IS NULL
      WHERE w.library_id = $1::uuid AND w.id = $2::uuid AND w.deleted_at IS NULL`,
    [libraryId, logId],
  )) as ManagerWhatsappLogRow[];
  if (!createdRows[0]) {
    throw new ManagerCommunicationWhatsappLogsNotFoundException(notFoundMessage);
  }
  return createdRows[0];
}

export async function enqueueBulkWhatsappOutboxEvent(
  manager: EntityManager,
  libraryId: string,
  branchId: string,
  logId: string,
  memberId: string | null,
  recipientPhone: string,
  messageType: string,
  content: string,
): Promise<void> {
  await manager.query(
    `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
     VALUES ($1::uuid, $2::uuid, 'COMMUNICATION.WHATSAPP_LOG.DISPATCHED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      logId,
      JSON.stringify({ libraryId, branchId, logId, memberId, recipientPhone, messageType, dispatchMode: 'AUTO_API_BULK', message: content }),
    ],
  );
}
