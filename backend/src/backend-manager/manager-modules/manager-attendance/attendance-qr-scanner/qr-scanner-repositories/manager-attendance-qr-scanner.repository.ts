// RESPONSIBILITY: Transactional write repository for manager QR attendance check-in/out (Rules 7, 0G, 41, 95).
// FLOW: ManagerAttendanceQrScannerService -> ManagerAttendanceQrScannerRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_QR_SCANNER_DEFAULT_SEAT,
  MANAGER_QR_SCANNER_DEFAULT_SHIFT,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';
import { ManagerAttendanceQrScannerConflictException } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';
import {
  computeQrCheckoutOverstay,
  parseShiftMinutes,
  resolveQrCheckInStatus,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner.mapper.js';
import { ManagerAttendanceQrScannerRepositoryBase } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner-base.repository.js';
import {
  assertNotEarlyShift,
  assertQrMemberEligibleTx,
  resolveQrMemberActiveShiftTx,
  resolveVerifiedQrMemberTx,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner-guard.helper.js';

import type { EntityManager } from 'typeorm';
import type { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';
import type {
  ManagerQrScanOutcome,
  ManagerQrScannerClock,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-types/manager-attendance-qr-scanner.types.js';

/**
 * [Scope: TENANT_DB] Transactional QR check-in/check-out writes preserving checkout history and partial unique integrity.
 */
@Injectable()
export class ManagerAttendanceQrScannerRepository extends ManagerAttendanceQrScannerRepositoryBase {
  async processScan(
    manager: EntityManager,
    libraryId: string,
    dto: ScanManagerQrAttendanceDto,
    clock: ManagerQrScannerClock,
    scopedBranchId?: string,
  ): Promise<ManagerQrScanOutcome> {
    const rawMember = await resolveVerifiedQrMemberTx(manager, libraryId, dto, scopedBranchId);
    await assertQrMemberEligibleTx(manager, libraryId, rawMember, clock.businessDate);
    const member = await resolveQrMemberActiveShiftTx(manager, libraryId, rawMember, clock);

    const shiftWindow =
      member.shift_start_time && member.shift_end_time ? `${member.shift_start_time} - ${member.shift_end_time}` : null;

    const existingRows = (await manager.query(
      `SELECT id::text AS id, status::text AS status, in_time, out_time
         FROM public.manager_member_attendances
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND attendance_date = $4::date
          AND COALESCE(shift_id, '00000000-0000-0000-0000-000000000000'::uuid) = COALESCE($5::uuid, '00000000-0000-0000-0000-000000000000'::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, member.branch_id, member.id, clock.businessDate, member.shift_id],
    )) as Array<{ id: string; status: string; in_time: string | null; out_time: string | null }>;

    let existing = existingRows[0];
    let targetAttendanceDate = clock.businessDate;
    const shiftStartMin = parseShiftMinutes(member.shift_start_time);
    const shiftEndMin = parseShiftMinutes(member.shift_end_time);
    const isOvernightShift = shiftStartMin !== null && shiftEndMin !== null && shiftEndMin <= shiftStartMin;
    // OPS-05: For overnight shifts (e.g. 22:00-06:00), match yesterday's open check-in so morning scan performs CHECK_OUT.
    if (!existing && isOvernightShift && dto.action !== 'CHECK_IN') {
      const prevRows = (await manager.query(
        `SELECT id::text AS id, status::text AS status, in_time, out_time, attendance_date::text AS attendance_date
           FROM public.manager_member_attendances
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
            AND attendance_date = ($4::date - INTERVAL '1 day')::date
            AND COALESCE(shift_id, '00000000-0000-0000-0000-000000000000'::uuid) = COALESCE($5::uuid, '00000000-0000-0000-0000-000000000000'::uuid)
            AND in_time IS NOT NULL AND out_time IS NULL AND deleted_at IS NULL
          FOR UPDATE`,
        [libraryId, member.branch_id, member.id, clock.businessDate, member.shift_id],
      )) as Array<{ id: string; status: string; in_time: string | null; out_time: string | null; attendance_date: string }>;
      if (prevRows[0]) {
        existing = prevRows[0];
        targetAttendanceDate = String(prevRows[0].attendance_date).slice(0, 10);
      }
    }
    const resolvedAction: 'CHECK_IN' | 'CHECK_OUT' =
      dto.action && dto.action !== 'AUTO'
        ? dto.action
        : existing && existing.in_time && !existing.out_time
          ? 'CHECK_OUT'
          : 'CHECK_IN';

    if (resolvedAction === 'CHECK_IN' && !dto.overrideEarly) {
      assertNotEarlyShift(member, clock, shiftWindow);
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
      outTime = clock.businessTime;
      const overstay = computeQrCheckoutOverstay(
        clock.businessMinutes,
        member.shift_start_time,
        member.shift_end_time,
      );
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET out_time = $3, is_overstay = $5::boolean, overstay_minutes = $6::int, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $4::uuid AND deleted_at IS NULL`,
        [libraryId, attendanceId, outTime, member.branch_id, overstay.isOverstay, overstay.overstayMinutes],
      );
    } else if (existing) {
      if (existing.out_time) {
        throw new ManagerAttendanceQrScannerConflictException('Member already checked out today; checkout history preserved.');
      }
      if (existing.in_time) {
        throw new ManagerAttendanceQrScannerConflictException('Member is already checked in today.');
      }
      attendanceId = existing.id;
      const dbStatus = resolveQrCheckInStatus(
        clock.businessMinutes,
        member.shift_start_time,
        member.shift_end_time,
      );
      status = 'CHECKED_IN';
      inTime = clock.businessTime;
      outTime = null;
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET status = $5::public.manager_member_attendances_status_enum,
                in_time = $3,
                check_in_method = 'QR_SCANNER'::public.manager_member_attendances_check_in_method_enum,
                is_overstay = false, overstay_minutes = 0, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $4::uuid AND deleted_at IS NULL`,
        [libraryId, attendanceId, inTime, member.branch_id, dbStatus],
      );
    } else {
      attendanceId = randomUUID();
      const dbStatus = resolveQrCheckInStatus(
        clock.businessMinutes,
        member.shift_start_time,
        member.shift_end_time,
      );
      status = 'CHECKED_IN';
      inTime = clock.businessTime;
      outTime = null;
      const insRaw = await manager.query(
        `INSERT INTO public.manager_member_attendances (
          id, library_id, branch_id, member_id, shift_id, seat_id, attendance_date, status, in_time, check_in_method, is_overstay, overstay_minutes, excused
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, $9::public.manager_member_attendances_status_enum, $8, 'QR_SCANNER'::public.manager_member_attendances_check_in_method_enum, false, 0, false)
        RETURNING id::text AS id`,
        [attendanceId, libraryId, member.branch_id, member.id, member.shift_id, member.seat_id, clock.businessDate, inTime, dbStatus],
      );
      const insRows = Array.isArray(insRaw) ? ((Array.isArray(insRaw[0]) ? insRaw[0] : insRaw) as Array<{ id?: string }>) : [];
      if (insRows[0]?.id) attendanceId = insRows[0].id;
    }

    await manager.query(
      `UPDATE public.admin_members SET consecutive_absent_days = 0, updated_at = NOW()
        WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
      [libraryId, member.id, member.branch_id],
    );

    return {
      branchId: member.branch_id,
      result: {
        id: attendanceId, memberId: member.id, smartId: member.member_code, studentName: member.name,
        shift: member.shift_name ?? MANAGER_QR_SCANNER_DEFAULT_SHIFT, shiftWindow,
        seat: member.seat_code ?? MANAGER_QR_SCANNER_DEFAULT_SEAT, attendanceDate: targetAttendanceDate,
        action: resolvedAction, status, inTime, outTime, overrideApplied: Boolean(dto.overrideEarly),
      },
    };
  }
}
