// RESPONSIBILITY: Repository for TENANT_DB admin_enquiries & admin_enquiry_follow_ups (Rule 7).
// FLOW: AdminMembersEnquiriesService -> AdminMembersEnquiriesRepository -> PostgreSQL (admin_enquiries, admin_enquiry_follow_ups, branches)

import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';

import {
  AdminMembersEnquiriesMapper,
  type AdminEnquiryDbRow,
  type AdminEnquiryFollowUpDbRow,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries.mapper.js';

import type { EntityManager } from 'typeorm';
import type {
  AdminMembersEnquiryDomain,
  AdminMembersEnquiryFollowUpDomain,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';

@Injectable()
export class AdminMembersEnquiriesRepository {
  constructor(private readonly mapper: AdminMembersEnquiriesMapper) {}

  /**
   * [Scope: TENANT_DB] Lists enquiries for tenant/branch with pagination and filters.
   */
  async listByLibraryId(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    status?: string,
    page = 1,
    limit = 25,
    search?: string,
  ): Promise<{ items: AdminMembersEnquiryDomain[]; total: number }> {
    const params: unknown[] = [libraryId];
    let whereSql = ` WHERE e.library_id = $1::uuid AND e.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      whereSql += ` AND e.branch_id = $${params.length}::uuid`;
    }
    if (status) {
      params.push(status);
      whereSql += ` AND e.status::text = $${params.length}`;
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      whereSql += ` AND (e.name ILIKE $${idx} OR e.phone ILIKE $${idx} OR COALESCE(e.source, '') ILIKE $${idx})`;
    }

    const countRows = (await manager.query(
      `SELECT COUNT(*)::text AS total FROM public.admin_enquiries e${whereSql}`,
      params,
    )) as Array<{ total: string }>;
    const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

    const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * safeLimit;
    const dataParams = [...params, safeLimit, offset];
    const limitIdx = dataParams.length - 1;
    const offsetIdx = dataParams.length;

    const rows = (await manager.query(
      `SELECT e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id, b.name AS branch_name,
              e.name, e.phone, e.preferred_shift, e.source, e.handled_by, e.status, e.lost_reason, e.notes,
              e.enquiry_date::text AS enquiry_date, e.converted_member_id::text AS converted_member_id,
              lf.latest_follow_up_date, e.created_at
       FROM public.admin_enquiries e
       LEFT JOIN public.branches b ON b.id = e.branch_id AND b.library_id = e.library_id AND b.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT MAX(fu.follow_up_date)::text AS latest_follow_up_date
           FROM public.admin_enquiry_follow_ups fu
          WHERE fu.library_id = e.library_id AND fu.enquiry_id = e.id AND fu.deleted_at IS NULL
       ) lf ON TRUE${whereSql}
       ORDER BY e.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      dataParams,
    )) as AdminEnquiryDbRow[];

    return { items: rows.map((r) => this.mapper.toDomain(r)), total };
  }

  /**
   * [Scope: TENANT_DB] Finds enquiry detail with follow-ups.
   */
  async findById(manager: EntityManager, libraryId: string, enquiryId: string, branchId?: string): Promise<AdminMembersEnquiryDomain | null> {
    const rows = (await manager.query(
      `SELECT e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id, b.name AS branch_name,
              e.name, e.phone, e.preferred_shift, e.source, e.handled_by, e.status, e.lost_reason, e.notes,
              e.enquiry_date::text AS enquiry_date, e.converted_member_id::text AS converted_member_id, e.created_at
       FROM public.admin_enquiries e
       LEFT JOIN public.branches b ON b.id = e.branch_id AND b.library_id = e.library_id AND b.deleted_at IS NULL
       WHERE e.library_id = $1::uuid AND e.id = $2::uuid AND ($3::uuid IS NULL OR e.branch_id = $3::uuid) AND e.deleted_at IS NULL
       LIMIT 1`,
      [libraryId, enquiryId, branchId ?? null],
    )) as AdminEnquiryDbRow[];
    if (!rows[0]) return null;

    const fuRows = (await manager.query(
      `SELECT id::text AS id, enquiry_id::text AS enquiry_id, follow_up_date::text AS follow_up_date,
              remark, by_staff_name, created_at
       FROM public.admin_enquiry_follow_ups
       WHERE library_id = $1::uuid AND enquiry_id = $2::uuid AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [libraryId, enquiryId],
    )) as AdminEnquiryFollowUpDbRow[];

    return this.mapper.toDomain(rows[0], fuRows.map((f) => this.mapper.toFollowUpDomain(f)));
  }

  /**
   * [Scope: TENANT_DB] Verifies branch exists for tenant.
   */
  async branchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ id: string }>;
    return Boolean(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Creates a new enquiry lead.
   */
  async createEnquiry(
    manager: EntityManager,
    input: {
      libraryId: string;
      branchId: string;
      name: string;
      phone: string;
      preferredShift: string | null;
      source: string | null;
      handledBy: string | null;
      notes: string | null;
      enquiryDate: string | null;
    },
  ): Promise<AdminMembersEnquiryDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_enquiries
        (id, library_id, branch_id, name, phone, preferred_shift, source, handled_by, status, notes, enquiry_date, revision)
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5, $6, $7, $8, 'NEW', $9, $10::date, 0)
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, phone,
                 preferred_shift, source, handled_by, status, lost_reason, notes,
                 enquiry_date::text AS enquiry_date, converted_member_id::text AS converted_member_id, created_at`,
      [
        randomUUID(),
        input.libraryId,
        input.branchId,
        input.name,
        input.phone,
        input.preferredShift,
        input.source,
        input.handledBy,
        input.notes,
        input.enquiryDate,
      ],
    )) as AdminEnquiryDbRow[];
    if (!rows[0]) throw new InternalServerErrorException('ENQUIRY_INSERT_EMPTY_RESULT');
    return this.mapper.toDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Updates enquiry status.
   */
  async updateStatus(
    manager: EntityManager,
    libraryId: string,
    enquiryId: string,
    status: string,
    lostReason: string | null,
    convertedMemberId: string | null,
    branchId?: string,
  ): Promise<AdminMembersEnquiryDomain | null> {
    const rows = extractReturningRows(await manager.query(
      `UPDATE public.admin_enquiries
       SET status = $3,
           lost_reason = CASE WHEN $3 = 'LOST' THEN COALESCE($4, lost_reason) ELSE NULL END,
           converted_member_id = COALESCE($5::uuid, converted_member_id),
           revision = revision + 1,
           updated_at = CURRENT_TIMESTAMP
       WHERE library_id = $1::uuid AND id = $2::uuid AND ($6::uuid IS NULL OR branch_id = $6::uuid) AND deleted_at IS NULL
       RETURNING id::text AS id, library_id::text AS library_id, branch_id::text AS branch_id, name, phone,
                 preferred_shift, source, handled_by, status, lost_reason, notes,
                 enquiry_date::text AS enquiry_date, converted_member_id::text AS converted_member_id, created_at`,
      [libraryId, enquiryId, status, lostReason, convertedMemberId, branchId ?? null],
    )) as AdminEnquiryDbRow[];
    return rows[0] ? this.mapper.toDomain(rows[0]) : null;
  }

  /**
   * [Scope: TENANT_DB] Appends a follow-up entry to an enquiry.
   */
  async addFollowUp(
    manager: EntityManager,
    libraryId: string,
    enquiryId: string,
    input: { followUpDate: string; remark: string; byStaff: string },
    branchId?: string,
  ): Promise<AdminMembersEnquiryFollowUpDomain> {
    const rows = (await manager.query(
      `INSERT INTO public.admin_enquiry_follow_ups
        (id, library_id, branch_id, enquiry_id, follow_up_date, remark, by_staff_name, revision)
       SELECT $1::uuid, $2::uuid, e.branch_id, $3::uuid, $4::date, $5, $6, 0
         FROM public.admin_enquiries e
        WHERE e.library_id = $2::uuid AND e.id = $3::uuid AND ($7::uuid IS NULL OR e.branch_id = $7::uuid) AND e.deleted_at IS NULL
       RETURNING id::text AS id, enquiry_id::text AS enquiry_id, follow_up_date::text AS follow_up_date,
                 remark, by_staff_name, created_at`,
      [randomUUID(), libraryId, enquiryId, input.followUpDate, input.remark, input.byStaff, branchId ?? null],
    )) as AdminEnquiryFollowUpDbRow[];
    if (!rows[0]) throw new InternalServerErrorException('FOLLOWUP_INSERT_EMPTY_RESULT');
    return this.mapper.toFollowUpDomain(rows[0]);
  }

  /**
   * [Scope: TENANT_DB] Lists active branch staff options for CRM enquiry assignment.
   */
  async listStaffOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<Array<{ id: string; name: string; roleLabel: string }>> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    const rows = (await manager.query(
      `SELECT id::text AS id, name, role_label
         FROM public.admin_staff
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status = 'ACTIVE'${branchFilter}
        ORDER BY name ASC
        LIMIT 200`,
      params,
    )) as Array<{ id: string; name: string; role_label: string }>;

    return rows.map((r) => ({ id: r.id, name: r.name, roleLabel: r.role_label }));
  }

  /**
   * [Scope: TENANT_DB] Lists active shift options for CRM enquiry intake.
   */
  async listShiftOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<Array<{ id: string; name: string; startTime: string; endTime: string }>> {
    const params: unknown[] = [libraryId];
    let branchFilter = '';
    if (branchId) {
      params.push(branchId);
      branchFilter = ` AND branch_id = $${params.length}::uuid`;
    }
    return (await manager.query(
      `SELECT id::text AS id, name, start_time AS "startTime", end_time AS "endTime"
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND active = true AND deleted_at IS NULL${branchFilter}
        ORDER BY start_time ASC, name ASC
        LIMIT 100`,
      params,
    )) as Array<{ id: string; name: string; startTime: string; endTime: string }>;
  }
}
