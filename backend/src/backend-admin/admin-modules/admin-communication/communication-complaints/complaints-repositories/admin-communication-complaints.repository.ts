// RESPONSIBILITY: Parameterized SQL repository for admin_complaints.
// FLOW: AdminCommunicationComplaintsService -> AdminCommunicationComplaintsRepository -> PostgreSQL (admin_complaints, branches)

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminCommunicationComplaintsNotFoundException,
  AdminCommunicationComplaintsValidationException,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-exceptions/admin-communication-complaints.exceptions.js';
import { type AdminComplaintSqlRow, mapAdminComplaintRow } from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-mappers/admin-communication-complaints.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminCommunicationComplaintDomain,
  AdminComplaintPriorityType,
  AdminComplaintStatusType,
} from '@/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-domain/admin-communication-complaints.domain.js';

/**
 * [Scope: TENANT_DB] admin-communication-complaints.repository implementation.
 */
@Injectable()
export class AdminCommunicationComplaintsRepository {
  async listComplaints(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    priority?: string,
    escalated?: boolean,
    page = 1,
    limit = 50,
    search?: string,
  ): Promise<{ items: AdminCommunicationComplaintDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let filterSql = '';
    if (branchId) {
      params.push(branchId);
      filterSql += ` AND c.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      filterSql += ` AND c.status = $${params.length}`;
    }
    if (priority) {
      params.push(priority);
      filterSql += ` AND c.priority = $${params.length}`;
    }
    if (escalated !== undefined) {
      params.push(escalated);
      filterSql += ` AND c.is_escalated_to_hq = $${params.length}`;
    }
    if (search?.trim()) {
      params.push(`%${search.trim()}%`);
      const idx = `$${params.length}`;
      filterSql += ` AND (c.subject ILIKE ${idx} OR c.description ILIKE ${idx} OR COALESCE(c.seat_number, '') ILIKE ${idx} OR COALESCE(c.student_name, '') ILIKE ${idx} OR COALESCE(c.student_phone, '') ILIKE ${idx} OR COALESCE(b.name, '') ILIKE ${idx})`;
    }

    const safePage = Number.isSafeInteger(page) && page >= 1 ? page : 1;
    const safeLimit = Number.isSafeInteger(limit) ? Math.min(100, Math.max(1, limit)) : 50;
    const offset = (safePage - 1) * safeLimit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_complaints c
         LEFT JOIN public.branches b ON b.id = c.branch_id AND b.library_id = c.library_id AND b.deleted_at IS NULL
        WHERE c.library_id = $1::uuid AND c.deleted_at IS NULL${filterSql}`,
      params,
    )) as Array<{ total?: number }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT c.*, b.name AS branch_name
         FROM public.admin_complaints c
         LEFT JOIN public.branches b ON b.id = c.branch_id AND b.library_id = c.library_id AND b.deleted_at IS NULL
        WHERE c.library_id = $1::uuid AND c.deleted_at IS NULL${filterSql}
        ORDER BY c.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, safeLimit, offset],
    )) as AdminComplaintSqlRow[];
    return { items: rows.map(mapAdminComplaintRow), total };
  }

  async createComplaint(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      memberId: string | null;
      anonymous: boolean;
      subject: string;
      description: string;
      priority: AdminComplaintPriorityType;
      category: string | null;
      seatNumber: string | null;
      studentName?: string | null;
      studentPhone: string | null;
    },
  ): Promise<AdminCommunicationComplaintDomain> {
    const branchCheck = (await manager.query(
      `SELECT id FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL`,
      [input.branchId, input.libraryId],
    )) as Array<{ id: string }>;
    if (branchCheck.length === 0) {
      throw new AdminCommunicationComplaintsValidationException('Referenced branchId does not exist for this gym');
    }

    const rows = (await manager.query(
      `INSERT INTO public.admin_complaints (
        library_id, branch_id, member_id, anonymous, subject, description,
        status, priority, category, seat_number, student_name, student_phone
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4, $5, $6,
        'OPEN', $7, $8, $9, $10, $11
      ) RETURNING *, COALESCE((SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.library_id = library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name`,
      [
        input.libraryId,
        input.branchId,
        input.anonymous ? null : input.memberId,
        input.anonymous,
        input.subject,
        input.description,
        input.priority,
        input.category,
        input.seatNumber,
        input.anonymous ? null : (input.studentName ?? null),
        input.anonymous ? null : input.studentPhone,
      ],
    )) as AdminComplaintSqlRow[];
    return mapAdminComplaintRow(rows[0]!);
  }

  async updateStatus(
    manager: EntityManager,
    libraryId: string,
    id: string,
    input: {
      status: AdminComplaintStatusType;
      isEscalatedToHq?: boolean;
      resolvedBy?: string | null;
      resolvedNote?: string | null;
    },
    branchId?: string,
  ): Promise<AdminCommunicationComplaintDomain> {
    const sets: string[] = ['status = $3', 'updated_at = NOW()', 'revision = revision + 1'];
    const params: unknown[] = [libraryId, id, input.status];

    if (input.status === 'RESOLVED') {
      sets.push(`resolved_date = CURRENT_DATE`);
    }
    if (input.isEscalatedToHq !== undefined) {
      params.push(input.isEscalatedToHq);
      sets.push(`is_escalated_to_hq = $${params.length}`);
    }
    if (input.resolvedBy !== undefined) {
      params.push(input.resolvedBy);
      sets.push(`resolved_by = $${params.length}`);
    }
    if (input.resolvedNote !== undefined) {
      params.push(input.resolvedNote);
      sets.push(`resolved_note = $${params.length}`);
    }

    let branchPredicate = '';
    if (branchId) {
      params.push(branchId);
      branchPredicate = ` AND branch_id = $${params.length}::uuid`;
    }

    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_complaints SET ${sets.join(', ')}
        WHERE library_id = $1::uuid AND id = $2::uuid${branchPredicate} AND deleted_at IS NULL RETURNING *, COALESCE((SELECT b.name FROM public.branches b WHERE b.id = branch_id AND b.library_id = library_id AND b.deleted_at IS NULL LIMIT 1), '') AS branch_name`,
      params,
    )) as AdminComplaintSqlRow[];
    if (rows.length === 0) throw new AdminCommunicationComplaintsNotFoundException();
    return mapAdminComplaintRow(rows[0]!);
  }
}
