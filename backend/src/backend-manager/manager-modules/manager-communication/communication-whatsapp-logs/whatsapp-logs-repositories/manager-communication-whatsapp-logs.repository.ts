// RESPONSIBILITY: Parameterized SQL repository for manager WhatsApp delivery logs (admin_whatsapp_logs).
// FLOW: ManagerCommunicationWhatsappLogsService -> ManagerCommunicationWhatsappLogsRepository -> PostgreSQL (admin_whatsapp_logs, admin_members)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerCommunicationWhatsappLogsNotFoundException } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/manager-communication-whatsapp-logs.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerWhatsappLogDomain } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-domain/manager-communication-whatsapp-logs.domain.js';
import type { ManagerWhatsappLogsQueryDto } from '@/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-dto/manager-communication-whatsapp-logs.dto.js';

/**
 * [Scope: TENANT_DB] manager-communication-whatsapp-logs.repository implementation.
 */
@Injectable()
export class ManagerCommunicationWhatsappLogsRepository {
  async listLogs(
    manager: EntityManager,
    libraryId: string,
    query: ManagerWhatsappLogsQueryDto,
  ): Promise<ManagerWhatsappLogDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `w.library_id = $1::uuid AND w.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND w.branch_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND w.status = $${params.length}`;
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where += ` AND (LOWER(COALESCE(m.name, '')) LIKE LOWER($${params.length}) OR w.recipient_phone LIKE $${params.length})`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        w.id, w.branch_id AS "branchId", w.member_id AS "memberId",
        m.name AS "studentName", w.template_id AS "templateId",
        w.recipient_phone AS "recipientPhone", w.status,
        w.message_type AS "messageType", w.dispatch_mode AS "dispatchMode",
        w.message_content AS "messageContent", w.error_message AS "errorMessage",
        w.created_at::text AS "createdAt"
       FROM public.admin_whatsapp_logs w
       LEFT JOIN public.admin_members m ON m.id = w.member_id AND m.library_id = w.library_id AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY w.created_at DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerWhatsappLogDomain[];

    return rows;
  }

  async resendMessage(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerWhatsappLogDomain> {
    const existing = (await manager.query(
      `SELECT branch_id, member_id, template_id, recipient_phone, message_type, dispatch_mode, message_content
         FROM public.admin_whatsapp_logs
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, id],
    )) as Array<{
      branch_id: string;
      member_id: string | null;
      template_id: string | null;
      recipient_phone: string;
      message_type: string;
      dispatch_mode: string;
      message_content: string;
    }>;

    const src = existing[0];
    if (!src) throw new ManagerCommunicationWhatsappLogsNotFoundException('WhatsApp log entry not found');

    const newId = randomUUID();
    await manager.query(
      `INSERT INTO public.admin_whatsapp_logs (
        id, library_id, branch_id, member_id, template_id, recipient_phone,
        status, message_type, dispatch_mode, message_content
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6, 'QUEUED', $7, $8, $9)`,
      [
        newId,
        libraryId,
        src.branch_id,
        src.member_id,
        src.template_id,
        src.recipient_phone,
        src.message_type,
        src.dispatch_mode,
        src.message_content,
      ],
    );

    const createdRows = (await manager.query(
      `SELECT
        w.id, w.branch_id AS "branchId", w.member_id AS "memberId",
        m.name AS "studentName", w.template_id AS "templateId",
        w.recipient_phone AS "recipientPhone", w.status,
        w.message_type AS "messageType", w.dispatch_mode AS "dispatchMode",
        w.message_content AS "messageContent", w.error_message AS "errorMessage",
        w.created_at::text AS "createdAt"
       FROM public.admin_whatsapp_logs w
       LEFT JOIN public.admin_members m ON m.id = w.member_id AND m.library_id = w.library_id AND m.deleted_at IS NULL
      WHERE w.library_id = $1::uuid AND w.id = $2::uuid AND w.deleted_at IS NULL`,
      [libraryId, newId],
    )) as ManagerWhatsappLogDomain[];
    const created = createdRows[0];
    if (!created) throw new ManagerCommunicationWhatsappLogsNotFoundException('Re-queued WhatsApp log entry not found');
    return created;
  }
}
