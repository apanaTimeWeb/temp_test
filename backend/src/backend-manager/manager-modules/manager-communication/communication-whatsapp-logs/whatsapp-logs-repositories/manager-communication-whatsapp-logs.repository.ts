// RESPONSIBILITY: Parameterized SQL write repository for re-queueing WhatsApp delivery logs with locking, audit, and outbox.
// FLOW: service -> ManagerCommunicationWhatsappLogsRepository -> PostgreSQL (admin_whatsapp_logs, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerCommunicationWhatsappLogsForbiddenException,
  ManagerCommunicationWhatsappLogsNotFoundException,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.js';
import { ManagerCommunicationWhatsappLogsMapper } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-mappers/manager-communication-whatsapp-logs.mapper.js';
import {
  recordWhatsappResendAuditAndOutbox,
  WHATSAPP_LOG_SELECT_COLUMNS,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';
import type {
  ManagerWhatsappLogRow,
  ManagerWhatsappLogsActorContext,
  ManagerWhatsappLogSourceRow,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-types/manager-communication-whatsapp-logs.types.js';

/**
 * [Scope: TENANT_DB] manager-communication-whatsapp-logs write repository.
 */
@Injectable()
export class ManagerCommunicationWhatsappLogsRepository {
  async resendMessage(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerWhatsappLogsActorContext,
  ): Promise<ManagerWhatsappLogDomain> {
    const locked = (await manager.query(
      `SELECT id, branch_id, member_id, template_id, recipient_phone,
              status::text AS status, message_type, dispatch_mode, message_content, revision
         FROM public.admin_whatsapp_logs
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id],
    )) as ManagerWhatsappLogSourceRow[];

    const src = locked[0];
    if (!src) {
      throw new ManagerCommunicationWhatsappLogsNotFoundException('WhatsApp log entry not found');
    }
    if (actor.actorBranchId && src.branch_id.toLowerCase() !== actor.actorBranchId.toLowerCase()) {
      throw new ManagerCommunicationWhatsappLogsForbiddenException('Cross-branch WhatsApp log resend denied');
    }

    const newId = randomUUID();
    const recipientPhone = src.recipient_phone.slice(0, 32);
    const messageType = (src.message_type ?? 'notice').slice(0, 32);
    const dispatchMode = (src.dispatch_mode ?? 'AUTO_API_SINGLE').slice(0, 32);

    await manager.query(
      `INSERT INTO public.admin_whatsapp_logs (
         id, library_id, branch_id, member_id, template_id, recipient_phone,
         status, message_type, dispatch_mode, message_content, revision
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6,
         'QUEUED'::public.admin_whatsapp_logs_status_enum, $7, $8, $9, 0
       )`,
      [
        newId,
        libraryId,
        src.branch_id,
        src.member_id,
        src.template_id,
        recipientPhone,
        messageType,
        dispatchMode,
        src.message_content ?? '',
      ],
    );

    const createdRows = (await manager.query(
      `SELECT ${WHATSAPP_LOG_SELECT_COLUMNS}
         FROM public.admin_whatsapp_logs w
         LEFT JOIN public.admin_members m
           ON m.id = w.member_id
          AND m.library_id = w.library_id
          AND m.branch_id = w.branch_id
          AND m.deleted_at IS NULL
        WHERE w.library_id = $1::uuid AND w.id = $2::uuid AND w.deleted_at IS NULL`,
      [libraryId, newId],
    )) as ManagerWhatsappLogRow[];

    const created = createdRows[0];
    if (!created) {
      throw new ManagerCommunicationWhatsappLogsNotFoundException('Re-queued WhatsApp log entry not found');
    }

    await recordWhatsappResendAuditAndOutbox(manager, {
      actor,
      libraryId,
      branchId: src.branch_id,
      sourceLogId: src.id,
      newLogId: newId,
      recipientPhone,
      messageType,
      dispatchMode,
    });

    return ManagerCommunicationWhatsappLogsMapper.toDomain(created);
  }
}
