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

    const memberRows = dto.memberId
      ? ((await manager.query(
          `SELECT m.id, m.branch_id, m.member_code, m.name, m.status, m.shift_id, m.seat_id,
                  sh.name AS shift_name, s.seat_code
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
          seat_code: string | null;
        }>)
      : ((await manager.query(
          `SELECT m.id, m.branch_id, m.member_code, m.name, m.status, m.shift_id, m.seat_id,
                  sh.name AS shift_name, s.seat_code
             FROM public.admin_members m
             LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
             LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.deleted_at IS NULL
            WHERE m.library_id = $1::uuid AND LOWER(m.member_code) = LOWER($2) AND m.deleted_at IS NULL`,
          [libraryId, dto.smartId!.trim()],
        )) as Array<{
          id: string;
          branch_id: string;
          member_code: string;
          name: string;
          status: string;
          shift_id: string | null;
          seat_id: string | null;
          shift_name: string | null;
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

    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toTimeString().slice(0, 5);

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
        : existing && existing.status === 'CHECKED_IN'
          ? 'CHECK_OUT'
          : 'CHECK_IN';

    let attendanceId: string;
    let status: string;
    let inTime: string | null;
    let outTime: string | null;

    if (resolvedAction === 'CHECK_OUT') {
      if (!existing) {
        throw new ManagerAttendanceQrScannerConflictException('Cannot check out without an active check-in today');
      }
      attendanceId = existing.id;
      status = 'CHECKED_OUT';
      inTime = existing.in_time;
      outTime = nowTime;
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET status = 'CHECKED_OUT', out_time = $3, updated_at = NOW()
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
            SET status = 'CHECKED_IN', in_time = COALESCE(in_time, $3), out_time = NULL, check_in_method = 'QR_SCAN', updated_at = NOW()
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
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, 'CHECKED_IN', $8, 'QR_SCAN', false, 0, false)`,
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
      seat: member.seat_code ?? 'Unassigned',
      attendanceDate: today,
      action: resolvedAction,
      status,
      inTime,
      outTime,
    };
  }
}
