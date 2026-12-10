// RESPONSIBILITY: Parameterized SQL repository for admin_whatsapp_logs.
// FLOW: AdminCommunicationWhatsappLogsService -> AdminCommunicationWhatsappLogsRepository -> PostgreSQL (admin_whatsapp_logs, branches)

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminWhatsappLogsNotFoundException,
  AdminWhatsappLogsValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-exceptions/admin-communication-whatsapp-logs.exceptions.js';
import {
  type AdminWhatsappLogSqlRow,
  mapAdminWhatsappLogRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-mappers/admin-communication-whatsapp-logs.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminCommunicationWhatsappLogDomain,
  AdminWhatsappDeliveryStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-domain/admin-communication-whatsapp-logs.domain.js';

/**
 * [Scope: TENANT_DB] admin-communication-whatsapp-logs.repository implementation.
 */
@Injectable()
export class AdminCommunicationWhatsappLogsRepository {
  async listLogs(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    messageType?: string,
  ): Promise<AdminCommunicationWhatsappLogDomain[]> {
    const params: unknown[] = [libraryId];
    let sql = `
      SELECT l.*, b.name AS branch_name
        FROM public.admin_whatsapp_logs l
        LEFT JOIN public.branches b ON b.id = l.branch_id AND b.library_id = l.library_id AND b.deleted_at IS NULL
       WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL
    `;
    if (branchId) {
      params.push(branchId);
      sql += ` AND l.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      sql += ` AND l.status = $${params.length}`;
    }
    if (messageType) {
      params.push(messageType);
      sql += ` AND LOWER(COALESCE(l.message_type, '')) = LOWER($${params.length})`;
    }
    sql += ` ORDER BY l.created_at DESC LIMIT 500`;

    const rows = (await manager.query(sql, params)) as AdminWhatsappLogSqlRow[];
    return rows.map(mapAdminWhatsappLogRow);
  }

  async createLog(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      memberId: string | null;
      templateId: string | null;
      recipientPhone: string;
      status: AdminWhatsappDeliveryStatusType;
      messageType: string | null;
      dispatchMode: string | null;
      messageContent: string | null;
      providerMessageId: string | null;
    },
  ): Promise<AdminCommunicationWhatsappLogDomain> {
    const branchCheck = (await manager.query(
      `SELECT id FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
      [input.branchId, input.libraryId],
    )) as Array<{ id: string }>;
    if (branchCheck.length === 0) {
      throw new AdminWhatsappLogsValidationException('Referenced branchId does not exist for this gym');
    }

    const rows = (await manager.query(
      `INSERT INTO public.admin_whatsapp_logs (
        library_id, branch_id, member_id, template_id, recipient_phone,
        status, message_type, dispatch_mode, message_content, provider_message_id
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5,
        $6, $7, $8, $9, $10
      ) RETURNING *`,
      [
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
      ],
    )) as AdminWhatsappLogSqlRow[];
    return mapAdminWhatsappLogRow(rows[0]!);
  }

  async updateStatus(
    manager: EntityManager,
    libraryId: string,
    id: string,
    status: AdminWhatsappDeliveryStatusType,
    errorMessage?: string | null,
    providerMessageId?: string | null,
    branchId?: string,
  ): Promise<AdminCommunicationWhatsappLogDomain> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_whatsapp_logs
          SET status = $3,
              error_message = COALESCE($4, error_message),
              provider_message_id = COALESCE($5, provider_message_id),
              updated_at = NOW(),
              revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($6::uuid IS NULL OR branch_id = $6::uuid) AND deleted_at IS NULL
        RETURNING *`,
      [libraryId, id, status, errorMessage ?? null, providerMessageId ?? null, branchId ?? null],
    )) as AdminWhatsappLogSqlRow[];
    if (rows.length === 0) throw new AdminWhatsappLogsNotFoundException();
    return mapAdminWhatsappLogRow(rows[0]!);
  }
}
