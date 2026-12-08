// RESPONSIBILITY: Parameterized SQL repository for manager seats matrix, allocations, and seat transfer/release.
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { EntityManager } from 'typeorm';
import type {
  ManagerAllocationStatus,
  ManagerSeatMatrixItemDomain,
  ManagerSeatMatrixStatus,
  ManagerSeatsAllocationRowDomain,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type { AllocateManagerSeatDto } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import {
  ManagerSeatsMatrixConflictException,
  ManagerSeatsMatrixNotFoundException,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-exceptions/manager-seats-matrix.exceptions.js';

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

@Injectable()
export class ManagerSeatsMatrixRepository {
  private mapSeatStatus(raw: string, isExpiring: boolean): ManagerSeatMatrixStatus {
    if (raw.toUpperCase() === 'MAINTENANCE') return 'maintenance';
    if (isExpiring) return 'expiring';
    if (raw.toUpperCase() === 'OCCUPIED' || raw.toUpperCase() === 'ALLOCATED') return 'occupied';
    return 'free';
  }

  private mapAllocationStatus(raw: string): ManagerAllocationStatus {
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
    gymId: string,
    filters: { branchId?: string; shiftId?: string },
  ): Promise<ManagerSeatMatrixItemDomain[]> {
    const params: unknown[] = [gymId];
    let where = `s.gym_id = $1::uuid AND s.deleted_at IS NULL`;
    if (filters.branchId) {
      params.push(filters.branchId);
      where += ` AND s.branch_id = $${params.length}::uuid`;
    }
    if (filters.shiftId) {
      params.push(filters.shiftId);
      where += ` AND s.shift_id = $${params.length}::uuid`;
    }

    const rows = (await manager.query(
      `SELECT
        s.id AS uuid,
        s.seat_code,
        s.status,
        s.zone_label,
        m.name AS student_name,
        m.gender AS student_gender,
        m.member_code AS smart_id,
        sh.name AS shift_name,
        m.expiry_date::text AS expiry_date,
        (m.expiry_date IS NOT NULL AND m.expiry_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '3 days')::date) AS is_expiring
       FROM public.admin_seats s
       LEFT JOIN public.admin_members m
         ON m.gym_id = s.gym_id AND m.seat_id = s.id AND m.deleted_at IS NULL AND m.status = 'ACTIVE'
       LEFT JOIN public.admin_shifts sh ON sh.id = COALESCE(m.shift_id, s.shift_id) AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY s.seat_code ASC`,
      params,
    )) as SeatMatrixRow[];

    return rows.map((row) => ({
      uuid: row.uuid,
      id: row.seat_code,
      status: this.mapSeatStatus(row.status, Boolean(row.is_expiring)),
      ...(row.student_name ? { student: row.student_name } : {}),
      ...(row.student_gender === 'Male' || row.student_gender === 'Female' ? { studentGender: row.student_gender } : {}),
      ...(row.smart_id ? { smartId: row.smart_id } : {}),
      ...(row.shift_name ? { shift: row.shift_name } : {}),
      ...(row.expiry_date ? { expiry: row.expiry_date } : {}),
      ...(row.zone_label ? { wing: row.zone_label } : {}),
    }));
  }

  async listAllocations(
    manager: EntityManager,
    gymId: string,
    branchId?: string,
  ): Promise<ManagerSeatsAllocationRowDomain[]> {
    const params: unknown[] = [gymId];
    let where = `m.gym_id = $1::uuid AND m.deleted_at IS NULL AND m.seat_id IS NOT NULL`;
    if (branchId) {
      params.push(branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }

    const rows = (await manager.query(
      `SELECT
        m.id,
        m.name AS student_name,
        m.member_code AS smart_id,
        s.seat_code AS seat_no,
        COALESCE(sh.name, 'Full Day') AS shift_name,
        lk.locker_code AS locker_no,
        COALESCE(m.join_date, CURRENT_DATE)::text AS valid_from,
        m.expiry_date::text AS valid_till,
        GREATEST(0, COALESCE((m.expiry_date - CURRENT_DATE)::int, 0)) AS days_left,
        m.status AS member_status
       FROM public.admin_members m
       JOIN public.admin_seats s ON s.id = m.seat_id AND s.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_lockers lk ON lk.id = m.locker_id AND lk.deleted_at IS NULL
      WHERE ${where}
      ORDER BY s.seat_code ASC`,
      params,
    )) as AllocationRow[];

    return rows.map((row) => ({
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
    }));
  }

  async allocateSeat(
    manager: EntityManager,
    gymId: string,
    dto: AllocateManagerSeatDto,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const seatRows = (await manager.query(
      `SELECT id, status FROM public.admin_seats
        WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, dto.branchId, dto.seatId],
    )) as Array<{ id: string; status: string }>;

    const targetSeat = seatRows[0];
    if (!targetSeat) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    if (targetSeat.status !== 'AVAILABLE') {
      throw new ManagerSeatsMatrixConflictException('Target seat is not available');
    }

    const memberRows = (await manager.query(
      `SELECT id, seat_id, locker_id FROM public.admin_members
        WHERE gym_id = $1::uuid AND branch_id = $2::uuid AND id = $3::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, dto.branchId, dto.memberId],
    )) as Array<{ id: string; seat_id: string | null; locker_id: string | null }>;

    const member = memberRows[0];
    if (!member) throw new ManagerSeatsMatrixNotFoundException('Member not found in branch');

    const today = new Date().toISOString().slice(0, 10);
    if (member.seat_id) {
      await manager.query(
        `UPDATE public.admin_seats SET status = 'AVAILABLE', updated_at = NOW()
          WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [gymId, member.seat_id],
      );
      await manager.query(
        `UPDATE public.manager_seat_allocation_history
            SET status = 'TRANSFERRED', occupied_till = $3::date, updated_at = NOW()
          WHERE gym_id = $1::uuid AND member_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL`,
        [gymId, member.id, today],
      );
    }

    await manager.query(
      `UPDATE public.admin_seats SET status = 'OCCUPIED', shift_id = $3::uuid, updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, dto.seatId, dto.shiftId],
    );

    await manager.query(
      `UPDATE public.admin_members SET seat_id = $3::uuid, shift_id = $4::uuid, updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, dto.memberId, dto.seatId, dto.shiftId],
    );

    await manager.query(
      `INSERT INTO public.manager_seat_allocation_history (
        id, gym_id, branch_id, seat_id, member_id, shift_id, locker_id, occupied_from, duration_days, reason, status
      ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::uuid, $8::date, $9, $10, 'ACTIVE')`,
      [
        randomUUID(),
        gymId,
        dto.branchId,
        dto.seatId,
        dto.memberId,
        dto.shiftId,
        member.locker_id,
        today,
        dto.durationDays ?? 30,
        dto.reason?.trim() || 'Seat Change',
      ],
    );

    const matrix = await this.getSeatMatrix(manager, gymId, { branchId: dto.branchId });
    const item = matrix.find((s) => s.uuid === dto.seatId);
    if (!item) throw new ManagerSeatsMatrixNotFoundException('Allocated seat not found');
    return item;
  }

  async releaseSeat(
    manager: EntityManager,
    gymId: string,
    seatId: string,
  ): Promise<ManagerSeatMatrixItemDomain> {
    const seatRows = (await manager.query(
      `SELECT id, branch_id FROM public.admin_seats
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL
        FOR UPDATE`,
      [gymId, seatId],
    )) as Array<{ id: string; branch_id: string }>;

    const seat = seatRows[0];
    if (!seat) throw new ManagerSeatsMatrixNotFoundException('Seat not found');

    const today = new Date().toISOString().slice(0, 10);
    await manager.query(
      `UPDATE public.admin_seats SET status = 'AVAILABLE', updated_at = NOW()
        WHERE gym_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [gymId, seatId],
    );

    await manager.query(
      `UPDATE public.admin_members SET seat_id = NULL, updated_at = NOW()
        WHERE gym_id = $1::uuid AND seat_id = $2::uuid AND deleted_at IS NULL`,
      [gymId, seatId],
    );

    await manager.query(
      `UPDATE public.manager_seat_allocation_history
          SET status = 'RELEASED', occupied_till = $3::date, updated_at = NOW()
        WHERE gym_id = $1::uuid AND seat_id = $2::uuid AND status = 'ACTIVE' AND deleted_at IS NULL`,
      [gymId, seatId, today],
    );

    const matrix = await this.getSeatMatrix(manager, gymId, { branchId: seat.branch_id });
    const item = matrix.find((s) => s.uuid === seatId);
    if (!item) throw new ManagerSeatsMatrixNotFoundException('Seat not found');
    return item;
  }
}
