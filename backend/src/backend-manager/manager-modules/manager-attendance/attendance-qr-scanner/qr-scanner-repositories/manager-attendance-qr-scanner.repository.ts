// RESPONSIBILITY: Transactional write repository for manager QR attendance check-in/out (Rules 7, 0G, 41, 95).
// FLOW: ManagerAttendanceQrScannerService -> ManagerAttendanceQrScannerRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_QR_SCANNER_DEFAULT_SEAT,
  MANAGER_QR_SCANNER_DEFAULT_SHIFT,
  MANAGER_QR_SCANNER_EARLY_GRACE_MINUTES,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-constants/manager-attendance-qr-scanner.constants.js';
import {
  ManagerAttendanceQrScannerConflictException,
  ManagerAttendanceQrScannerNotFoundException,
  ManagerAttendanceQrScannerValidationException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-exceptions/manager-attendance-qr-scanner.exceptions.js';
import { parseShiftMinutes } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-mappers/manager-attendance-qr-scanner.mapper.js';
import { ManagerAttendanceQrScannerRepositoryBase } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner-base.repository.js';

import type { EntityManager } from 'typeorm';
import type { ScanManagerQrAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-dto/manager-attendance-qr-scanner.dto.js';
import type {
  ManagerQrMemberDbRow,
  ManagerQrScanOutcome,
  ManagerQrScannerClock,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-types/manager-attendance-qr-scanner.types.js';

/**
 * [Scope: TENANT_DB] Transactional QR check-in/check-out writes on manager_member_attendances and admin_members.
 */
@Injectable()
export class ManagerAttendanceQrScannerRepository extends ManagerAttendanceQrScannerRepositoryBase {
  /**
   * Resolves a member strictly inside tenant/branch scope, locks rows FOR UPDATE, validates shift grace, and performs check-in/out.
   */
  async processScan(
    manager: EntityManager,
    libraryId: string,
    dto: ScanManagerQrAttendanceDto,
    clock: ManagerQrScannerClock,
    scopedBranchId?: string,
  ): Promise<ManagerQrScanOutcome> {
    if (!dto.memberId && !dto.smartId?.trim()) {
      throw new ManagerAttendanceQrScannerValidationException('Either memberId or smartId is required');
    }

    const memberRows = dto.memberId
      ? ((await manager.query(
          `SELECT m.id::text AS id, m.branch_id::text AS branch_id, m.member_code, m.name, m.status::text AS status,
                  m.shift_id::text AS shift_id, m.seat_id::text AS seat_id,
                  sh.name AS shift_name, sh.start_time AS shift_start_time, sh.end_time AS shift_end_time, s.seat_code
             FROM public.admin_members m
             LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
             LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
            WHERE m.library_id = $1::uuid AND m.id = $2::uuid
              AND ($3::uuid IS NULL OR m.branch_id = $3::uuid)
              AND m.deleted_at IS NULL
            FOR UPDATE OF m`,
          [libraryId, dto.memberId, scopedBranchId ?? null],
        )) as ManagerQrMemberDbRow[])
      : ((await manager.query(
          `SELECT m.id::text AS id, m.branch_id::text AS branch_id, m.member_code, m.name, m.status::text AS status,
                  m.shift_id::text AS shift_id, m.seat_id::text AS seat_id,
                  sh.name AS shift_name, sh.start_time AS shift_start_time, sh.end_time AS shift_end_time, s.seat_code
             FROM public.admin_members m
             LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
             LEFT JOIN public.admin_seats s ON s.id = m.seat_id AND s.library_id = m.library_id AND s.branch_id = m.branch_id AND s.deleted_at IS NULL
            WHERE m.library_id = $1::uuid
              AND ($3::uuid IS NULL OR m.branch_id = $3::uuid)
              AND m.deleted_at IS NULL
              AND (LOWER(m.member_code) = LOWER($2) OR LOWER(m.name) = LOWER($2) OR m.phone = $2 OR m.id::text = LOWER($2))
            ORDER BY (LOWER(m.member_code) = LOWER($2)) DESC, (m.phone = $2) DESC, m.id ASC
            LIMIT 1
            FOR UPDATE OF m`,
          [libraryId, dto.smartId!.trim(), scopedBranchId ?? null],
        )) as ManagerQrMemberDbRow[]);

    const member = memberRows[0];
    if (!member) throw new ManagerAttendanceQrScannerNotFoundException('Member not found in tenant/branch scope.');
    if (member.status !== 'ACTIVE') {
      throw new ManagerAttendanceQrScannerConflictException(`Member status is ${member.status}; check-in denied`);
    }
    const blRows = (await manager.query(
      `SELECT id::text AS id FROM public.admin_blacklist_entries bl
        WHERE bl.library_id = $1::uuid AND bl.status::text = 'BLACKLISTED' AND bl.deleted_at IS NULL
          AND (bl.ban_valid_until IS NULL OR bl.ban_valid_until >= $4::date)
          AND (bl.ban_scope::text = 'NETWORK_WIDE' OR bl.branch_id = $2::uuid)
          AND bl.member_id = $3::uuid
        LIMIT 1`,
      [libraryId, member.branch_id, member.id, clock.businessDate],
    )) as Array<{ id: string }>;
    if (blRows.length > 0) throw new ManagerAttendanceQrScannerConflictException('Member is actively blacklisted; check-in denied');

    const shiftWindow =
      member.shift_start_time && member.shift_end_time ? `${member.shift_start_time} - ${member.shift_end_time}` : null;

    const existingRows = (await manager.query(
      `SELECT id::text AS id, status::text AS status, in_time, out_time
         FROM public.manager_member_attendances
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND attendance_date = $4::date AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, member.branch_id, member.id, clock.businessDate],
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
      if (startMinutes !== null && clock.businessMinutes < startMinutes - MANAGER_QR_SCANNER_EARLY_GRACE_MINUTES) {
        const hoursEarly = Math.round(((startMinutes - clock.businessMinutes) / 60) * 10) / 10;
        const shiftName = member.shift_name ?? 'Assigned Shift';
        throw new ManagerAttendanceQrScannerConflictException(
          `[EARLY_SHIFT]|${member.name}|${member.member_code}|${shiftName}|${shiftWindow ?? member.shift_start_time ?? ''}|${clock.businessTime}|${hoursEarly}`,
        );
      }
    }

    let attendanceId: string; let status: string; let inTime: string | null; let outTime: string | null;

    if (resolvedAction === 'CHECK_OUT') {
      if (!existing || !existing.in_time || existing.out_time) {
        throw new ManagerAttendanceQrScannerConflictException('Cannot check out without an active check-in today');
      }
      attendanceId = existing.id;
      status = 'CHECKED_OUT';
      inTime = existing.in_time;
      outTime = clock.businessTime;
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET status = 'PRESENT'::public.manager_member_attendances_status_enum,
                out_time = $3, is_overstay = false, overstay_minutes = 0, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $4::uuid AND deleted_at IS NULL`,
        [libraryId, attendanceId, outTime, member.branch_id],
      );
    } else if (existing) {
      attendanceId = existing.id;
      status = 'CHECKED_IN';
      inTime = existing.in_time ?? clock.businessTime;
      outTime = null;
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET status = 'PRESENT'::public.manager_member_attendances_status_enum,
                in_time = COALESCE(in_time, $3), out_time = NULL,
                check_in_method = 'QR_SCANNER'::public.manager_member_attendances_check_in_method_enum,
                is_overstay = false, overstay_minutes = 0, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $4::uuid AND deleted_at IS NULL`,
        [libraryId, attendanceId, inTime, member.branch_id],
      );
    } else {
      attendanceId = randomUUID();
      status = 'CHECKED_IN';
      inTime = clock.businessTime;
      outTime = null;
      const insRaw = await manager.query(
        `INSERT INTO public.manager_member_attendances (
          id, library_id, branch_id, member_id, shift_id, seat_id, attendance_date, status, in_time, check_in_method, is_overstay, overstay_minutes, excused
        ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date, 'PRESENT'::public.manager_member_attendances_status_enum, $8, 'QR_SCANNER'::public.manager_member_attendances_check_in_method_enum, false, 0, false)
        ON CONFLICT (library_id, member_id, attendance_date) DO UPDATE SET
          status = 'PRESENT'::public.manager_member_attendances_status_enum, in_time = COALESCE(public.manager_member_attendances.in_time, EXCLUDED.in_time),
          out_time = NULL, check_in_method = 'QR_SCANNER'::public.manager_member_attendances_check_in_method_enum,
          is_overstay = false, overstay_minutes = 0, deleted_at = NULL, updated_at = NOW()
        RETURNING id::text AS id`,
        [attendanceId, libraryId, member.branch_id, member.id, member.shift_id, member.seat_id, clock.businessDate, inTime],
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
        seat: member.seat_code ?? MANAGER_QR_SCANNER_DEFAULT_SEAT, attendanceDate: clock.businessDate,
        action: resolvedAction, status, inTime, outTime, overrideApplied: Boolean(dto.overrideEarly),
      },
    };
  }
}
