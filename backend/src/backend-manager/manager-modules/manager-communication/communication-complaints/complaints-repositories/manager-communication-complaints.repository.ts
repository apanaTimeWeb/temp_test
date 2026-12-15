// RESPONSIBILITY: Parameterized SQL repository for manager member complaints (admin_complaints).
// FLOW: ManagerCommunicationComplaintsService -> ManagerCommunicationComplaintsRepository -> PostgreSQL (admin_complaints, admin_members)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerCommunicationComplaintsNotFoundException,
  ManagerCommunicationComplaintsValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-exceptions/manager-communication-complaints.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';
import type {
  CreateManagerComplaintDto,
  ManagerComplaintsQueryDto,
  ResolveManagerComplaintDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';

/**
 * [Scope: TENANT_DB] manager-communication-complaints.repository implementation.
 */
@Injectable()
export class ManagerCommunicationComplaintsRepository {
  async listComplaints(
    manager: EntityManager,
    libraryId: string,
    query: ManagerComplaintsQueryDto,
  ): Promise<ManagerCommunicationComplaintDomain[]> {
    const params: unknown[] = [libraryId];
    let where = `c.library_id = $1::uuid AND c.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND c.branch_id = $${params.length}::uuid`;
    }
    if (query.status) {
      params.push(query.status);
      where += ` AND c.status = $${params.length}`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        c.id, c.branch_id AS "branchId", c.member_id AS "memberId",
        CASE WHEN c.anonymous THEN 'Anonymous' ELSE m.name END AS "studentName",
        CASE WHEN c.anonymous THEN NULL ELSE m.member_code END AS "smartId",
        c.anonymous, c.subject, c.description, c.status, c.priority, c.category,
        c.is_escalated_to_hq AS "isEscalatedToHq", c.seat_number AS "seatNumber",
        CASE WHEN c.anonymous THEN NULL ELSE c.student_phone END AS "studentPhone",
        c.resolved_by AS "resolvedBy",
        c.resolved_date::text AS "resolvedDate", c.resolved_note AS "resolvedNote",
        c.created_at::text AS "createdAt"
       FROM public.admin_complaints c
       LEFT JOIN public.admin_members m ON m.id = c.member_id AND m.library_id = c.library_id AND m.deleted_at IS NULL
      WHERE ${where}
      ORDER BY c.created_at DESC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as ManagerCommunicationComplaintDomain[];

    return rows;
  }

  private async findComplaintById(
    manager: EntityManager,
    libraryId: string,
    id: string,
  ): Promise<ManagerCommunicationComplaintDomain> {
    const rows = (await manager.query(
      `SELECT
        c.id, c.branch_id AS "branchId", c.member_id AS "memberId",
        CASE WHEN c.anonymous THEN 'Anonymous' ELSE m.name END AS "studentName",
        CASE WHEN c.anonymous THEN NULL ELSE m.member_code END AS "smartId",
        c.anonymous, c.subject, c.description, c.status, c.priority, c.category,
        c.is_escalated_to_hq AS "isEscalatedToHq", c.seat_number AS "seatNumber",
        CASE WHEN c.anonymous THEN NULL ELSE c.student_phone END AS "studentPhone",
        c.resolved_by AS "resolvedBy",
        c.resolved_date::text AS "resolvedDate", c.resolved_note AS "resolvedNote",
        c.created_at::text AS "createdAt"
       FROM public.admin_complaints c
       LEFT JOIN public.admin_members m ON m.id = c.member_id AND m.library_id = c.library_id AND m.deleted_at IS NULL
      WHERE c.library_id = $1::uuid AND c.id = $2::uuid AND c.deleted_at IS NULL`,
      [libraryId, id],
    )) as ManagerCommunicationComplaintDomain[];
    const row = rows[0];
    if (!row) throw new ManagerCommunicationComplaintsNotFoundException('Complaint not found');
    return row;
  }

  private async resolveComplaintBranchAndMember(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    memberId?: string,
  ): Promise<{ branchId: string; memberPhone: string | null; seatCode: string | null }> {
    let memberBranchId: string | null = null;
    let memberPhone: string | null = null;
    let seatCode: string | null = null;

    if (memberId) {
      const mRows = (await manager.query(
        `SELECT m.branch_id, m.phone, s.seat_code
           FROM public.admin_members m
           LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL
          LIMIT 1`,
        [libraryId, memberId],
      )) as Array<{ branch_id: string; phone: string | null; seat_code: string | null }>;
      const m = mRows[0];
      if (!m) {
        throw new ManagerCommunicationComplaintsValidationException('Selected member does not exist in this library');
      }
      memberBranchId = m.branch_id;
      memberPhone = m.phone;
      seatCode = m.seat_code;
    }

    if (branchId) {
      return { branchId, memberPhone, seatCode };
    }
    if (memberBranchId) {
      return { branchId: memberBranchId, memberPhone, seatCode };
    }

    const bRows = (await manager.query(
      `SELECT id FROM public.admin_branches
        WHERE library_id = $1::uuid AND deleted_at IS NULL
        ORDER BY created_at ASC
        LIMIT 1`,
      [libraryId],
    )) as Array<{ id: string }>;
    const defaultBranchId = bRows[0]?.id;
    if (!defaultBranchId) {
      throw new ManagerCommunicationComplaintsValidationException('Valid branchId UUID is required');
    }
    return { branchId: defaultBranchId, memberPhone, seatCode };
  }

  async createComplaint(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerComplaintDto,
  ): Promise<ManagerCommunicationComplaintDomain> {
    const resolved = await this.resolveComplaintBranchAndMember(manager, libraryId, dto.branchId, dto.memberId);
    const id = randomUUID();
    const resolvedPhone = dto.anonymous ? null : (dto.studentPhone?.trim() || resolved.memberPhone || null);
    const resolvedSeat = dto.seatNumber?.trim() || resolved.seatCode || null;
    await manager.query(
      `INSERT INTO public.admin_complaints (
        id, library_id, branch_id, member_id, anonymous, subject, description,
        status, priority, category, is_escalated_to_hq, seat_number, student_phone
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5, $6, $7, 'OPEN', $8, $9, false, $10, $11)`,
      [
        id,
        libraryId,
        resolved.branchId,
        dto.memberId ?? null,
        dto.anonymous ?? false,
        dto.subject.trim(),
        dto.description.trim(),
        dto.priority?.trim().toUpperCase() || 'NORMAL',
        dto.category?.trim() || 'General',
        resolvedSeat,
        resolvedPhone,
      ],
    );

    return this.findComplaintById(manager, libraryId, id);
  }

  async resolveComplaint(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: ResolveManagerComplaintDto,
  ): Promise<ManagerCommunicationComplaintDomain> {
    const today = new Date().toISOString().slice(0, 10);
    const updatedRaw = await manager.query(
      `UPDATE public.admin_complaints
          SET status = $3,
              resolved_note = COALESCE($4, resolved_note),
              resolved_by = CASE WHEN $3 = 'RESOLVED' THEN 'Manager' ELSE resolved_by END,
              resolved_date = CASE WHEN $3 = 'RESOLVED' THEN $5::date ELSE resolved_date END,
              is_escalated_to_hq = COALESCE($6, is_escalated_to_hq),
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        RETURNING branch_id`,
      [libraryId, id, dto.status, dto.resolvedNote?.trim() ?? null, today, dto.escalateToHq ?? null],
    );
    const updated = (Array.isArray(updatedRaw[0]) ? updatedRaw[0] : updatedRaw) as Array<{ branch_id: string }>;

    if (!updated[0]) throw new ManagerCommunicationComplaintsNotFoundException('Complaint not found');
    return this.findComplaintById(manager, libraryId, id);
  }

  async listMemberOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<Array<{ id: string; memberCode: string; name: string; phone: string; seatCode: string | null; shiftName: string | null; status: string }>> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    return (await manager.query(
      `SELECT
        m.id, m.member_code AS "memberCode", m.name, m.phone,
        s.seat_code AS "seatCode", sh.name AS "shiftName", m.status
       FROM public.admin_members m
       LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.name ASC
      LIMIT 200`,
      params,
    )) as Array<{ id: string; memberCode: string; name: string; phone: string; seatCode: string | null; shiftName: string | null; status: string }>;
  }
}
