// RESPONSIBILITY: Branch-scoped read SQL repository for manager seat allocation history.
// FLOW: ManagerSeatsHistoryService -> ManagerSeatsHistoryRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { MANAGER_SEATS_HISTORY_LIMITS } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-constants/manager-seats-history.constants.js';
import { ManagerSeatsHistoryMapper } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-mappers/manager-seats-history.mapper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatsHistoryRowDomain } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-domain/manager-seats-history.domain.js';
import type {
  ManagerSeatHistorySqlRow,
  ManagerSeatsHistoryFilters,
} from '@/backend-manager/manager-modules/manager-seats/seats-history/history-types/manager-seats-history.types.js';

const HISTORY_JOINS = `
  FROM public.manager_seat_allocation_history h
  JOIN public.admin_seats s
    ON s.id = h.seat_id AND s.library_id = h.library_id AND s.branch_id = h.branch_id AND s.deleted_at IS NULL
  JOIN public.admin_members m
    ON m.id = h.member_id AND m.library_id = h.library_id AND m.branch_id = h.branch_id AND m.deleted_at IS NULL
  LEFT JOIN public.admin_shifts sh
    ON sh.id = h.shift_id AND sh.library_id = h.library_id AND sh.branch_id = h.branch_id AND sh.deleted_at IS NULL
`;

/** [Scope: TENANT_DB] manager-seats-history.repository implementation. */
@Injectable()
export class ManagerSeatsHistoryRepository {
  async branchBelongsToLibrary(manager: EntityManager, libraryId: string, branchId: string): Promise<boolean> {
    const rows = (await manager.query(
      `SELECT 1 AS ok FROM public.branches WHERE id = $1::uuid AND library_id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
      [branchId, libraryId],
    )) as Array<{ ok: number }>;
    return rows.length > 0;
  }

  async listHistory(
    manager: EntityManager,
    libraryId: string,
    filters: ManagerSeatsHistoryFilters,
  ): Promise<{ items: ManagerSeatsHistoryRowDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `h.library_id = $1::uuid AND h.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND h.branch_id = $${params.length}::uuid`;
    }
    if (filters.seatId) {
      params.push(filters.seatId);
      where += ` AND h.seat_id = $${params.length}::uuid`;
    }
    if (filters.memberId) {
      params.push(filters.memberId);
      where += ` AND h.member_id = $${params.length}::uuid`;
    }
    if (filters.status) {
      params.push(filters.status);
      where += ` AND h.status = $${params.length}::public.manager_seat_allocation_history_status_enum`;
    }
    if (filters.reason) {
      params.push(`%${filters.reason}%`);
      where += ` AND h.reason ILIKE $${params.length}`;
    }
    if (filters.search) {
      params.push(`%${filters.search}%`);
      where += ` AND (s.seat_code ILIKE $${params.length} OR m.name ILIKE $${params.length} OR m.member_code ILIKE $${params.length})`;
    }

    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(MANAGER_SEATS_HISTORY_LIMITS.LIST_LIMIT_MAX, Math.max(1, Number(filters.limit ?? 25)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total ${HISTORY_JOINS} WHERE ${where}`,
      params,
    )) as Array<{ total: number | string }>;

    const rows = (await manager.query(
      `SELECT h.id, s.seat_code, h.member_id, m.name AS member_name, m.member_code,
              COALESCE(sh.name, 'Full Day') AS shift_name,
              h.occupied_from::text AS occupied_from,
              h.occupied_till::text AS occupied_till,
              h.duration_days, h.reason, h.status::text AS status
       ${HISTORY_JOINS}
        WHERE ${where}
        ORDER BY h.occupied_from DESC, h.created_at DESC, h.id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as ManagerSeatHistorySqlRow[];

    return {
      items: rows.map((row) => ManagerSeatsHistoryMapper.toDomain(row)),
      total: Number(countRows[0]?.total ?? 0),
      page,
      limit,
    };
  }
}
