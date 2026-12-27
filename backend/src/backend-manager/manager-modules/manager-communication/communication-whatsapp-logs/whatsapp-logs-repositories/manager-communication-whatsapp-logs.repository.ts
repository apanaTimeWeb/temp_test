// RESPONSIBILITY: Parameterized SQL write repository for re-queueing WhatsApp delivery logs with locking, audit, and outbox.
// FLOW: service -> ManagerCommunicationWhatsappLogsRepository -> PostgreSQL (admin_whatsapp_logs, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerCommunicationWhatsappLogsForbiddenException } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.js';
import { ManagerCommunicationWhatsappLogsMapper } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-mappers/manager-communication-whatsapp-logs.mapper.js';
import { recordWhatsappResendAuditAndOutbox } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-audit.helper.js';
import {
  assertResendableWhatsappSource,
  enqueueBulkWhatsappOutboxEvent,
  fetchWhatsappLogJoinedRow,
  insertWhatsappLogRow,
  isWhatsappProviderConfigured,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-write.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';
import type {
  BulkQueueManagerWhatsappDto,
  CreateManualWhatsappLogDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.js';
import type {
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

    const { source: src, dispatchMode } = assertResendableWhatsappSource(locked[0], actor);
    const newId = randomUUID();
    const recipientPhone = src.recipient_phone.slice(0, 32);
    const messageType = (src.message_type ?? 'notice').slice(0, 32);
    const providerStatus: 'NOT_CONFIGURED' | 'QUEUED' = isWhatsappProviderConfigured() ? 'QUEUED' : 'NOT_CONFIGURED';

    await insertWhatsappLogRow(manager, {
      id: newId,
      libraryId,
      branchId: src.branch_id,
      memberId: src.member_id,
      templateId: src.template_id,
      recipientPhone,
      status: 'QUEUED',
      messageType,
      dispatchMode,
      messageContent: src.message_content ?? '',
    });

    const created = await fetchWhatsappLogJoinedRow(manager, libraryId, newId, 'Re-queued WhatsApp log entry not found');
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
    const providerConfigured = isWhatsappProviderConfigured();

    for (const r of dto.recipients) {
      const digits = String(r.recipientPhone ?? '').replace(/\D+/g, '').slice(0, 20);
      const content = (r.messageContent ?? dto.defaultMessageContent ?? '').trim().slice(0, 2000);
      if (digits.length < 7 || !content) {
        skippedCount += 1;
        continue;
      }
      const logId = randomUUID();
      await insertWhatsappLogRow(manager, {
        id: logId,
        libraryId,
        branchId: dto.branchId,
        memberId: r.memberId ?? null,
        templateId: dto.templateId ?? null,
        recipientPhone: digits,
        status: 'QUEUED',
        messageType,
        dispatchMode: 'AUTO_API_BULK',
        messageContent: content,
      });
      await enqueueBulkWhatsappOutboxEvent(manager, libraryId, dto.branchId, logId, r.memberId ?? null, digits, messageType, content);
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

    await insertWhatsappLogRow(manager, {
      id: logId,
      libraryId,
      branchId,
      memberId: dto.memberId ?? null,
      templateId: dto.templateId ?? null,
      recipientPhone: digits,
      status,
      messageType,
      dispatchMode: 'MANUAL_FREE_WEB',
      messageContent: content,
    });
    const created = await fetchWhatsappLogJoinedRow(manager, libraryId, logId, 'Created manual WhatsApp log entry not found');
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
