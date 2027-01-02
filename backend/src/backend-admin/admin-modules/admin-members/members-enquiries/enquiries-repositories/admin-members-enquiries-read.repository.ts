// RESPONSIBILITY: Parameterized read, ownership check, row-lock, and options SQL queries for admin_enquiries.
// FLOW: AdminMembersEnquiriesRepository -> read.repository.ts -> PostgreSQL

import {
  escapeEnquiryLikePattern,
  mapEnquiryRow,
  mapFollowUpRow,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-mappers/admin-members-enquiries.mapper.js';

import type { EntityManager } from 'typeorm';
import type { AdminMembersEnquiryDomain } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-domain/admin-members-enquiries.domain.js';
import type {
  AdminEnquiryDbRow,
  AdminEnquiryFollowUpDbRow,
  AdminEnquiryListFilter,
  AdminEnquiryShiftOption,
  AdminEnquiryStaffOption,
} from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-types/admin-members-enquiries.types.js';

export async function queryEnquiriesList(
  manager: EntityManager,
  filter: AdminEnquiryListFilter,
): Promise<{ items: AdminMembersEnquiryDomain[]; total: number }> {
  const params: unknown[] = [filter.libraryId];
  let whereSql = ` WHERE e.library_id = $1::uuid AND e.deleted_at IS NULL`;
  if (filter.branchId) {
    params.push(filter.branchId);
    whereSql += ` AND e.branch_id = $${params.length}::uuid`;
  }
  if (filter.status) {
    params.push(filter.status);
    whereSql += ` AND e.status::text = $${params.length}`;
  }
  if (filter.search) {
    params.push(`%${escapeEnquiryLikePattern(filter.search)}%`);
    const idx = params.length;
    whereSql += ` AND (e.name ILIKE $${idx} ESCAPE '\\' OR e.phone ILIKE $${idx} ESCAPE '\\' OR COALESCE(e.source, '') ILIKE $${idx} ESCAPE '\\')`;
  }

  const countRows = (await manager.query(
    `SELECT COUNT(*)::text AS total FROM public.admin_enquiries e${whereSql}`,
    params,
  )) as Array<{ total: string }>;
  const total = Number.parseInt(countRows[0]?.total ?? '0', 10) || 0;

  const safeLimit = Math.min(Math.max(1, Math.trunc(filter.limit)), 100);
  const offset = (Math.max(1, Math.trunc(filter.page)) - 1) * safeLimit;
  const dataParams = [...params, safeLimit, offset];

  const rows = (await manager.query(
    `SELECT e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id, b.name AS branch_name,
            e.name, e.phone, e.preferred_shift, e.source, e.handled_by, e.status::text AS status, e.lost_reason, e.notes,
            e.enquiry_date::text AS enquiry_date, e.converted_member_id::text AS converted_member_id,
            CASE WHEN e.status::text IN ('CONVERTED', 'LOST') THEN NULL ELSE lf.latest_follow_up_date END AS latest_follow_up_date,
            e.created_at
       FROM public.admin_enquiries e
       LEFT JOIN public.branches b ON b.id = e.branch_id AND b.library_id = e.library_id AND b.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT MAX(fu.follow_up_date)::text AS latest_follow_up_date
           FROM public.admin_enquiry_follow_ups fu
          WHERE fu.library_id = e.library_id AND fu.enquiry_id = e.id AND fu.deleted_at IS NULL
       ) lf ON TRUE${whereSql}
      ORDER BY e.created_at DESC, e.id DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams,
  )) as AdminEnquiryDbRow[];

  return { items: rows.map((r) => mapEnquiryRow(r)), total };
}

export async function queryEnquiryById(
  manager: EntityManager,
  libraryId: string,
  enquiryId: string,
  branchId?: string,
): Promise<AdminMembersEnquiryDomain | null> {
  const rows = (await manager.query(
    `SELECT e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id, b.name AS branch_name,
            e.name, e.phone, e.preferred_shift, e.source, e.handled_by, e.status::text AS status, e.lost_reason, e.notes,
            e.enquiry_date::text AS enquiry_date, e.converted_member_id::text AS converted_member_id,
            CASE WHEN e.status::text IN ('CONVERTED', 'LOST') THEN NULL ELSE lf.latest_follow_up_date END AS latest_follow_up_date,
            e.created_at
       FROM public.admin_enquiries e
       LEFT JOIN public.branches b ON b.id = e.branch_id AND b.library_id = e.library_id AND b.deleted_at IS NULL
       LEFT JOIN LATERAL (
         SELECT MAX(fu.follow_up_date)::text AS latest_follow_up_date
           FROM public.admin_enquiry_follow_ups fu
          WHERE fu.library_id = e.library_id AND fu.enquiry_id = e.id AND fu.deleted_at IS NULL
       ) lf ON TRUE
      WHERE e.library_id = $1::uuid AND e.id = $2::uuid
        AND ($3::uuid IS NULL OR e.branch_id = $3::uuid) AND e.deleted_at IS NULL
      LIMIT 1`,
    [libraryId, enquiryId, branchId ?? null],
  )) as AdminEnquiryDbRow[];
  if (!rows[0]) return null;

  const fuRows = (await manager.query(
    `SELECT id::text AS id, enquiry_id::text AS enquiry_id, follow_up_date::text AS follow_up_date,
            remark, by_staff_name, created_at
       FROM public.admin_enquiry_follow_ups
      WHERE library_id = $1::uuid AND enquiry_id = $2::uuid AND deleted_at IS NULL
      ORDER BY created_at DESC, id DESC`,
    [libraryId, enquiryId],
  )) as AdminEnquiryFollowUpDbRow[];

  return mapEnquiryRow(rows[0], fuRows.map(mapFollowUpRow));
}

export async function lockEnquiryForUpdate(
  manager: EntityManager,
  libraryId: string,
  enquiryId: string,
  branchId?: string,
): Promise<AdminEnquiryDbRow | null> {
  const rows = (await manager.query(
    `SELECT e.id::text AS id, e.library_id::text AS library_id, e.branch_id::text AS branch_id,
            e.name, e.phone, e.preferred_shift, e.source, e.handled_by, e.status::text AS status,
            e.lost_reason, e.notes, e.enquiry_date::text AS enquiry_date,
            e.converted_member_id::text AS converted_member_id, e.created_at
       FROM public.admin_enquiries e
      WHERE e.library_id = $1::uuid AND e.id = $2::uuid
        AND ($3::uuid IS NULL OR e.branch_id = $3::uuid) AND e.deleted_at IS NULL
      FOR UPDATE OF e`,
    [libraryId, enquiryId, branchId ?? null],
  )) as AdminEnquiryDbRow[];
  return rows[0] ?? null;
}

export async function checkBranchExists(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.branches WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId, branchId],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function checkMemberExists(manager: EntityManager, libraryId: string, memberId: string, branchId?: string): Promise<boolean> {
  const rows = (await manager.query(
    `SELECT id::text AS id FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid
        AND ($3::uuid IS NULL OR branch_id = $3::uuid)
        AND deleted_at IS NULL LIMIT 1`,
    [libraryId, memberId, branchId ?? null],
  )) as Array<{ id: string }>;
  return Boolean(rows[0]);
}

export async function queryStaffOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminEnquiryStaffOption[]> {
  const params: unknown[] = [libraryId];
  let branchFilter = '';
  if (branchId) {
    params.push(branchId);
    branchFilter = ` AND branch_id = $${params.length}::uuid`;
  }
  const rows = (await manager.query(
    `SELECT id::text AS id, name, role_label
       FROM public.admin_staff
      WHERE library_id = $1::uuid AND deleted_at IS NULL
        AND status = 'ACTIVE'::public.admin_staff_status_enum${branchFilter}
      ORDER BY name ASC, id ASC
      LIMIT 200`,
    params,
  )) as Array<{ id: string; name: string; role_label: string }>;
  return rows.map((r) => ({ id: r.id, name: r.name, roleLabel: r.role_label }));
}

export async function queryShiftOptions(
  manager: EntityManager,
  libraryId: string,
  branchId?: string,
): Promise<AdminEnquiryShiftOption[]> {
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
      ORDER BY start_time ASC, name ASC, id ASC
      LIMIT 100`,
    params,
  )) as AdminEnquiryShiftOption[];
}
