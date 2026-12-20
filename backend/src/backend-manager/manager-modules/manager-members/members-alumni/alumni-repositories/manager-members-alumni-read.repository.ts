// RESPONSIBILITY: Read-only parameterized SQL queries for alumni list, detail, and active member options.
// FLOW: service | write repo -> ManagerMembersAlumniReadRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_MEMBERS_ALUMNI_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-constants/manager-members-alumni.constants.js';
import {
  ManagerMembersAlumniForbiddenException,
  ManagerMembersAlumniNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-exceptions/manager-members-alumni.exceptions.js';
import {
  ManagerMembersAlumniMapper,
  minorToMajorRoundedBigInt,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-mappers/manager-members-alumni.mapper.js';
import {
  ALUMNI_JOINS_SQL,
  ALUMNI_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMembersAlumniDomain } from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-domain/manager-members-alumni.domain.js';
import type {
  ManagerAlumniActiveMemberItem,
  ManagerAlumniActiveMemberRow,
  ManagerAlumniActorContext,
  ManagerAlumniListFilters,
  ManagerAlumniSqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-alumni/alumni-types/manager-members-alumni.types.js';

@Injectable()
export class ManagerMembersAlumniReadRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async listAlumni(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerAlumniListFilters,
  ): Promise<{ items: ManagerMembersAlumniDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `a.library_id = $1::uuid AND a.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND a.branch_id = $${params.length}::uuid`;
    }
    if (filters.search) {
      params.push(`%${filters.search}%`);
      where += ` AND (LOWER(m.name) LIKE LOWER($${params.length}) OR LOWER(COALESCE(a.exam_name, '')) LIKE LOWER($${params.length}) OR LOWER(COALESCE(a.designation, '')) LIKE LOWER($${params.length}))`;
    }
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_MEMBERS_ALUMNI_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 25));

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${ALUMNI_JOINS_SQL} WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;

    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT ${ALUMNI_SELECT_SQL} ${ALUMNI_JOINS_SQL}
        WHERE ${where}
        ORDER BY a.left_date DESC, a.created_at DESC, a.id DESC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerAlumniSqlRow[];

    return {
      items: rows.map((row) => ManagerMembersAlumniMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }

  async getById(
    manager: EntityManager,
    libraryId: string,
    alumniId: string,
    actor: ManagerAlumniActorContext = {},
  ): Promise<ManagerMembersAlumniDomain> {
    const rows = (await manager.query(
      `SELECT ${ALUMNI_SELECT_SQL} ${ALUMNI_JOINS_SQL}
        WHERE a.library_id = $1::uuid AND a.id = $2::uuid AND a.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, alumniId],
    )) as ManagerAlumniSqlRow[];
    const row = rows[0];
    if (!row) throw new ManagerMembersAlumniNotFoundException('Alumni record not found');
    if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersAlumniForbiddenException('Cross-branch access denied');
    }
    return ManagerMembersAlumniMapper.toDomain(row);
  }

  async listActiveMembers(
    manager: EntityManager,
    libraryId: string,
    branchId?: string,
  ): Promise<ManagerAlumniActiveMemberItem[]> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status IN ('ACTIVE'::public.admin_members_status_enum, 'SUSPENDED'::public.admin_members_status_enum)`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    const rows = (await manager.query(
      `SELECT m.id, m.member_code AS "memberCode", m.name, m.phone, m.department, m.status::text AS status,
              s.seat_code AS seat,
              COALESCE((
                SELECT SUM(GREATEST(d.deposit_amount_minor - d.deduction_amount_minor, 0))::bigint
                  FROM public.admin_security_deposits d
                 WHERE d.library_id = m.library_id AND d.branch_id = m.branch_id
                   AND d.member_id = m.id AND d.status = 'HELD'::public.admin_security_deposits_status_enum AND d.deleted_at IS NULL
              ), 0)::bigint::text AS "heldDepositMinorText"
         FROM public.admin_members m
         LEFT JOIN public.admin_seats s
           ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
        WHERE ${where}
        ORDER BY m.name ASC, m.id ASC
        LIMIT ${MANAGER_MEMBERS_ALUMNI_LIMITS.ACTIVE_MEMBERS_LIMIT}`,
      params,
    )) as ManagerAlumniActiveMemberRow[];

    return rows.map((row) => ({
      id: row.id,
      memberCode: row.memberCode ?? '',
      name: row.name,
      phone: row.phone ?? '',
      department: row.department,
      status: row.status,
      seat: row.seat,
      securityDeposit: minorToMajorRoundedBigInt(row.heldDepositMinorText),
    }));
  }
}
