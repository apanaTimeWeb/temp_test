// RESPONSIBILITY: Concern-split transactional write repository for manager daily attendance (Rules 7, 0G, 41, 95).
// FLOW: ManagerAttendanceDailyService -> ManagerAttendanceDailyRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_ATTENDANCE_METHOD_TO_DB,
  MANAGER_ATTENDANCE_STATUS_TO_DB,
  ManagerAttendanceDbCheckInMethod,
  ManagerAttendanceDbStatus,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-constants/manager-attendance-daily.constants.js';
import {
  ManagerAttendanceDailyConflictException,
  ManagerAttendanceDailyNotFoundException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-exceptions/manager-attendance-daily.exceptions.js';
import { ManagerAttendanceDailyReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-read.repository.js';

import type { EntityManager } from 'typeorm';
import type { MarkManagerDailyAttendanceDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-dto/manager-attendance-daily.dto.js';
import type {
  ManagerAttendanceDailyBusinessClock,
  ManagerAttendanceDailyMarkOutcome,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-types/manager-attendance-daily.types.js';

/**
 * [Scope: TENANT_DB] Transactional writes on manager_member_attendances and admin_members.consecutive_absent_days.
 */
@Injectable()
export class ManagerAttendanceDailyRepository {
  constructor(private readonly readRepository: ManagerAttendanceDailyReadRepository) {}

  /**
   * Upserts a daily attendance row with explicit PG enum casts, branch isolation, and idempotent absent-day streak logic.
   */
  async markAttendance(
    manager: EntityManager,
    libraryId: string,
    dto: MarkManagerDailyAttendanceDto,
    targetDate: string,
    clock: ManagerAttendanceDailyBusinessClock,
    branchId?: string,
  ): Promise<ManagerAttendanceDailyMarkOutcome> {
    const memberRows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, shift_id::text AS shift_id, seat_id::text AS seat_id, status::text AS status, phone
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, dto.memberId, branchId ?? null],
    )) as Array<{ id: string; branch_id: string; shift_id: string | null; seat_id: string | null; status?: string; phone?: string | null }>;

    const member = memberRows[0];
    if (!member) throw new ManagerAttendanceDailyNotFoundException('Member not found in tenant/branch scope.');
    if (['PRESENT', 'LATE', 'CHECKED_IN', 'OVERSTAY'].includes(dto.status)) {
      if ((member.status ?? '').toUpperCase() === 'BLOCKED') {
        throw new ManagerAttendanceDailyConflictException('Blacklisted/blocked member cannot be checked in.');
      }
      const phoneDigits = String(member.phone ?? '').replace(/\D/g, '').slice(-10);
      const banRows = (await manager.query(
        `SELECT id::text AS id FROM public.admin_blacklist_entries
          WHERE library_id = $1::uuid AND deleted_at IS NULL AND status::text = 'BLACKLISTED'
            AND (ban_valid_until IS NULL OR ban_valid_until >= $4::date)
            AND (ban_scope::text = 'NETWORK_WIDE' OR branch_id = $2::uuid)
            AND (member_id = $3::uuid OR ($5::text <> '' AND RIGHT(REGEXP_REPLACE(COALESCE(phone, ''), '\\D', '', 'g'), 10) = $5::text))
          LIMIT 1`,
        [libraryId, member.branch_id, member.id, targetDate, phoneDigits.length >= 7 ? phoneDigits : ''],
      )) as Array<{ id: string }>;
      if (banRows[0]) {
        throw new ManagerAttendanceDailyConflictException('Blacklisted/blocked member cannot be checked in.');
      }
    }

    const existingRows = (await manager.query(
      `SELECT id::text AS id, status::text AS status, excused
         FROM public.manager_member_attendances
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND attendance_date = $4::date AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, member.branch_id, member.id, targetDate],
    )) as Array<{ id: string; status: string; excused: boolean }>;

    const existing = existingRows[0];
    const dbStatus = MANAGER_ATTENDANCE_STATUS_TO_DB[dto.status];
    const dbMethod = dto.checkInMethod ? MANAGER_ATTENDANCE_METHOD_TO_DB[dto.checkInMethod] : ManagerAttendanceDbCheckInMethod.MANUAL;
    const resolvedExcused = dto.excused ?? (dto.status === 'ON_LEAVE' || dto.status === 'EXCUSED' ? true : existing?.excused ?? false);
    const resolvedOverstay =
      dto.isOverstay !== undefined
        ? dto.isOverstay
        : dto.status === 'OVERSTAY'
          ? true
          : dto.status === 'CHECKED_OUT'
            ? false
            : null;
    const sanitizedReason = dto.leaveReason?.trim() ? dto.leaveReason.trim().slice(0, 255) : null;

    let recordId: string;
    if (existing) {
      recordId = existing.id;
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET status = $3::public.manager_member_attendances_status_enum,
                in_time = COALESCE($4, in_time),
                out_time = CASE WHEN $5::varchar IS NOT NULL THEN NULLIF($5::varchar, '') ELSE out_time END,
                check_in_method = $6::public.manager_member_attendances_check_in_method_enum,
                excused = $7::boolean,
                leave_reason = COALESCE($8, leave_reason),
                is_overstay = COALESCE($9::boolean, is_overstay),
                overstay_minutes = CASE WHEN $9::boolean = false THEN 0 ELSE overstay_minutes END,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $10::uuid AND deleted_at IS NULL`,
        [libraryId, recordId, dbStatus, dto.inTime ?? null, dto.outTime ?? null, dbMethod, resolvedExcused, sanitizedReason, resolvedOverstay, member.branch_id],
      );
    } else {
      recordId = randomUUID();
      const defaultInTime = dbStatus === ManagerAttendanceDbStatus.ABSENT ? null : clock.businessTime;
      const insertedRaw = await manager.query(
        `INSERT INTO public.manager_member_attendances (
          id, library_id, branch_id, member_id, shift_id, seat_id, attendance_date,
          status, in_time, out_time, check_in_method, is_overstay, overstay_minutes, excused, leave_reason
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date,
          $8::public.manager_member_attendances_status_enum, $9, NULLIF($10::varchar, ''),
          $11::public.manager_member_attendances_check_in_method_enum, $12::boolean, 0, $13::boolean, $14
        )
        ON CONFLICT (library_id, member_id, attendance_date)
        DO UPDATE SET
          status = EXCLUDED.status,
          in_time = COALESCE(EXCLUDED.in_time, public.manager_member_attendances.in_time),
          out_time = CASE WHEN $10::varchar IS NOT NULL THEN NULLIF($10::varchar, '') ELSE public.manager_member_attendances.out_time END,
          check_in_method = EXCLUDED.check_in_method,
          excused = EXCLUDED.excused,
          leave_reason = COALESCE(EXCLUDED.leave_reason, public.manager_member_attendances.leave_reason),
          is_overstay = COALESCE($15::boolean, public.manager_member_attendances.is_overstay),
          overstay_minutes = CASE WHEN $15::boolean = false THEN 0 ELSE public.manager_member_attendances.overstay_minutes END,
          deleted_at = NULL,
          updated_at = NOW()
        RETURNING id::text AS id`,
        [recordId, libraryId, member.branch_id, member.id, member.shift_id, member.seat_id, targetDate, dbStatus, dto.inTime ?? defaultInTime, dto.outTime ?? null, dbMethod, resolvedOverstay ?? false, resolvedExcused, sanitizedReason, resolvedOverstay],
      );
      const insertedRows = Array.isArray(insertedRaw) ? ((Array.isArray(insertedRaw[0]) ? insertedRaw[0] : insertedRaw) as Array<{ id?: string }>) : [];
      if (insertedRows[0]?.id) recordId = insertedRows[0].id;
    }

    const wasUnexcusedAbsent = existing?.status === ManagerAttendanceDbStatus.ABSENT && !existing.excused;
    const isNowUnexcusedAbsent = dbStatus === ManagerAttendanceDbStatus.ABSENT && !resolvedExcused;
    if (isNowUnexcusedAbsent && !wasUnexcusedAbsent) {
      await manager.query(
        `UPDATE public.admin_members
            SET consecutive_absent_days = COALESCE(consecutive_absent_days, 0) + 1, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, member.id, member.branch_id],
      );
    } else if (dbStatus === ManagerAttendanceDbStatus.PRESENT || dbStatus === ManagerAttendanceDbStatus.LATE) {
      await manager.query(
        `UPDATE public.admin_members
            SET consecutive_absent_days = 0, updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $3::uuid AND deleted_at IS NULL`,
        [libraryId, member.id, member.branch_id],
      );
    }

    if ((dto.status === 'OVERSTAY' || dto.isOverstay === true) && dto.overstayFineMinor && dto.overstayFineMinor > 0) {
      const existingFine = (await manager.query(
        `SELECT 1 FROM public.manager_fines
          WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
            AND fine_type = 'LATE_FEE'::public.manager_fines_fine_type_enum
            AND due_date = $4::date AND deleted_at IS NULL
          LIMIT 1`,
        [libraryId, member.branch_id, member.id, targetDate],
      )) as Array<{ '?column?': number }>;
      if (!existingFine[0]) {
        await manager.query(
          `INSERT INTO public.manager_fines (
             id, library_id, branch_id, member_id, fine_type, amount_minor, waived_minor,
             currency, days_overdue, due_date, status
           ) VALUES (
             $1::uuid, $2::uuid, $3::uuid, $4::uuid,
             'LATE_FEE'::public.manager_fines_fine_type_enum, $5::bigint, 0,
             'INR', 0, $6::date, 'PENDING'::public.manager_fines_status_enum
           )`,
          [randomUUID(), libraryId, member.branch_id, member.id, String(dto.overstayFineMinor), targetDate],
        );
      }
    }

    const saved = await this.readRepository.findById(manager, libraryId, recordId, member.branch_id);
    if (!saved) throw new ManagerAttendanceDailyNotFoundException('Marked attendance record could not be reloaded.');
    return { record: saved, previousStatus: existing?.status ?? null };
  }
}
