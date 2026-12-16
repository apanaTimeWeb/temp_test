// RESPONSIBILITY: Parameterized SQL repository for manager seat allocation history (manager_seat_allocation_history).
// FLOW: ManagerSeatsHistoryService -> ManagerSeatsHistoryRepository -> PostgreSQL (manager_seat_allocation_history, admin_seats, admin_members, admin_shifts)

import { Injectable } from '@nestjs/common';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatsHistoryRowDomain } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-domain/manager-seats-history.domain.js';
import type { ManagerSeatsHistoryQueryDto } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-dto/manager-seats-history.dto.js';

interface SeatHistoryRow {
  id: string;
  seat_code: string;
  member_name: string;
  member_code: string;
  shift_name: string;
  occupied_from: string;
  occupied_till: string | null;
  duration_days: number | null;
  reason: string;
  status: string;
}

/**
 * [Scope: TENANT_DB] manager-seats-history.repository implementation.
 */
@Injectable()
export class ManagerSeatsHistoryRepository {
  async listHistory(
    manager: EntityManager,
    libraryId: string,
    query: ManagerSeatsHistoryQueryDto,
  ): Promise<{ items: ManagerSeatsHistoryRowDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `h.library_id = $1::uuid AND h.deleted_at IS NULL`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND h.branch_id = $${params.length}::uuid`;
    }
    if (query.seatId) {
      params.push(query.seatId);
      where += ` AND h.seat_id = $${params.length}::uuid`;
    }
    if (query.memberId) {
      params.push(query.memberId);
      where += ` AND h.member_id = $${params.length}::uuid`;
    }
    if (query.status?.trim()) {
      params.push(query.status.trim().toUpperCase());
      where += ` AND h.status = $${params.length}`;
    }
    if (query.reason?.trim()) {
      params.push(`%${query.reason.trim()}%`);
      where += ` AND h.reason ILIKE $${params.length}`;
    }
    if (query.search?.trim()) {
      params.push(`%${query.search.trim()}%`);
      where += ` AND (s.seat_code ILIKE $${params.length} OR m.name ILIKE $${params.length} OR m.member_code ILIKE $${params.length})`;
    }

    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.manager_seat_allocation_history h
         JOIN public.admin_seats s ON s.id = h.seat_id AND s.library_id = h.library_id AND s.deleted_at IS NULL
         JOIN public.admin_members m ON m.id = h.member_id AND m.library_id = h.library_id AND m.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      `SELECT
        h.id,
        s.seat_code,
        m.name AS member_name,
        m.member_code,
        COALESCE(sh.name, 'Full Day') AS shift_name,
        h.occupied_from::text,
        h.occupied_till::text,
        h.duration_days,
        h.reason,
        h.status
       FROM public.manager_seat_allocation_history h
       JOIN public.admin_seats s ON s.id = h.seat_id AND s.library_id = h.library_id AND s.deleted_at IS NULL
       JOIN public.admin_members m ON m.id = h.member_id AND m.library_id = h.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = h.shift_id AND sh.library_id = h.library_id AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY h.occupied_from DESC, h.created_at DESC
      LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    )) as SeatHistoryRow[];

    return {
      items: rows.map((row) => ({
        id: row.id,
        seatNo: row.seat_code,
        studentName: row.member_name,
        smartId: row.member_code,
        shift: row.shift_name,
        occupiedFrom: row.occupied_from,
        occupiedTill: row.occupied_till ?? 'Present',
        duration: row.duration_days ? `${row.duration_days} days` : '-',
        reason: row.reason,
        status: row.status,
      })),
      total: countRows[0]?.total ?? 0,
      page,
      limit,
    };
  }
}
