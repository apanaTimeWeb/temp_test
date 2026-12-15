// RESPONSIBILITY: Parameterized SQL repository for admin_notices.
// FLOW: AdminCommunicationNoticesService -> AdminCommunicationNoticesRepository -> PostgreSQL (admin_notices, branches)

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminCommunicationNoticesNotFoundException,
  AdminCommunicationNoticesValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-exceptions/admin-communication-notices.exceptions.js';
import { type AdminNoticeSqlRow, mapAdminNoticeRow } from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-mappers/admin-communication-notices.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminCommunicationNoticeBroadcastDomain,
  AdminCommunicationNoticeDomain,
  AdminNoticePriorityType,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices/notices-domain/admin-communication-notices.domain.js';

/**
 * [Scope: TENANT_DB] admin-communication-notices.repository implementation.
 */
@Injectable()
export class AdminCommunicationNoticesRepository {
  async listNotices(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    priority?: string,
    activeOnly?: boolean,
    page = 1,
    limit = 20,
    search?: string,
  ): Promise<{ items: AdminCommunicationNoticeDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let filterSql = '';
    if (branchId) {
      params.push(branchId);
      filterSql += ` AND n.branch_id = $${params.length}::uuid`;
    }
    if (priority) {
      params.push(priority);
      filterSql += ` AND n.priority = $${params.length}`;
    }
    if (activeOnly) {
      filterSql += ` AND n.valid_till >= CURRENT_DATE`;
    }
    if (search) {
      params.push(`%${search}%`);
      const p = `$${params.length}`;
      filterSql += ` AND (n.title ILIKE ${p} OR n.message ILIKE ${p} OR COALESCE(b.name, '') ILIKE ${p})`;
    }
    const safePage = Number.isSafeInteger(page) && page >= 1 ? page : 1;
    const safeLimit = Number.isSafeInteger(limit) ? Math.min(100, Math.max(1, limit)) : 20;
    const offset = (safePage - 1) * safeLimit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_notices n
         LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
        WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL${filterSql}`,
      params,
    )) as Array<{ total?: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT n.*, b.name AS branch_name
         FROM public.admin_notices n
         LEFT JOIN public.branches b ON b.id = n.branch_id AND b.library_id = n.library_id AND b.deleted_at IS NULL
        WHERE n.library_id = $1::uuid AND n.deleted_at IS NULL${filterSql}
        ORDER BY n.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, safeLimit, offset],
    )) as AdminNoticeSqlRow[];
    return { items: rows.map(mapAdminNoticeRow), total };
  }

  async createNotice(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      superadminNoticeId: string | null;
      title: string;
      message: string;
      validTill: string;
      priority: AdminNoticePriorityType;
      channels: string[];
    },
  ): Promise<AdminCommunicationNoticeDomain> {
    const branchCheck = (await manager.query(
      `SELECT id FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
      [input.branchId, input.libraryId],
    )) as Array<{ id: string }>;
    if (branchCheck.length === 0) {
      throw new AdminCommunicationNoticesValidationException('Referenced branchId does not exist for this library');
    }

    const rows = extractReturningRows(
      await manager.query(
        `INSERT INTO public.admin_notices (
          library_id, branch_id, superadmin_notice_id, title, message, valid_till, priority, channels
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6::date, $7, $8::jsonb)
        RETURNING *,
          (SELECT b.name FROM public.branches b WHERE b.id = admin_notices.branch_id AND b.library_id = admin_notices.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name`,
        [
          input.libraryId,
          input.branchId,
          input.superadminNoticeId,
          input.title,
          input.message,
          input.validTill,
          input.priority,
          JSON.stringify(input.channels),
        ],
      ),
    ) as AdminNoticeSqlRow[];
    return mapAdminNoticeRow(rows[0]!);
  }

  async softDeleteNotice(manager: EntityManager, libraryId: string, id: string, branchId?: string): Promise<{ id: string }> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_notices SET deleted_at = NOW(), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL RETURNING id`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string }>;
    if (rows.length === 0) throw new AdminCommunicationNoticesNotFoundException();
    return { id: rows[0]!.id };
  }

  async updateNotice(
    manager: EntityManager,
    input: {
      libraryId: string;
      id: string;
      branchId?: string;
      title?: string;
      message?: string;
      validTill?: string;
      priority?: AdminNoticePriorityType;
      channels?: string[];
      scopedBranchId?: string;
    },
  ): Promise<AdminCommunicationNoticeDomain> {
    if (input.branchId) {
      const branchCheck = (await manager.query(
        `SELECT id FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
        [input.branchId, input.libraryId],
      )) as Array<{ id: string }>;
      if (branchCheck.length === 0) {
        throw new AdminCommunicationNoticesValidationException('Referenced branchId does not exist for this library');
      }
    }

    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_notices
       SET branch_id = COALESCE($4::uuid, branch_id),
           title = COALESCE($5, title),
           message = COALESCE($6, message),
           valid_till = COALESCE($7::date, valid_till),
           priority = COALESCE($8, priority),
           channels = COALESCE($9::jsonb, channels),
           revision = revision + 1,
           updated_at = NOW()
       WHERE library_id = $1::uuid
         AND id = $2::uuid
         AND ($3::uuid IS NULL OR branch_id = $3::uuid)
         AND deleted_at IS NULL
       RETURNING *,
         (SELECT b.name FROM public.branches b WHERE b.id = admin_notices.branch_id AND b.library_id = admin_notices.library_id AND b.deleted_at IS NULL LIMIT 1) AS branch_name`,
      [
        input.libraryId,
        input.id,
        input.scopedBranchId ?? null,
        input.branchId ?? null,
        input.title ?? null,
        input.message ?? null,
        input.validTill ?? null,
        input.priority ?? null,
        input.channels ? JSON.stringify(input.channels) : null,
      ],
    )) as AdminNoticeSqlRow[];
    if (!rows[0]) throw new AdminCommunicationNoticesNotFoundException();
    return mapAdminNoticeRow(rows[0]);
  }

  async broadcastNotice(
    manager: EntityManager,
    libraryId: string,
    id: string,
    scopedBranchId?: string,
  ): Promise<AdminCommunicationNoticeBroadcastDomain> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_notices
       SET revision = revision + 1,
           updated_at = NOW()
       WHERE library_id = $1::uuid
         AND id = $2::uuid
         AND ($3::uuid IS NULL OR branch_id = $3::uuid)
         AND deleted_at IS NULL
       RETURNING id::text AS id, branch_id::text AS branch_id, title, channels, updated_at`,
      [libraryId, id, scopedBranchId ?? null],
    )) as Array<{ id: string; branch_id: string; title: string; channels: string[] | null; updated_at: Date | string }>;
    if (!rows[0]) throw new AdminCommunicationNoticesNotFoundException();

    const recipientRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
       FROM public.admin_members
       WHERE library_id = $1::uuid
         AND ($2::uuid IS NULL OR branch_id = $2::uuid)
         AND status = 'ACTIVE'
         AND deleted_at IS NULL`,
      [libraryId, scopedBranchId ?? rows[0].branch_id],
    )) as Array<{ total?: number }>;

    const rawUpdated = rows[0].updated_at;
    return {
      id: rows[0].id,
      title: rows[0].title,
      recipientCount: Number(recipientRows[0]?.total ?? 0),
      channels: Array.isArray(rows[0].channels) ? rows[0].channels : ['WHATSAPP'],
      broadcastedAt: rawUpdated instanceof Date ? rawUpdated.toISOString() : String(rawUpdated),
    };
  }
}
