// RESPONSIBILITY: Parameterized SQL repository for manager QR attendance check-in/out.
// FLOW: ManagerAttendanceQrScannerService -> ManagerAttendanceQrScannerRepository -> PostgreSQL (admin_members, admin_shifts, admin_seats, manager_member_attendances)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  ManagerAttendanceQrScannerConflictException,
  ManagerAttendanceQrScannerNotFoundException,
  ManagerAttendanceQrScannerValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';
import { ManagerAttendanceQrScannerRepositoryBase } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { ManagerQrScanResultDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-domain/manager-attendance-qr-scanner.domain.js';
import type { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';

interface ScanRow {
  id: string;
  member_id: string;
  member_code: string;
  student_name: string;
  shift_name: string | null;
  seat_code: string | null;
  attendance_date: string;
  status: string;
  in_time: string | null;
  out_time: string | null;
}

/**
 * [Scope: TENANT_DB] manager-attendance-qr-scanner.repository implementation.
 */
function parseShiftMinutes(timeStr: string | null | undefined): number | null {
  if (!timeStr) return null;
  const trimmed = timeStr.trim();
  const amPmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (amPmMatch) {
    let hours = Number(amPmMatch[1]);
    const mins = Number(amPmMatch[2]);
    const meridiem = amPmMatch[3].toUpperCase();
    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    return hours * 60 + mins;
  }
  const h24Match = trimmed.match(/^(\d{1,2}):(\d{2})/);
  if (!h24Match) return null;
  const hours = Number(h24Match[1]);
  const mins = Number(h24Match[2]);
  if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;
  return hours * 60 + mins;
}

@Injectable()
export class ManagerAttendanceQrScannerRepository extends ManagerAttendanceQrScannerRepositoryBase {

  async processScan(
    manager: EntityManager,
    libraryId: string,
    dto: ScanManagerQrAttendanceDto,
  ): Promise<ManagerQrScanResultDomain> {
    if (!dto.memberId && !dto.smartId?.trim()) {
      throw new ManagerAttendanceQrScannerValidationException('Either memberId or smartId is required');
    }

    const searchToken = dto.smartId?.trim() ?? '';
    const memberRows = dto.memberId
      ? ((await manager.query(
          `SELECT m.id, m.branch_id, m.member_code, m.name, m.status, m.shift_id, m.seat_id,
                  sh.name AS shift_name, sh.start_time AS shift_start_time, sh.end_time AS shift_end_time, s.seat_code
             FROM public.admin_members m
             LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
             LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
            WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL`,
          [libraryId, dto.memberId],
        )) as Array<{
          id: string;
          branch_id: string;
          member_code: string;
          name: string;
          status: string;
          shift_id: string | null;
          seat_id: string | null;
          shift_name: string | null;
          shift_start_time: string | null;
          shift_end_time: string | null;
          seat_code: string | null;
        }>)
      : ((await manager.query(
          `SELECT m.id, m.branch_id, m.member_code, m.name, m.status, m.shift_id, m.seat_id,
                  sh.name AS shift_name, sh.start_time AS shift_start_time, sh.end_time AS shift_end_time, s.seat_code
             FROM public.admin_members m
             LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
             LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
            WHERE m.library_id = $1::uuid
              AND m.deleted_at IS NULL
              AND (
                LOWER(m.member_code) = LOWER($2)
                OR LOWER(m.name) = LOWER($2)
                OR m.phone = $2
                OR m.id::text = LOWER($2)
              )
            ORDER BY (LOWER(m.member_code) = LOWER($2)) DESC, (m.phone = $2) DESC
            LIMIT 1`,
          [libraryId, searchToken],
        )) as Array<{
          id: string;
          branch_id: string;
          member_code: string;
          name: string;
          status: string;
          shift_id: string | null;
          seat_id: string | null;
          shift_name: string | null;
          shift_start_time: string | null;
          shift_end_time: string | null;
          seat_code: string | null;
        }>);

    const member = memberRows[0];
    if (!member) throw new ManagerAttendanceQrScannerNotFoundException('Member not found');
    if (dto.branchId && member.branch_id !== dto.branchId) {
      throw new ManagerAttendanceQrScannerConflictException('Member belongs to a different branch');
    }
    if (member.status !== 'ACTIVE') {
      throw new ManagerAttendanceQrScannerConflictException(`Member status is ${member.status}; check-in denied`);
    }

    const now = new Date();
    const today = now.toISOString().slice(0, 10);
    const nowTime = now.toTimeString().slice(0, 5);
    const shiftWindow =
      member.shift_start_time && member.shift_end_time
        ? `${member.shift_start_time} - ${member.shift_end_time}`
        : null;

    const existingRows = (await manager.query(
      `SELECT id, status, in_time, out_time FROM public.manager_member_attendances
        WHERE library_id = $1::uuid AND member_id = $2::uuid AND attendance_date = $3::date AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, member.id, today],
    )) as Array<{ id: string; status: string; in_time: string | null; out_time: string | null }>;

    const existing = existingRows[0];
    const resolvedAction: 'CHECK_IN' | 'CHECK_OUT' =
      dto.action && dto.action !== 'AUTO'
        ? dto.action
        : existing && existing.in_time && !existing.out_time
          ? 'CHECK_OUT'
          : 'CHECK_IN';

    if (resolvedAction === 'CHECK_IN' && !dto.overrideEarly) {
      const startMinutes = parseShiftMinutes(member.shift_start_time);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const GRACE_MINUTES = 30;
      if (startMinutes !== null && nowMinutes < startMinutes - GRACE_MINUTES) {
        const hoursEarly = Math.round(((startMinutes - nowMinutes) / 60) * 10) / 10;
        const shiftName = member.shift_name ?? 'Assigned Shift';
        const currentTimeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        throw new ManagerAttendanceQrScannerConflictException(
          `[EARLY_SHIFT]|${member.name}|${member.member_code}|${shiftName}|${shiftWindow ?? member.shift_start_time ?? ''}|${currentTimeLabel}|${hoursEarly}`,
        );
      }
    }

    let attendanceId: string;
    let status: string;
    let inTime: string | null;
    let outTime: string | null;

    if (resolvedAction === 'CHECK_OUT') {
      if (!existing || !existing.in_time || existing.out_time) {
        throw new ManagerAttendanceQrScannerConflictException('Cannot check out without an active check-in today');
      }
      attendanceId = existing.id;
      status = 'CHECKED_OUT';
      inTime = existing.in_time;
      outTime = nowTime;
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET status = 'PRESENT', out_time = $3, is_overstay = false, overstay_minutes = 0, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, attendanceId, outTime],
      );
    } else if (existing) {
      attendanceId = existing.id;
      status = 'CHECKED_IN';
      inTime = existing.in_time ?? nowTime;
      outTime = null;
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET status = 'PRESENT', in_time = COALESCE(in_time, $3), out_time = NULL, check_in_method = 'QR_SCANNER', is_overstay = false, overstay_minutes = 0, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
        [libraryId, attendanceId, inTime],
      );
    } else {
      attendanceId = randomUUID();
      status = 'CHECKED_IN';
      inTime = nowTime;
      outTime = null;
      await manager.query(
        `INSERT INTO public.manager_member_attendances (
          id, library_id, branch_id, member_id, shift_id, seat_id, attendance_date,
          status, in_time, check_in_method, is_overstay, overstay_minutes, excused
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, 'PRESENT', $8, 'QR_SCANNER', false, 0, false)`,
        [attendanceId, libraryId, member.branch_id, member.id, member.shift_id, member.seat_id, today, inTime],
      );
    }

    await manager.query(
      `UPDATE public.admin_members SET consecutive_absent_days = 0, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, member.id],
    );

    return {
      id: attendanceId,
      memberId: member.id,
      smartId: member.member_code,
      studentName: member.name,
      shift: member.shift_name ?? 'Full Day',
      shiftWindow,
      seat: member.seat_code ?? 'Unassigned',
      attendanceDate: today,
      action: resolvedAction,
      status,
      inTime,
      outTime,
      overrideApplied: Boolean(dto.overrideEarly),
    };
  }
}
