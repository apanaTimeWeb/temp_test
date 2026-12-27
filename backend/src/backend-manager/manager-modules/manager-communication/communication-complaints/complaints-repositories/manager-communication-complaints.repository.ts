// RESPONSIBILITY: Concern-split transactional write repository for manager member complaints (Rules 7, 0G, 41, 95).
// FLOW: ManagerCommunicationComplaintsService -> ManagerCommunicationComplaintsRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_COMPLAINTS_DEFAULT_CATEGORY,
  MANAGER_COMPLAINT_PRIORITY_TO_DB,
  ManagerComplaintDbPriority,
  ManagerComplaintDbStatus,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';
import {
  ManagerCommunicationComplaintsConflictException,
  ManagerCommunicationComplaintsForbiddenException,
  ManagerCommunicationComplaintsNotFoundException,
  ManagerCommunicationComplaintsValidationException,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-exceptions/manager-communication-complaints.exceptions.js';
import { ManagerCommunicationComplaintsReadRepository } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';
import type {
  CreateManagerComplaintDto,
  ResolveManagerComplaintDto,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-dto/manager-communication-complaints.dto.js';
import type { ManagerComplaintResolveOutcome } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-types/manager-communication-complaints.types.js';

const ALLOWED_COMPLAINT_TRANSITIONS: Readonly<Record<string, ReadonlySet<string>>> = {
  OPEN: new Set(['OPEN', 'IN_PROGRESS', 'RESOLVED']),
  IN_PROGRESS: new Set(['OPEN', 'IN_PROGRESS', 'RESOLVED']),
  RESOLVED: new Set(['OPEN', 'IN_PROGRESS']),
};

/** [Scope: TENANT_DB] Transactional writes on public.admin_complaints (owner: backend-admin). */
@Injectable()
export class ManagerCommunicationComplaintsRepository {
  constructor(private readonly readRepository: ManagerCommunicationComplaintsReadRepository) {}

  private async resolveBranchAndMember(
    manager: EntityManager,
    libraryId: string,
    requestedBranchId?: string,
    memberId?: string,
  ): Promise<{ branchId: string; memberPhone: string | null; memberName: string | null; seatCode: string | null }> {
    let memberBranchId: string | null = null;
    let memberPhone: string | null = null;
    let memberName: string | null = null;
    let seatCode: string | null = null;

    if (memberId) {
      const mRows = (await manager.query(
        `SELECT m.branch_id::text AS branch_id, m.phone, m.name, s.seat_code
           FROM public.admin_members m
           LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
          WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL
          LIMIT 1`,
        [libraryId, memberId],
      )) as Array<{ branch_id: string; phone: string | null; name: string | null; seat_code: string | null }>;
      const m = mRows[0];
      if (!m) throw new ManagerCommunicationComplaintsValidationException('Selected member does not exist in this library');
      if (requestedBranchId && m.branch_id !== requestedBranchId) {
        throw new ManagerCommunicationComplaintsForbiddenException('Selected member belongs to a different branch.');
      }
      memberBranchId = m.branch_id;
      memberPhone = m.phone;
      memberName = m.name;
      seatCode = m.seat_code;
    }

    if (requestedBranchId) {
      const owns = await this.readRepository.branchBelongsToLibrary(manager, libraryId, requestedBranchId);
      if (!owns) throw new ManagerCommunicationComplaintsNotFoundException('Branch not found in tenant scope.');
      return { branchId: requestedBranchId, memberPhone, memberName, seatCode };
    }
    if (memberBranchId) return { branchId: memberBranchId, memberPhone, memberName, seatCode };

    throw new ManagerCommunicationComplaintsValidationException('Valid branchId UUID is required.');
  }

  /** Creates a complaint inside tenant/branch scope with live PG enum casts and anonymous privacy masking. */
  async createComplaint(
    manager: EntityManager,
    libraryId: string,
    dto: CreateManagerComplaintDto,
    scopedBranchId?: string,
  ): Promise<ManagerCommunicationComplaintDomain> {
    const resolved = await this.resolveBranchAndMember(manager, libraryId, scopedBranchId, dto.memberId);
    const id = randomUUID();
    const isAnon = Boolean(dto.anonymous);
    const dbPriority = dto.priority ? MANAGER_COMPLAINT_PRIORITY_TO_DB[dto.priority] : ManagerComplaintDbPriority.MEDIUM;
    const resolvedPhone = isAnon ? null : (dto.studentPhone?.trim() || resolved.memberPhone || null);
    const resolvedName = isAnon ? null : (resolved.memberName || dto.studentName?.trim().slice(0, 120) || null);
    const resolvedSeat = isAnon ? null : (dto.seatNumber?.trim() || resolved.seatCode || null);

    await manager.query(
      `INSERT INTO public.admin_complaints (
        id, library_id, branch_id, member_id, anonymous, student_name, subject, description,
        status, priority, category, is_escalated_to_hq, seat_number, student_phone, revision
      ) VALUES (
        $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::boolean, $6, $7, $8,
        'OPEN'::public.admin_complaints_status_enum, $9::public.admin_complaints_priority_enum,
        $10, false, $11, $12, 0
      )`,
      [
        id, libraryId, resolved.branchId, isAnon ? null : (dto.memberId ?? null), isAnon, resolvedName,
        dto.subject.trim().slice(0, 160), dto.description.trim(), dbPriority,
        dto.category?.trim() || MANAGER_COMPLAINTS_DEFAULT_CATEGORY, resolvedSeat, resolvedPhone,
      ],
    );

    const saved = await this.readRepository.findById(manager, libraryId, id, resolved.branchId);
    if (!saved) throw new ManagerCommunicationComplaintsNotFoundException('Created complaint could not be reloaded.');
    return saved;
  }

  /** Resolves, updates, or escalates a complaint with FOR UPDATE lock, explicit PG enum cast, verified actorId, and revision bump. */
  async resolveComplaint(
    manager: EntityManager,
    libraryId: string,
    id: string,
    dto: ResolveManagerComplaintDto,
    actorId: string,
    businessDate: string,
    scopedBranchId?: string,
    isOrgAdmin = false,
  ): Promise<ManagerComplaintResolveOutcome> {
    const existingRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, member_id::text AS member_id,
              student_name, student_phone, status::text AS status, anonymous,
              is_escalated_to_hq, revision, resolved_by, resolved_date::text AS resolved_date, resolved_note
         FROM public.admin_complaints
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, id, scopedBranchId ?? null],
    )) as Array<{
      id: string; branch_id: string; member_id?: string | null; student_name?: string | null; student_phone?: string | null;
      status: string; anonymous: boolean; is_escalated_to_hq?: boolean; revision?: number;
      resolved_by?: string | null; resolved_date?: string | null; resolved_note?: string | null;
    }>;

    const existing = existingRows[0];
    if (!existing) throw new ManagerCommunicationComplaintsNotFoundException('Complaint not found in tenant/branch scope.');

    if (dto.expectedRevision !== undefined && Number(existing.revision ?? 0) !== dto.expectedRevision) {
      throw new ManagerCommunicationComplaintsConflictException('Complaint was modified by another request; refresh and retry.');
    }
    if (existing.is_escalated_to_hq && !isOrgAdmin && dto.status !== 'ESCALATED') {
      throw new ManagerCommunicationComplaintsForbiddenException('HQ-escalated complaints can only be transitioned by an org admin.');
    }

    const dbStatus = dto.status === 'ESCALATED' ? ManagerComplaintDbStatus.IN_PROGRESS : dto.status;
    if (existing.status === ManagerComplaintDbStatus.RESOLVED && dbStatus === ManagerComplaintDbStatus.RESOLVED) {
      throw new ManagerCommunicationComplaintsConflictException('Complaint is already resolved; reopen it before modifying resolution.');
    }
    const allowedNext = ALLOWED_COMPLAINT_TRANSITIONS[existing.status];
    if (allowedNext && !allowedNext.has(dbStatus)) throw new ManagerCommunicationComplaintsConflictException(`Invalid complaint status transition from ${existing.status} to ${dbStatus}.`);
    const escalate = dto.status === 'ESCALATED' ? true : (dto.escalateToHq ?? null);
    const revGuard = dto.expectedRevision !== undefined ? ` AND revision = $10::int` : '';
    const updParams: unknown[] = [libraryId, id, dbStatus, dto.resolvedNote?.trim() ?? null, businessDate, escalate, actorId.slice(0, 120), existing.branch_id, existing.status];
    if (dto.expectedRevision !== undefined) updParams.push(dto.expectedRevision);

    await manager.query(
      `UPDATE public.admin_complaints
          SET status = $3::public.admin_complaints_status_enum,
              resolved_note = CASE
                WHEN $3::text = 'RESOLVED' THEN COALESCE($4, resolved_note)
                WHEN $9::text = 'RESOLVED' THEN NULL
                ELSE COALESCE($4, resolved_note)
              END,
              resolved_by = CASE WHEN $3::text = 'RESOLVED' THEN $7 ELSE NULL END,
              resolved_date = CASE WHEN $3::text = 'RESOLVED' THEN $5::date ELSE NULL END,
              is_escalated_to_hq = COALESCE($6::boolean, is_escalated_to_hq),
              revision = revision + 1,
              updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $8::uuid AND deleted_at IS NULL${revGuard}`,
      updParams,
    );

    const updated = await this.readRepository.findById(manager, libraryId, id, existing.branch_id);
    if (!updated) throw new ManagerCommunicationComplaintsNotFoundException('Updated complaint could not be reloaded.');
    return {
      complaint: updated,
      previousStatus: existing.status,
      previousIsEscalatedToHq: Boolean(existing.is_escalated_to_hq),
      previousResolvedBy: existing.resolved_by ?? null,
      previousResolvedDate: existing.resolved_date ?? null,
      previousResolvedNote: existing.resolved_note ?? null,
      internalStudentPhone: existing.anonymous ? null : (existing.student_phone?.trim() || null),
      internalStudentName: existing.anonymous ? null : (existing.student_name?.trim() || null),
      internalMemberId: existing.anonymous ? null : (existing.member_id ?? null),
    };
  }
}
