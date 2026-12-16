// RESPONSIBILITY: Parameterized SQL repository for manager seats matrix, allocations, and seat transfer/release.
// FLOW: ManagerSeatsMatrixRepository -> ManagerSeatsMatrixRepositoryBase -> PostgreSQL (admin_seats, admin_members, manager_seat_allocation_history)

import { randomUUID } from 'node:crypto';

import { buildSqlQuery1, buildSqlQuery2 } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-base-sql.helper.js';
import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixNotFoundException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';

import type { EntityManager } from 'typeorm';
import type {
  ManagerAllocationStatus,
  ManagerSeatMatrixItemDomain,
  ManagerSeatMatrixStatus,
  ManagerSeatsAllocationRowDomain,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type { AllocateManagerSeatDto } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';

interface SeatMatrixRow {
  uuid: string;
  seat_code: string;
  status: string;
  zone_label: string | null;
  student_name: string | null;
  student_gender: string | null;
  smart_id: string | null;
  shift_name: string | null;
  expiry_date: string | null;
  is_expiring: boolean;
}

interface AllocationRow {
  id: string;
  student_name: string;
  smart_id: string;
  seat_no: string;
  shift_name: string;
  locker_no: string | null;
  valid_from: string;
  valid_till: string | null;
  days_left: number;
  member_status: string;
}

/**
 * [Scope: TENANT_DB] manager-seats-matrix-base.repository implementation.
 */
export abstract class ManagerSeatsMatrixRepositoryBase {
  protected mapSeatStatus(raw: string, isExpiring: boolean): ManagerSeatMatrixStatus {
    if (raw.toUpperCase() === 'MAINTENANCE') return 'maintenance';
    if (isExpiring) return 'expiring';
    if (raw.toUpperCase() === 'OCCUPIED' || raw.toUpperCase() === 'ALLOCATED') return 'occupied';
    return 'free';
  }
  protected mapAllocationStatus(raw: string): ManagerAllocationStatus {
    switch (raw.toUpperCase()) {
      case 'EXPIRED':
        return 'Expired';
      case 'SUSPENDED':
      case 'BLOCKED':
        return 'Suspended';
      default:
        return 'Active';
    }
  }
  async getSeatMatrix(
    manager: EntityManager,
    libraryId: string,
    filters: { branchId?: string; shiftId?: string; page?: number; limit?: number },
  ): Promise<{ items: ManagerSeatMatrixItemDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `s.library_id = $1::uuid AND s.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND s.branch_id = $${params.length}::uuid`;
    }
    if (filters.shiftId) {
      params.push(filters.shiftId);
      where += ` AND s.shift_id = $${params.length}::uuid`;
    }
    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(500, Math.max(1, Number(filters.limit ?? 100)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total FROM public.admin_seats s WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      buildSqlQuery1(where, params.length + 1, params.length + 2),
      [...params, limit, offset],
    )) as SeatMatrixRow[];

    return {
      items: rows.map((row) => ({
        uuid: row.uuid,
        id: row.seat_code,
        status: this.mapSeatStatus(row.status, Boolean(row.is_expiring)),
        ...(row.student_name ? { student: row.student_name } : {}),
        ...(row.student_gender === 'Male' || row.student_gender === 'Female' ? { studentGender: row.student_gender } : {}),
        ...(row.smart_id ? { smartId: row.smart_id } : {}),
        ...(row.shift_name ? { shift: row.shift_name } : {}),
        ...(row.expiry_date ? { expiry: row.expiry_date } : {}),
        ...(row.zone_label ? { wing: row.zone_label } : {}),
      })),
      total: countRows[0]?.total ?? 0,
      page,
      limit,
    };
  }

  protected async getSeatMatrixItemById(
    manager: EntityManager,
    libraryId: string,
    seatId: string,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const rows = (await manager.query(
      buildSqlQuery1(`s.library_id = $1::uuid AND s.id = $2::uuid AND s.deleted_at IS NULL`),
      [libraryId, seatId],
    )) as SeatMatrixRow[];
    const row = rows[0];
    if (!row) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    return {
      uuid: row.uuid,
      id: row.seat_code,
      status: this.mapSeatStatus(row.status, Boolean(row.is_expiring)),
      ...(row.student_name ? { student: row.student_name } : {}),
      ...(row.student_gender === 'Male' || row.student_gender === 'Female' ? { studentGender: row.student_gender } : {}),
      ...(row.smart_id ? { smartId: row.smart_id } : {}),
      ...(row.shift_name ? { shift: row.shift_name } : {}),
      ...(row.expiry_date ? { expiry: row.expiry_date } : {}),
      ...(row.zone_label ? { wing: row.zone_label } : {}),
    };
  }

  async listAllocations(
    manager: EntityManager,
    libraryId: string,
    filters: { branchId?: string; page?: number; limit?: number },
  ): Promise<{ items: ManagerSeatsAllocationRowDomain[]; total: number; page: number; limit: number }> {
    const params: unknown[] = [libraryId];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.seat_id IS NOT NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    const page = Math.max(1, Number(filters.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(filters.limit ?? 25)));
    const offset = (page - 1) * limit;

    const countRows = (await manager.query(
      `SELECT COUNT(*)::int AS total
         FROM public.admin_members m
         JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
        WHERE ${where}`,
      params,
    )) as Array<{ total: number }>;

    const rows = (await manager.query(
      buildSqlQuery2(where, params.length + 1, params.length + 2),
      [...params, limit, offset],
    )) as AllocationRow[];

    return {
      items: rows.map((row) => ({
        id: row.id,
        studentName: row.student_name,
        smartId: row.smart_id,
        seatNo: row.seat_no,
        shift: row.shift_name,
        customSlots: '-',
        lockerNo: row.locker_no ?? '-',
        validFrom: row.valid_from,
        validTill: row.valid_till ?? '',
        daysLeft: row.days_left,
        status: this.mapAllocationStatus(row.member_status),
      })),
      total: countRows[0]?.total ?? 0,
      page,
      limit,
    };
  }
  async allocateSeat(
    manager: EntityManager,
    libraryId: string,
    dto: AllocateManagerSeatDto,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const branchClause = dto.branchId ? ' AND branch_id = $3::uuid' : '';
    const seatParams: unknown[] = dto.branchId ? [libraryId, dto.seatId, dto.branchId] : [libraryId, dto.seatId];
    const seatRows = (await manager.query(
      `SELECT id, branch_id, status FROM public.admin_seats
        WHERE library_id = $1::uuid AND id = $2::uuid${branchClause} AND deleted_at IS NULL
        FOR UPDATE`,
      seatParams,
    )) as Array<{ id: string; branch_id: string; status: string }>;
    const targetSeat = seatRows[0];
    if (!targetSeat) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    if (targetSeat.status !== 'FREE') {
      throw new ManagerSeatsMatrixConflictException('Target seat is not free for allocation');
    }
    const effectiveBranchId = dto.branchId ?? targetSeat.branch_id;
    const memberRows = (await manager.query(
      `SELECT id, seat_id, locker_id, shift_id FROM public.admin_members
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, effectiveBranchId, dto.memberId],
    )) as Array<{ id: string; seat_id: string | null; locker_id: string | null; shift_id: string | null }>;
    const member = memberRows[0];
    if (!member) throw new ManagerSeatsMatrixNotFoundException('Member not found in branch');

    let effectiveShiftId = dto.shiftId ?? member.shift_id;
    if (!effectiveShiftId && dto.shiftName?.trim()) {
      const shiftRows = (await manager.query(
        `SELECT id FROM public.admin_shifts
          WHERE library_id = $1::uuid AND LOWER(name) LIKE LOWER($2) AND deleted_at IS NULL
          ORDER BY created_at ASC LIMIT 1`,
        [libraryId, `%${dto.shiftName.trim()}%`],
      )) as Array<{ id: string }>;
      effectiveShiftId = shiftRows[0]?.id ?? null;
    }
    if (!effectiveShiftId) {
      const fallbackShiftRows = (await manager.query(
        `SELECT id FROM public.admin_shifts
          WHERE library_id = $1::uuid AND deleted_at IS NULL
          ORDER BY created_at ASC LIMIT 1`,
        [libraryId],
      )) as Array<{ id: string }>;
      effectiveShiftId = fallbackShiftRows[0]?.id ?? null;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (member.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'FREE', updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, member.seat_id],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'TRANSFERRED', occupied_till = $3::date, updated_at = NOW()
          WHERE library_id = $1::uuid AND member_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL`,
        [libraryId, member.id, today],
      );
    }
    await manager.query(
      `UPDATE public.admin_seats SET status = 'OCCUPIED', shift_id = COALESCE($3::uuid, shift_id), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.seatId, effectiveShiftId],
    );
    await manager.query(
      `UPDATE public.admin_members SET seat_id = $3::uuid, shift_id = COALESCE($4::uuid, shift_id), updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.memberId, dto.seatId, effectiveShiftId],
    );
    await manager.query(
      `INSERT INTO public.manager_seat_allocation_history (
        id, library_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, $9, $10, 'ACTIVE')`,
      [
        randomUUID(),
        libraryId,
        effectiveBranchId,
        dto.seatId,
        dto.memberId,
        effectiveShiftId,
        member.locker_id,
        today,
        dto.durationDays ?? 30,
        dto.reason?.trim() || 'Seat Change',
      ],
    );
    return this.getSeatMatrixItemById(manager, libraryId, dto.seatId);
  }
}