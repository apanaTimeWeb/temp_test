// RESPONSIBILITY: Parameterized read-only SQL base repository for manager CRM enquiries and branch scope.
// FLOW: ManagerMembersEnquiriesRepository -> ManagerMembersEnquiriesRepositoryBase -> PostgreSQL

import { MANAGER_MEMBERS_ENQUIRIES_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-constants/manager-members-enquiries.constants.js';
import {
  ManagerMembersEnquiriesForbiddenException,
  ManagerMembersEnquiriesNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-exceptions/manager-members-enquiries.exceptions.js';
import { ManagerMembersEnquiriesMapper } from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-mappers/manager-members-enquiries.mapper.js';
import {
  ENQUIRY_SELECT_SQL,
  FOLLOW_UP_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries-audit.helper.js';
import {
  loadEnquiryBranchMeta,
  type EnquiryBranchContextResult,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-repositories/manager-members-enquiries-checks.helper.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerEnquiryDomain,
  ManagerEnquiryFollowUpDomain,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-domain/manager-members-enquiries.domain.js';
import type {
  ManagerEnquiryActorContext,
  ManagerEnquiryFollowUpSqlRow,
  ManagerEnquiryListFilters,
  ManagerEnquirySqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-types/manager-members-enquiries.types.js';

/**
 * [Scope: TENANT_DB] manager-members-enquiries-base.repository implementation.
 */
export abstract class ManagerMembersEnquiriesRepositoryBase {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async listBranchShifts(manager: EntityManager, libraryId: string, branchId?: string): Promise<Array<{ id: string; name: string; startTime: string; endTime: string }>> {
    const params: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    return (await manager.query(`SELECT id::text AS id, name, COALESCE(start_time::text, '') AS "startTime", COALESCE(end_time::text, '') AS "endTime" FROM public.admin_shifts WHERE library_id = $1::uuid AND deleted_at IS NULL AND active = true${branchId ? ' AND branch_id = $2::uuid' : ''} ORDER BY start_time ASC, name ASC LIMIT 100`, params)) as Array<{ id: string; name: string; startTime: string; endTime: string }>;
  }

  async resolveTenantBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
    const rows = (await manager.query(
      `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
         FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId],
    )) as Array<{ businessDate?: string }>;
    const raw = rows[0]?.businessDate;
    return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)
      ? raw
      : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
  }

  async getBranchContext(
    manager: EntityManager,
    libraryId: string,
    actor: ManagerEnquiryActorContext = {},
  ): Promise<EnquiryBranchContextResult> {
    let branchId: string | null = null;
    if (actor.actorBranchId) {
      if (!(await this.branchBelongsToLibrary(manager, libraryId, actor.actorBranchId))) {
        throw new ManagerMembersEnquiriesNotFoundException('Branch not found');
      }
      branchId = actor.actorBranchId;
    } else {
      const s = (await manager.query(
        `SELECT branch_id AS "branchId" FROM public.admin_branch_settings WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, branch_id ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ branchId: string }>;
      branchId = s[0]?.branchId ?? ((await manager.query(
        `SELECT id AS "branchId" FROM public.branches WHERE library_id = $1::uuid AND deleted_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ branchId: string }>)[0]?.branchId ?? null;
    }
    return branchId ? loadEnquiryBranchMeta(manager, libraryId, branchId) : { branchId: null };
  }

  async listEnquiries(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerEnquiryListFilters,
  ): Promise<{ items: ManagerEnquiryDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `library_id = $1::uuid AND deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND branch_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND status = $${params.length}`;
    }
    if (filters.search) {
      const escaped = filters.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${escaped}%`);
      where += ` AND (name ILIKE $${params.length} ESCAPE '\\' OR phone ILIKE $${params.length} ESCAPE '\\' OR COALESCE(source, '') ILIKE $${params.length} ESCAPE '\\')`;
    }
    if (filters.dateFrom) {
      params.push(filters.dateFrom);
      where += ` AND COALESCE(enquiry_date, created_at::date) >= $${params.length}::date`;
    }
    if (filters.dateTo) {
      params.push(filters.dateTo);
      where += ` AND COALESCE(enquiry_date, created_at::date) <= $${params.length}::date`;
    }

    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(
      MANAGER_MEMBERS_ENQUIRIES_LIMITS.LIST_LIMIT_MAX,
      Math.max(1, Number(filters.limit ?? 25)),
    );
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_enquiries WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;
    const total = Number(countRows[0]?.total ?? 0);

    const rows = (await manager.query(
      `SELECT ${ENQUIRY_SELECT_SQL}
         FROM public.admin_enquiries
        WHERE ${where}
        ORDER BY created_at DESC, id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerEnquirySqlRow[];

    if (rows.length === 0) return { items: [], total, page, limit };

    const enquiryIds = rows.map((r) => r.id);
    const fuParams: unknown[] = [libraryId, enquiryIds];
    let fuWhere = `library_id = $1::uuid AND enquiry_id = ANY($2::uuid[]) AND deleted_at IS NULL`;
    if (filters.branchId) {
      fuParams.push(filters.branchId);
      fuWhere += ` AND branch_id = $${fuParams.length}::uuid`;
    }

    const fuRows = (await manager.query(
      `SELECT ${FOLLOW_UP_SELECT_SQL}
         FROM public.admin_enquiry_follow_ups
        WHERE ${fuWhere}
        ORDER BY follow_up_date DESC, created_at DESC, id DESC`,
      fuParams,
    )) as ManagerEnquiryFollowUpSqlRow[];

    const byEnquiry = new Map<string, ManagerEnquiryFollowUpDomain[]>();
    for (const fu of fuRows) {
      const list = byEnquiry.get(fu.enquiry_id) ?? [];
      list.push(ManagerMembersEnquiriesMapper.toFollowUpDomain(fu));
      byEnquiry.set(fu.enquiry_id, list);
    }

    return {
      items: rows.map((r) => ManagerMembersEnquiriesMapper.toDomain(r, byEnquiry.get(r.id) ?? [])),
      total,
      page,
      limit,
    };
  }

  async getEnquiryById(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerEnquiryActorContext = {},
  ): Promise<ManagerEnquiryDomain> {
    const rows = (await manager.query(
      `SELECT ${ENQUIRY_SELECT_SQL}
         FROM public.admin_enquiries
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        LIMIT 1`,
      [libraryId, id],
    )) as ManagerEnquirySqlRow[];

    const row = rows[0];
    if (!row) throw new ManagerMembersEnquiriesNotFoundException('Enquiry not found');
    if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersEnquiriesForbiddenException('Cross-branch access denied');
    }

    const fuRows = (await manager.query(
      `SELECT ${FOLLOW_UP_SELECT_SQL}
         FROM public.admin_enquiry_follow_ups
        WHERE library_id = $1::uuid AND branch_id = $2::uuid
          AND enquiry_id = $3::uuid AND deleted_at IS NULL
        ORDER BY follow_up_date DESC, created_at DESC, id DESC`,
      [libraryId, row.branch_id, id],
    )) as ManagerEnquiryFollowUpSqlRow[];

    return ManagerMembersEnquiriesMapper.toDomain(row, fuRows.map((fu) => ManagerMembersEnquiriesMapper.toFollowUpDomain(fu)));
  }
}
