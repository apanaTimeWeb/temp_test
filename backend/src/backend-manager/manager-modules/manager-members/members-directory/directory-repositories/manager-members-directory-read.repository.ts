// RESPONSIBILITY: Read-only parameterized SQL queries for directory list, detail, edit options, and tenant date.
// FLOW: service | write repo -> ManagerMembersDirectoryReadRepository -> PostgreSQL

import path from 'node:path';

import { Injectable } from '@nestjs/common';

import { readScopedFile, resolveLibraryStorageDir, resolveUploadRoot } from '@/core/storage/core-local-file-storage.service.js';

import { MANAGER_MEMBERS_DIRECTORY_LIMITS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants.js';
import {
  ManagerMembersDirectoryForbiddenException,
  ManagerMembersDirectoryNotFoundException,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-exceptions/manager-members-directory.exceptions.js';
import {
  ManagerMembersDirectoryMapper,
  parseSafeDirectoryMinor,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-mappers/manager-members-directory.mapper.js';
import {
  DIR_JOINS_SQL,
  DIR_SELECT_SQL,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerMembersDirectoryDomain } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain.js';
import type {
  ManagerDirectoryActorContext,
  ManagerDirectoryEditOptions,
  ManagerDirectoryListFilters,
  ManagerDirectorySqlRow,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types.js';

@Injectable()
export class ManagerMembersDirectoryReadRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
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

  async listMembers(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerDirectoryListFilters,
    includeSummary = true,
  ): Promise<{
    items: ManagerMembersDirectoryDomain[];
    total: number;
    page: number;
    limit: number;
    summary?: { totalCount: number; activeCount: number; expiredCount: number; suspendedCount: number };
  }> {
    const baseParams: unknown[] = [libraryId];
    let baseWhere = `m.library_id = $1::uuid AND m.deleted_at IS NULL`;
    if (filters.branchId) {
      baseParams.push(filters.branchId);
      baseWhere += ` AND m.branch_id = $${baseParams.length}::uuid`;
    }
    if (filters.search) {
      const trimmedSearch = filters.search.trim();
      const escaped = trimmedSearch.replace(/[%_\\]/g, '\\$&');
      baseParams.push(`%${escaped}%`);
      const likeIdx = baseParams.length;
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmedSearch)) {
        baseParams.push(trimmedSearch.toLowerCase());
        baseWhere += ` AND (m.name ILIKE $${likeIdx} ESCAPE '\\' OR m.phone ILIKE $${likeIdx} ESCAPE '\\' OR m.member_code ILIKE $${likeIdx} ESCAPE '\\' OR m.id = $${baseParams.length}::uuid)`;
      } else {
        baseWhere += ` AND (m.name ILIKE $${likeIdx} ESCAPE '\\' OR m.phone ILIKE $${likeIdx} ESCAPE '\\' OR m.member_code ILIKE $${likeIdx} ESCAPE '\\')`;
      }
    }
    if (filters.plan) {
      baseParams.push(filters.plan);
      baseWhere += ` AND LOWER(COALESCE(pl.name, m.category, '')) = LOWER($${baseParams.length})`;
    }
    if (filters.shift) {
      const shiftTokens = filters.shift.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      if (shiftTokens.length > 0) {
        baseParams.push(shiftTokens);
        const shiftIdx = baseParams.length;
        baseWhere += ` AND (LOWER(COALESCE(sh.name, '')) = ANY($${shiftIdx}::text[]) OR EXISTS (
          SELECT 1 FROM public.admin_shifts ashf
           WHERE ashf.library_id = m.library_id AND ashf.branch_id = m.branch_id AND ashf.deleted_at IS NULL
             AND ashf.id = ANY(COALESCE(m.additional_shift_ids, ARRAY[]::uuid[]))
             AND LOWER(ashf.name) = ANY($${shiftIdx}::text[])
        ))`;
      }
    }
    if (filters.gender) {
      baseParams.push(filters.gender);
      baseWhere += ` AND LOWER(COALESCE(m.gender, '')) = LOWER($${baseParams.length})`;
    }
    if (filters.expiringWithinDays !== undefined && filters.expiringWithinDays >= 0) {
      const businessDate = await this.resolveTenantBusinessDate(manager, libraryId);
      baseParams.push(businessDate, filters.expiringWithinDays);
      baseWhere += ` AND m.expiry_date >= $${baseParams.length - 1}::date AND m.expiry_date <= $${baseParams.length - 1}::date + ($${baseParams.length}::int * INTERVAL '1 day')`;
    }
    if (filters.joinDateFrom) {
      baseParams.push(filters.joinDateFrom);
      baseWhere += ` AND m.join_date >= $${baseParams.length}::date`;
    }
    if (filters.joinDateTo) {
      baseParams.push(filters.joinDateTo);
      baseWhere += ` AND m.join_date <= $${baseParams.length}::date`;
    }
    const params: unknown[] = [...baseParams];
    let where = baseWhere;
    if (filters.status) {
      params.push(filters.status);
      where += ` AND m.status = $${params.length}::public.admin_members_status_enum`;
    }
    const page = Math.max(1, filters.page ?? 1);
    const limit = Math.min(MANAGER_MEMBERS_DIRECTORY_LIMITS.LIST_LIMIT_MAX, Math.max(1, filters.limit ?? 25));

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${DIR_JOINS_SQL} WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;
    let summary: { totalCount: number; activeCount: number; expiredCount: number; suspendedCount: number } | undefined;
    if (includeSummary) {
      const sRows = (await manager.query(
        `SELECT COUNT(*)::int AS all_count,
                COUNT(*) FILTER (WHERE m.status::text = 'ACTIVE')::int AS active_count,
                COUNT(*) FILTER (WHERE m.status::text = 'EXPIRED')::int AS expired_count,
                COUNT(*) FILTER (WHERE m.status::text = 'SUSPENDED')::int AS suspended_count
           ${DIR_JOINS_SQL} WHERE ${baseWhere}`,
        baseParams,
      )) as Array<{ all_count?: number | string; active_count?: number | string; expired_count?: number | string; suspended_count?: number | string }>;
      const s = sRows[0];
      if (s && ('active_count' in s || 'all_count' in s)) {
        summary = { totalCount: Number(s.all_count ?? 0), activeCount: Number(s.active_count ?? 0), expiredCount: Number(s.expired_count ?? 0), suspendedCount: Number(s.suspended_count ?? 0) };
      }
    }

    const rowParams = [...params, limit, (page - 1) * limit];
    const rows = (await manager.query(
      `SELECT ${DIR_SELECT_SQL} ${DIR_JOINS_SQL}
        WHERE ${where}
        ORDER BY m.created_at DESC, m.id DESC
        LIMIT $${rowParams.length - 1}::int OFFSET $${rowParams.length}::int`,
      rowParams,
    )) as ManagerDirectorySqlRow[];

    return { items: rows.map((r) => ManagerMembersDirectoryMapper.toDomain(r)), total: Number(countRows[0]?.total ?? 0), page, limit, ...(summary ? { summary } : {}) };
  }

  async getMemberById(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    actor: ManagerDirectoryActorContext = {},
  ): Promise<ManagerMembersDirectoryDomain> {
    const rows = (await manager.query(
      `SELECT ${DIR_SELECT_SQL} ${DIR_JOINS_SQL}
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL
        LIMIT 1`,
      [libraryId, memberId],
    )) as ManagerDirectorySqlRow[];
    const row = rows[0];
    if (!row) throw new ManagerMembersDirectoryNotFoundException('Member not found');
    if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersDirectoryForbiddenException('Cross-branch access denied');
    }
    return ManagerMembersDirectoryMapper.toDomain(row);
  }

  async readMemberPhoto(
    manager: EntityManager,
    libraryId: string,
    id: string,
    actor: ManagerDirectoryActorContext,
  ): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
    const rows = (await manager.query(
      `SELECT branch_id, photo_storage_key, photo_mime FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [libraryId, id],
    )) as Array<{ branch_id: string; photo_storage_key: string | null; photo_mime: string | null }>;
    const row = rows[0];
    if (!row) throw new ManagerMembersDirectoryNotFoundException('Member not found');
    if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) {
      throw new ManagerMembersDirectoryForbiddenException('Cross-branch access denied');
    }
    if (!row.photo_storage_key) throw new ManagerMembersDirectoryNotFoundException('Member photo not found');
    const legacyDir = path.resolve(resolveUploadRoot(), 'member-photos');
    const buffer = await readScopedFile(resolveLibraryStorageDir(libraryId, 'members/photos'), row.photo_storage_key, {
      legacyFallbackDir: legacyDir,
    });
    return { buffer, mimeType: row.photo_mime || 'application/octet-stream', fileName: row.photo_storage_key };
  }

  async getEditOptions(manager: EntityManager, libraryId: string, branchId?: string, includeMemberId?: string): Promise<ManagerDirectoryEditOptions> {
    const branchParams: unknown[] = branchId ? [libraryId, branchId] : [libraryId];
    const branchClause = branchId ? ' AND branch_id = $2::uuid' : '';
    const incId = includeMemberId?.trim() || null;
    const planRows = (await manager.query(
      `SELECT id, name, COALESCE(price_minor, 0)::bigint::text AS "priceMinorText", duration_days AS "durationDays"
         FROM public.admin_membership_plans
        WHERE library_id = $1::uuid AND deleted_at IS NULL
          AND (
            (
              status = 'ACTIVE'::public.admin_membership_plans_status_enum
              AND (
                $2::uuid IS NULL
                OR NULLIF(BTRIM(COALESCE(branch_applicability, '')), '') IS NULL
                OR LOWER(BTRIM(branch_applicability)) IN ('all', 'all branches')
                OR LOWER(BTRIM(branch_applicability)) = LOWER($2::text)
                OR LOWER(BTRIM(branch_applicability)) = COALESCE((SELECT LOWER(BTRIM(b.name)) FROM public.branches b WHERE b.id = $2::uuid AND b.library_id = $1::uuid AND b.deleted_at IS NULL LIMIT 1), '')
              )
            )
            OR ($3::uuid IS NOT NULL AND id = (SELECT m.plan_id FROM public.admin_members m WHERE m.id = $3::uuid AND m.library_id = $1::uuid AND m.deleted_at IS NULL LIMIT 1))
          )
        ORDER BY price_minor ASC, id ASC LIMIT 200`,
      [libraryId, branchId ?? null, incId],
    )) as Array<{ id: string; name: string; priceMinorText: string; durationDays: number }>;
    const shiftParams: unknown[] = branchId ? [libraryId, branchId, incId] : [libraryId, incId];
    const shiftBranchClause = branchId ? ' AND branch_id = $2::uuid' : '';
    const shiftIncIdx = branchId ? 3 : 2;
    const shifts = (await manager.query(
      `SELECT id, name, start_time::text AS "startTime", end_time::text AS "endTime"
         FROM public.admin_shifts
        WHERE library_id = $1::uuid AND deleted_at IS NULL${shiftBranchClause}
          AND (
            active = true
            OR ($${shiftIncIdx}::uuid IS NOT NULL AND EXISTS (
              SELECT 1 FROM public.admin_members m
               WHERE m.id = $${shiftIncIdx}::uuid AND m.library_id = $1::uuid AND m.deleted_at IS NULL
                 AND (m.shift_id = public.admin_shifts.id OR public.admin_shifts.id = ANY(COALESCE(m.additional_shift_ids, '{}'::uuid[])))
            ))
          )
        ORDER BY start_time ASC, id ASC LIMIT 200`,
      shiftParams,
    )) as Array<{ id: string; name: string; startTime?: string | null; endTime?: string | null }>;
    const shiftNameById = new Map(shifts.map((s) => [s.id.toLowerCase(), s.name]));
    const seatRows = (await manager.query(
      `SELECT id, seat_code AS "seatCode" FROM public.admin_seats
        WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text NOT IN ('MAINTENANCE', 'BROKEN')${branchClause}
        ORDER BY CASE WHEN seat_code ~ '[0-9]+$' THEN REGEXP_REPLACE(seat_code, '[0-9]+$', '') ELSE seat_code END ASC, CASE WHEN seat_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(seat_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST, seat_code ASC, id ASC LIMIT 1000`,
      branchParams,
    )) as Array<{ id: string; seatCode: string }>;
    const occRows = (await manager.query(
      `SELECT m.seat_id::text AS "seatId", m.id::text AS "memberId", m.name AS "memberName", m.shift_id::text AS "shiftId", m.additional_shift_ids AS "extraIds"
         FROM public.admin_members m
        WHERE m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE'::public.admin_members_status_enum AND m.seat_id IS NOT NULL${branchId ? ' AND m.branch_id = $2::uuid' : ''}`,
      branchParams,
    )) as Array<{ seatId: string; memberId: string; memberName: string; shiftId: string | null; extraIds: string[] | null }>;
    const occBySeat = new Map<string, { ids: Set<string>; occupants: Array<{ shiftId: string | null; shiftName: string; memberName: string }> }>();
    for (const o of occRows) {
      if (incId && o.memberId.toLowerCase() === incId.toLowerCase()) continue;
      const bucket = occBySeat.get(o.seatId) ?? { ids: new Set<string>(), occupants: [] };
      const allSids = [o.shiftId, ...(Array.isArray(o.extraIds) ? o.extraIds : [])].filter((x): x is string => Boolean(x));
      if (allSids.length === 0) bucket.occupants.push({ shiftId: null, shiftName: 'Assigned', memberName: o.memberName });
      for (const sid of allSids) {
        bucket.ids.add(sid.toLowerCase());
        bucket.occupants.push({ shiftId: sid, shiftName: shiftNameById.get(sid.toLowerCase()) ?? 'Shift', memberName: o.memberName });
      }
      occBySeat.set(o.seatId, bucket);
    }
    const availableSeats = seatRows.map((s) => {
      const b = occBySeat.get(s.id);
      return { id: s.id, seatCode: s.seatCode, occupiedShiftIds: b ? Array.from(b.ids) : [], occupants: b ? b.occupants : [] };
    });
    const lockerParams: unknown[] = branchId ? [libraryId, branchId, incId] : [libraryId, null, incId];
    const availableLockers = (await manager.query(
      `SELECT l.id, l.locker_code AS "lockerCode" FROM public.admin_lockers l
        WHERE l.library_id = $1::uuid AND l.deleted_at IS NULL
          AND ($2::uuid IS NULL OR l.branch_id = $2::uuid)
          AND (l.status = 'FREE'::public.admin_lockers_status_enum
               OR ($3::uuid IS NOT NULL AND l.id = (SELECT m.locker_id FROM public.admin_members m WHERE m.id = $3::uuid AND m.library_id = $1::uuid AND m.deleted_at IS NULL LIMIT 1)))
        ORDER BY CASE WHEN l.locker_code ~ '[0-9]+$' THEN REGEXP_REPLACE(l.locker_code, '[0-9]+$', '') ELSE l.locker_code END ASC, CASE WHEN l.locker_code ~ '[0-9]+$' THEN NULLIF(REGEXP_REPLACE(l.locker_code, '^.*[^0-9]', ''), '')::numeric ELSE NULL END ASC NULLS LAST, l.locker_code ASC, l.id ASC LIMIT 1000`,
      lockerParams,
    )) as Array<{ id: string; lockerCode: string }>;

    return {
      plans: planRows.map((p) => ({
        id: p.id, name: p.name, priceMinor: parseSafeDirectoryMinor(p.priceMinorText, 'priceMinor'), durationDays: Number(p.durationDays ?? 0),
      })),
      shifts, availableSeats, availableLockers,
    };
  }
}
