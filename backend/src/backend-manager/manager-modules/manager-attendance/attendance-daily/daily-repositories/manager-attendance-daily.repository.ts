// RESPONSIBILITY: Parameterized SQL repository for manager daily attendance (manager_member_attendances).
// FLOW: ManagerAttendanceDailyService -> ManagerAttendanceDailyRepository -> PostgreSQL (manager_member_attendances, admin_members, admin_shifts, admin_seats)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerAttendanceDailyNotFoundException } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-exceptions/manager-attendance-daily.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAttendanceDailyRecordDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-domain/manager-attendance-daily.domain.js';
import type {
  ManagerAttendanceDailyQueryDto,
  MarkManagerDailyAttendanceDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-dto/manager-attendance-daily.dto.js';

interface AttendanceRow {
  id: string;
  branch_id: string;
  member_id: string;
  member_code: string;
  student_name: string;
  shift_name: string | null;
  shift_end: string | null;
  seat_code: string | null;
  attendance_date: string;
  status: string;
  in_time: string | null;
  out_time: string | null;
  check_in_method: string | null;
  is_overstay: boolean;
  overstay_minutes: number;
  excused: boolean;
  leave_reason: string | null;
  phone: string | null;
  consecutive_absent_days: number;
}

/**
 * [Scope: TENANT_DB] manager-attendance-daily.repository implementation.
 */
@Injectable()
export class ManagerAttendanceDailyRepository {
  private mapRow(row: AttendanceRow): ManagerAttendanceDailyRecordDomain {
    return {
      id: row.id,
      branchId: row.branch_id,
      memberId: row.member_id,
      smartId: row.member_code,
      studentName: row.student_name,
      shift: row.shift_name ?? 'Full Day',
      shiftEnd: row.shift_end,
      seat: row.seat_code ?? 'Unassigned',
      attendanceDate: row.attendance_date,
      status: row.status,
      inTime: row.in_time,
      outTime: row.out_time,
      checkInMethod: row.check_in_method,
      isOverstay: Boolean(row.is_overstay),
      overstayMinutes: row.overstay_minutes ?? 0,
      excused: Boolean(row.excused),
      leaveReason: row.leave_reason,
      phone: row.phone,
      consecutiveAbsentDays: row.consecutive_absent_days ?? 0,
    };
  }

  async listDailyAttendance(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAttendanceDailyQueryDto,
  ): Promise<ManagerAttendanceDailyRecordDomain[]> {
    const targetDate = query.date ? query.date.slice(0, 10) : new Date().toISOString().slice(0, 10);
    const params: unknown[] = [libraryId, targetDate];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE'`;

    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }
    if (query.shiftId) {
      params.push(query.shiftId);
      where += ` AND COALESCE(a.shift_id, m.shift_id) = $${params.length}::uuid`;
    }
    if (query.status) {
      params.push(query.status);
      where += ` AND COALESCE(a.status::text, 'NOT_MARKED') = $${params.length}`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        COALESCE(a.id, m.id) AS id,
        m.branch_id,
        m.id AS member_id,
        m.member_code,
        m.name AS student_name,
        sh.name AS shift_name,
        sh.end_time AS shift_end,
        s.seat_code,
        COALESCE(a.attendance_date::text, $2::text) AS attendance_date,
        COALESCE(a.status::text, 'NOT_MARKED') AS status,
        a.in_time,
        a.out_time,
        a.check_in_method,
        COALESCE(a.is_overstay, false) AS is_overstay,
        COALESCE(a.overstay_minutes, 0) AS overstay_minutes,
        COALESCE(a.excused, false) AS excused,
        a.leave_reason,
        m.phone,
        COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days
       FROM public.admin_members m
       LEFT JOIN public.manager_member_attendances a
         ON a.library_id = m.library_id
        AND a.member_id = m.id
        AND a.attendance_date = $2::date
        AND a.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = COALESCE(a.shift_id, m.shift_id) AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = COALESCE(a.seat_id, m.seat_id) AND s.library_id = m.library_id AND s.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.name ASC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as AttendanceRow[];

    return rows.map((r) => this.mapRow(r));
  }

  async markAttendance(
    manager: EntityManager,
    libraryId: string,
    dto: MarkManagerDailyAttendanceDto,
  ): Promise<ManagerAttendanceDailyRecordDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id, shift_id, seat_id
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, dto.memberId],
    )) as Array<{ id: string; branch_id: string; shift_id: string | null; seat_id: string | null }>;

    const member = memberRows[0];
    if (!member) throw new ManagerAttendanceDailyNotFoundException('Member not found');

    const targetDate = dto.date ? dto.date.slice(0, 10) : new Date().toISOString().slice(0, 10);
    const existing = (await manager.query(
      `SELECT id FROM public.manager_member_attendances
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND attendance_date = $3::date AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, dto.memberId, targetDate],
    )) as Array<{ id: string }>;

    const resolvedOverstay =
      dto.isOverstay !== undefined
        ? dto.isOverstay
        : dto.status === 'OVERSTAY'
          ? true
          : dto.status === 'CHECKED_OUT'
            ? false
            : null;

    let recordId: string;
    if (existing[0]) {
      recordId = existing[0].id;
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET status = $3,
                in_time = COALESCE($4, in_time),
                out_time = CASE WHEN $5::varchar IS NOT NULL THEN NULLIF($5::varchar, '') ELSE out_time END,
                check_in_method = COALESCE($6, check_in_method),
                excused = COALESCE($7, excused),
                leave_reason = COALESCE($8, leave_reason),
                is_overstay = COALESCE($9, is_overstay),
                overstay_minutes = CASE WHEN $9 = false THEN 0 ELSE overstay_minutes END,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [
          libraryId,
          recordId,
          dto.status,
          dto.inTime ?? null,
          dto.outTime ?? null,
          dto.checkInMethod ?? 'MANUAL',
          dto.excused ?? null,
          dto.leaveReason ?? null,
          resolvedOverstay,
        ],
      );
    } else {
      recordId = randomUUID();
      await manager.query(
        `INSERT INTO public.manager_member_attendances (
          id, library_id, branch_id, member_id, shift_id, seat_id, attendance_date,
          status, in_time, out_time, check_in_method, is_overstay, overstay_minutes, excused, leave_reason
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date,
          $8, $9, NULLIF($10::varchar, ''), $11, $12, 0, $13, $14
        )`,
        [
          recordId,
          libraryId,
          member.branch_id,
          member.id,
          member.shift_id,
          member.seat_id,
          targetDate,
          dto.status,
          dto.inTime ?? (dto.status === 'ABSENT' ? null : new Date().toTimeString().slice(0, 5)),
          dto.outTime ?? null,
          dto.checkInMethod ?? 'MANUAL',
          resolvedOverstay ?? false,
          dto.excused ?? false,
          dto.leaveReason ?? null,
        ],
      );
    }

    if (dto.status === 'ABSENT' && !dto.excused) {
      await manager.query(
        `UPDATE public.admin_members
            SET consecutive_absent_days = COALESCE(consecutive_absent_days, 0) + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, dto.memberId],
      );
    } else if (dto.status === 'PRESENT' || dto.status === 'CHECKED_IN' || dto.status === 'LATE') {
      await manager.query(
        `UPDATE public.admin_members
            SET consecutive_absent_days = 0, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, dto.memberId],
      );
    }

    const detailRows = (await manager.query(
      `SELECT
        a.id,
        m.branch_id,
        m.id AS member_id,
        m.member_code,
        m.name AS student_name,
        sh.name AS shift_name,
        sh.end_time AS shift_end,
        s.seat_code,
        a.attendance_date::text AS attendance_date,
        a.status::text AS status,
        a.in_time,
        a.out_time,
        a.check_in_method,
        COALESCE(a.is_overstay, false) AS is_overstay,
        COALESCE(a.overstay_minutes, 0) AS overstay_minutes,
        COALESCE(a.excused, false) AS excused,
        a.leave_reason,
        m.phone,
        COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days
       FROM public.manager_member_attendances a
       JOIN public.admin_members m ON m.id = a.member_id AND m.library_id = a.library_id AND m.deleted_at IS NULL
       LEFT JOIN public.admin_shifts sh ON sh.id = COALESCE(a.shift_id, m.shift_id) AND sh.library_id = a.library_id AND sh.deleted_at IS NULL
       LEFT JOIN public.admin_seats s ON s.id = COALESCE(a.seat_id, m.seat_id) AND s.library_id = a.library_id AND s.deleted_at IS NULL
      WHERE a.library_id = $1::uuid AND a.id = $2::uuid AND a.deleted_at IS NULL`,
      [libraryId, recordId],
    )) as AttendanceRow[];
    const found = detailRows[0];
    if (!found) throw new ManagerAttendanceDailyNotFoundException('Marked attendance record not found');
    return this.mapRow(found);
  }
}
