// RESPONSIBILITY: Parameterized SQL write repository for re-queueing WhatsApp delivery logs with locking, audit, and outbox.
// FLOW: service -> ManagerCommunicationWhatsappLogsRepository -> PostgreSQL (admin_whatsapp_logs, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { MANAGER_WHATSAPP_LOGS_ERRORS } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-constants/manager-communication-whatsapp-logs.constants.js';
import {
  ManagerCommunicationWhatsappLogsConflictException,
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
  BulkQueueManagerWhatsappDto,
  CreateManualWhatsappLogDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.js';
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

    const newId = randomUUID();
    const recipientPhone = src.recipient_phone.slice(0, 32);
    const messageType = (src.message_type ?? 'notice').slice(0, 32);
    const dispatchMode = dispatchModeRaw.slice(0, 32);
    const providerConfigured = Boolean(process.env.WHATSAPP_API_URL?.trim() && process.env.WHATSAPP_ACCESS_TOKEN?.trim());
    const providerStatus: 'NOT_CONFIGURED' | 'QUEUED' = providerConfigured ? 'QUEUED' : 'NOT_CONFIGURED';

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
      providerStatus,
    });

    return { ...ManagerCommunicationWhatsappLogsMapper.toDomain(created), providerStatus };
  }

  async bulkQueueMessages(
    manager: EntityManager,
    libraryId: string,
    dto: BulkQueueManagerWhatsappDto,
    actor: ManagerWhatsappLogsActorContext,
  ): Promise<{ queuedIds: string[]; queuedCount: number; skippedCount: number; providerStatus: 'CONFIGURED' | 'PROVIDER_NOT_CONFIGURED' }> {
    if (actor.actorBranchId && dto.branchId.toLowerCase() !== actor.actorBranchId.toLowerCase()) {
      throw new ManagerCommunicationWhatsappLogsForbiddenException('Cross-branch bulk WhatsApp queue denied');
    }
    const messageType = (dto.messageType?.trim() || 'bulk_notice').slice(0, 32);
    const queuedIds: string[] = [];
    let skippedCount = 0;
    const providerConfigured = Boolean(process.env.WHATSAPP_API_URL?.trim() && process.env.WHATSAPP_ACCESS_TOKEN?.trim());
    for (const r of dto.recipients) {
      const digits = String(r.recipientPhone ?? '').replace(/\D+/g, '').slice(0, 20);
      const content = (r.messageContent ?? dto.defaultMessageContent ?? '').trim().slice(0, 2000);
      if (digits.length < 7 || !content) {
        skippedCount += 1;
        continue;
      }
      const logId = randomUUID();
      await manager.query(
        `INSERT INTO public.admin_whatsapp_logs (
           id, library_id, branch_id, member_id, template_id, recipient_phone,
           status, message_type, dispatch_mode, message_content, revision
         ) VALUES (
           $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6,
           'QUEUED'::public.admin_whatsapp_logs_status_enum, $7, 'AUTO_API_BULK', $8, 0
         )`,
        [logId, libraryId, dto.branchId, r.memberId ?? null, dto.templateId ?? null, digits, messageType, content],
      );
      await manager.query(
        `INSERT INTO public.outbox_events (id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status)
         VALUES ($1::uuid, $2::uuid, 'COMMUNICATION.WHATSAPP_LOG.DISPATCHED', $3::uuid, $4::jsonb, 1, NOW(), 0, 'PENDING')`,
        [randomUUID(), randomUUID(), logId, JSON.stringify({ libraryId, branchId: dto.branchId, logId, memberId: r.memberId ?? null, recipientPhone: digits, messageType, dispatchMode: 'AUTO_API_BULK', message: content })],
      );
      queuedIds.push(logId);
    }
    return {
      queuedIds,
      queuedCount: queuedIds.length,
      skippedCount,
      providerStatus: providerConfigured ? 'CONFIGURED' : 'PROVIDER_NOT_CONFIGURED',
    };
  }

  async logManualMessage(
    manager: EntityManager,
    libraryId: string,
    branchId: string,
    dto: CreateManualWhatsappLogDto,
    actor: ManagerWhatsappLogsActorContext,
  ): Promise<ManagerWhatsappLogDomain> {
    if (actor.actorBranchId && branchId.toLowerCase() !== actor.actorBranchId.toLowerCase()) {
      throw new ManagerCommunicationWhatsappLogsForbiddenException('Cross-branch manual WhatsApp log denied');
    }
    const logId = randomUUID();
    const digits = String(dto.recipientPhone ?? '').replace(/\D+/g, '').slice(0, 20);
    const messageType = (dto.messageType?.trim() || 'notice').toLowerCase().slice(0, 32);
    const content = dto.messageContent.trim().slice(0, 2000);
    const status = dto.status === 'SENT' ? 'SENT' : 'QUEUED';
    await manager.query(
      `INSERT INTO public.admin_whatsapp_logs (
         id, library_id, branch_id, member_id, template_id, recipient_phone,
         status, message_type, dispatch_mode, message_content, revision
       ) VALUES (
         $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6,
         $7::public.admin_whatsapp_logs_status_enum, $8, 'MANUAL_FREE_WEB', $9, 0
       )`,
      [logId, libraryId, branchId, dto.memberId ?? null, dto.templateId ?? null, digits, status, messageType, content],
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
      [libraryId, logId],
    )) as ManagerWhatsappLogRow[];
    const created = createdRows[0];
    if (!created) {
      throw new ManagerCommunicationWhatsappLogsNotFoundException('Created manual WhatsApp log entry not found');
    }
    await recordWhatsappResendAuditAndOutbox(manager, {
      actor,
      libraryId,
      branchId,
      sourceLogId: logId,
      newLogId: logId,
      recipientPhone: digits,
      messageType,
      dispatchMode: 'MANUAL_FREE_WEB',
      operation: 'WHATSAPP_LOG_MANUAL_RECORDED',
      status,
      detail: `Recorded manual WhatsApp log ${logId} (${messageType})`,
    });
    return ManagerCommunicationWhatsappLogsMapper.toDomain(created);
  }
}
