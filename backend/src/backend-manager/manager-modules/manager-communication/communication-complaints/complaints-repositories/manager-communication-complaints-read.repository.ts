// RESPONSIBILITY: Concern-split parameterized SQL read repository for manager complaints (Rules 7, 0G, 29, 71, 95).
// FLOW: ManagerCommunicationComplaintsService -> ManagerCommunicationComplaintsReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_COMPLAINTS_DEFAULT_TIMEZONE } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-constants/manager-communication-complaints.constants.js';
import { ManagerCommunicationComplaintsMapper } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-mappers/manager-communication-complaints.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerCommunicationComplaintDomain } from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-domain/manager-communication-complaints.domain.js';
import type {
  ManagerComplaintKpisResult,
  ManagerComplaintListFilters,
  ManagerComplaintListResult,
  ManagerComplaintMemberOption,
} from '@/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-types/manager-communication-complaints.types.js';

const UUID_REGEX = `^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`;
const RESOLVED_BY_EXPR = `COALESCE(
  (SELECT NULLIF(BTRIM(st.name), '') FROM public.admin_staff st
    WHERE st.library_id = c.library_id AND st.deleted_at IS NULL AND c.resolved_by ~* '${UUID_REGEX}'
      AND (st.id::text = c.resolved_by OR st.master_user_id::text = c.resolved_by) LIMIT 1),
  (SELECT NULLIF(BTRIM(u.display_name), '') FROM public.users u
    WHERE u.deleted_at IS NULL AND c.resolved_by ~* '${UUID_REGEX}' AND u.id::text = c.resolved_by LIMIT 1),
  (SELECT NULLIF(BTRIM(u.email), '') FROM public.users u
    WHERE u.deleted_at IS NULL AND c.resolved_by ~* '${UUID_REGEX}' AND u.id::text = c.resolved_by LIMIT 1),
  c.resolved_by) AS "resolvedBy"`;

const COMPLAINT_SELECT_COLS = `
  c.id::text AS id, c.branch_id::text AS "branchId",
  CASE WHEN c.anonymous THEN NULL ELSE c.member_id::text END AS "memberId",
  CASE WHEN c.anonymous THEN 'Anonymous' ELSE COALESCE(m.name, c.student_name) END AS "studentName",
  CASE WHEN c.anonymous THEN NULL ELSE m.member_code END AS "smartId",
  c.anonymous, c.subject, c.description, c.status::text AS status, c.priority::text AS priority,
  c.category, c.is_escalated_to_hq AS "isEscalatedToHq",
  CASE WHEN c.anonymous THEN NULL ELSE c.seat_number END AS "seatNumber",
  CASE WHEN c.anonymous THEN NULL ELSE c.student_phone END AS "studentPhone",
  ${RESOLVED_BY_EXPR}, c.resolved_date::text AS "resolvedDate",
  c.resolved_note AS "resolvedNote", c.revision AS revision, c.created_at::text AS "createdAt"`;

/**
 * [Scope: TENANT_DB] Read-only queries across admin_complaints, admin_members, admin_seats, admin_shifts, branches, and libraries timezone.
 */
@Injectable()
export class ManagerCommunicationComplaintsReadRepository {
  /**
   * Resolves the current YYYY-MM-DD business date in the tenant IANA timezone (Rules 71, 124).
   */
  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT (NOW() AT TIME ZONE COALESCE(
         (SELECT NULLIF(TRIM(l.timezone), '') FROM public.libraries l WHERE l.id = $1::uuid AND l.deleted_at IS NULL LIMIT 1),
         $2::text
       ))::date::text AS "businessDate"`,
      [libraryId, MANAGER_COMPLAINTS_DEFAULT_TIMEZONE],
    )) as Array<{ businessDate?: string }>;
    return rows[0]?.businessDate ?? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  }

  /**
   * Checks whether a branch UUID belongs to the authenticated library tenant.
   */
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS found FROM public.branches
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, branchId],
    )) as Array<{ found: number }>;
    return rows.length > 0;
  }

  /**
   * Lists paginated complaints scoped strictly by libraryId and optional/forced branchId, masking anonymous submitters.
   */
  async listComplaints(
    manager: EntityManager,
    libraryId: string,
    query: ManagerComplaintListFilters,
  ): Promise<ManagerComplaintListResult> {
    const params: unknown[] = [libraryId];
    let where = `c.library_id = $1::uuid AND c.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND c.branch_id = $${params.length}::uuid`;
    }
    if (query.status) {
      if (query.status === 'ESCALATED') {
        where += ` AND c.is_escalated_to_hq = true`;
      } else {
        params.push(query.status);
        where += ` AND c.status::text = $${params.length}::text`;
      }
    }
    const category = query.category?.trim();
    if (category) {
      params.push(category);
      where += ` AND LOWER(COALESCE(c.category, '')) = LOWER($${params.length}::text)`;
    }
    const search = query.search?.trim();
    if (search) {
      params.push(`%${search.replace(/[%_\\]/g, '\\$&')}%`);
      const idx = params.length;
      // Preserve anonymous privacy: never match student_name or linked member name when anonymous = true.
      where += ` AND (c.subject ILIKE $${idx} ESCAPE '\\' OR c.description ILIKE $${idx} ESCAPE '\\' OR (c.anonymous = false AND (COALESCE(m.name, '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(c.student_name, '') ILIKE $${idx} ESCAPE '\\')))`;
    }
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const fromJoin = `FROM public.admin_complaints c
           LEFT JOIN public.admin_members m
             ON m.id = c.member_id AND m.library_id = c.library_id AND m.branch_id = c.branch_id AND m.deleted_at IS NULL`;
    const [countRows, rows] = await Promise.all([
      manager.query(`SELECT COUNT(*)::int AS total ${fromJoin} WHERE ${where}`, params) as Promise<Array<{ total: number }>>,
      manager.query(
        `SELECT ${COMPLAINT_SELECT_COLS}
           ${fromJoin}
          WHERE ${where}
          ORDER BY c.created_at DESC, c.id DESC
          LIMIT $${params.length + 1}::int OFFSET $${params.length + 2}::int`,
        [...params, limit, offset],
      ) as Promise<ManagerCommunicationComplaintDomain[]>,
    ]);

    return {
      items: rows.map((row) => ManagerCommunicationComplaintsMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  /**
   * Computes tenant/branch-scoped SQL KPI counts for manager complaints.
   */
  async getKpis(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerComplaintKpisResult> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    const rows = (await manager.query(
      `SELECT
         COUNT(*)::int AS "totalCount",
         COUNT(*) FILTER (WHERE status::text = 'OPEN')::int AS "openCount",
         COUNT(*) FILTER (WHERE status::text = 'IN_PROGRESS')::int AS "inProgressCount",
         COUNT(*) FILTER (WHERE status::text = 'RESOLVED')::int AS "resolvedCount",
         COUNT(*) FILTER (WHERE is_escalated_to_hq = true)::int AS "escalatedCount",
         COUNT(*) FILTER (WHERE status::text IN ('OPEN', 'IN_PROGRESS') AND priority::text IN ('HIGH', 'URGENT'))::int AS "urgentOpenCount"
       FROM public.admin_complaints
       WHERE ${where}`,
      params,
    )) as Array<Record<string, unknown>>;
    const row = rows[0] ?? {};
    return {
      totalCount: Number(row.totalCount ?? 0),
      openCount: Number(row.openCount ?? 0),
      inProgressCount: Number(row.inProgressCount ?? 0),
      resolvedCount: Number(row.resolvedCount ?? 0),
      escalatedCount: Number(row.escalatedCount ?? 0),
      urgentOpenCount: Number(row.urgentOpenCount ?? 0),
    };
  }

  /**
   * Loads a single complaint scoped strictly by libraryId and optional/forced branchId.
   */
  async findById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId?: string,
  ): Promise<ManagerCommunicationComplaintDomain | undefined> {
    const rows = (await manager.query(
      `SELECT ${COMPLAINT_SELECT_COLS}
         FROM public.admin_complaints c
         LEFT JOIN public.admin_members m
           ON m.id = c.member_id AND m.library_id = c.library_id AND m.branch_id = c.branch_id AND m.deleted_at IS NULL
        WHERE c.library_id = $1::uuid AND c.id = $2::uuid
          AND ($3::uuid IS NULL OR c.branch_id = $3::uuid)
          AND c.deleted_at IS NULL LIMIT 1`,
      [libraryId, id, branchId ?? null],
    )) as ManagerCommunicationComplaintDomain[];
    return rows[0] ? ManagerCommunicationComplaintsMapper.toDomain(rows[0]) : undefined;
  }

  /**
   * Loads unmasked contact phone for an explicit single-complaint WhatsApp action (strict tenant/branch scope, anonymous redacted).
   */
  async findContactById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    branchId?: string,
  ): Promise<{ id: string; studentPhone: string | null } | undefined> {
    const rows = (await manager.query(
      `SELECT c.id::text AS id,
              CASE WHEN c.anonymous THEN NULL ELSE c.student_phone END AS "studentPhone"
         FROM public.admin_complaints c
        WHERE c.library_id = $1::uuid AND c.id = $2::uuid
          AND ($3::uuid IS NULL OR c.branch_id = $3::uuid)
          AND c.deleted_at IS NULL LIMIT 1`,
      [libraryId, id, branchId ?? null],
    )) as Array<{ id: string; studentPhone: string | null }>;
    return rows[0];
  }

  /**
   * Lists branch-scoped member options with masked phones, optional search, and bounded limit <= 100.
   */
  async listMemberOptions(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
    search?: string,
    limit?: number,
  ): Promise<ManagerComplaintMemberOption[]> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    const q = search?.trim();
    if (q) {
      params.push(`%${q.replace(/[%_\\]/g, '\\$&')}%`);
      where += ` AND (m.name ILIKE $${params.length} ESCAPE '\\' OR COALESCE(m.member_code, '') ILIKE $${params.length} ESCAPE '\\')`;
    }
    const boundedLimit = Math.min(100, Math.max(1, Number(limit ?? 50)));
    params.push(boundedLimit);
    return (await manager.query(
      `SELECT m.id::text AS id, m.member_code AS "memberCode", m.name,
              CASE
                WHEN m.phone IS NULL OR LENGTH(REGEXP_REPLACE(m.phone, '\\D', '', 'g')) < 4 THEN NULL
                ELSE '••••••' || RIGHT(REGEXP_REPLACE(m.phone, '\\D', '', 'g'), 4)
              END AS phone,
              s.seat_code AS "seatCode", sh.name AS "shiftName", m.status::text AS status
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
         LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE ${where}
        ORDER BY m.name ASC, m.id ASC
        LIMIT $${params.length}::int`,
      params,
    )) as ManagerComplaintMemberOption[];
  }
}
