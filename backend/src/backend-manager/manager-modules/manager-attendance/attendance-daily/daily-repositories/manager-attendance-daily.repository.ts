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
import { ManagerAttendanceDailyNotFoundException } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-exceptions/manager-attendance-daily.exceptions.js';
import { ManagerAttendanceDailyReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-read.repository.js';
import { recalculateConsecutiveAbsentDaysTx } from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-streak.helper.js';
import {
  applyServerOverstayFineTx,
  assertMemberEligibleForAttendanceTx,
  validateAttendanceTimeInvariants,
  type DailyAttendanceMemberRow,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily-write.helper.js';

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
   * Upserts a daily attendance row with eligibility, time-invariant, turnover verification,
   * partial unique index conflict handling, policy-based overstay fine, and deterministic streak recompute.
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
      `SELECT m.id::text AS id, m.branch_id::text AS branch_id, m.shift_id::text AS shift_id,
              m.seat_id::text AS seat_id, m.status::text AS status, m.expiry_date::text AS expiry_date,
              m.phone, sh.start_time AS shift_start, sh.end_time AS shift_end
         FROM public.admin_members m
         LEFT JOIN public.admin_shifts sh
           ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.branch_id = m.branch_id AND sh.deleted_at IS NULL
        WHERE m.library_id = $1::uuid AND m.id = $2::uuid
          AND ($3::uuid IS NULL OR m.branch_id = $3::uuid)
          AND m.deleted_at IS NULL
        FOR UPDATE OF m`,
      [libraryId, dto.memberId, branchId ?? null],
    )) as DailyAttendanceMemberRow[];

    const member = memberRows[0];
    if (!member) throw new ManagerAttendanceDailyNotFoundException('Member not found in tenant/branch scope.');
    await assertMemberEligibleForAttendanceTx(manager, libraryId, member, dto.status, targetDate);

    const existingRows = (await manager.query(
      `SELECT id::text AS id, status::text AS status, excused, in_time, out_time
         FROM public.manager_member_attendances
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND member_id = $3::uuid
          AND attendance_date = $4::date
          AND COALESCE(shift_id, '00000000-0000-0000-0000-000000000000'::uuid) = COALESCE($5::uuid, '00000000-0000-0000-0000-000000000000'::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, member.branch_id, member.id, targetDate, member.shift_id ?? null],
    )) as Array<{ id: string; status: string; excused: boolean; in_time?: string | null; out_time?: string | null }>;

    const existing = existingRows[0];
    validateAttendanceTimeInvariants(dto, existing?.in_time, member);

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
    const turnoverAction: 'SET' | 'CLEAR' | 'KEEP' =
      dto.status === 'CHECKED_OUT'
        ? 'SET'
        : dto.status === 'OVERSTAY' || dto.isOverstay === true || dto.outTime === ''
          ? 'CLEAR'
          : 'KEEP';

    let recordId: string;
    if (existing) {
      recordId = existing.id;
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET status = $3::public.manager_member_attendances_status_enum,
                in_time = COALESCE(NULLIF($4::varchar, ''), in_time),
                out_time = CASE WHEN $5::varchar IS NOT NULL THEN NULLIF($5::varchar, '') ELSE out_time END,
                check_in_method = $6::public.manager_member_attendances_check_in_method_enum,
                excused = $7::boolean,
                leave_reason = COALESCE($8, leave_reason),
                is_overstay = COALESCE($9::boolean, is_overstay),
                overstay_minutes = CASE WHEN $9::boolean = false THEN 0 ELSE overstay_minutes END,
                turnover_verified_at = CASE
                  WHEN $11::text = 'SET' THEN NOW()
                  WHEN $11::text = 'CLEAR' THEN NULL
                  ELSE turnover_verified_at
                END,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND id = $2::uuid AND branch_id = $10::uuid AND deleted_at IS NULL`,
        [libraryId, recordId, dbStatus, dto.inTime ?? null, dto.outTime ?? null, dbMethod, resolvedExcused, sanitizedReason, resolvedOverstay, member.branch_id, turnoverAction],
      );
    } else {
      recordId = randomUUID();
      const defaultInTime = dbStatus === ManagerAttendanceDbStatus.ABSENT ? null : clock.businessTime;
      const insertedRaw = await manager.query(
        `INSERT INTO public.manager_member_attendances (
          id, library_id, branch_id, member_id, shift_id, seat_id, attendance_date,
          status, in_time, out_time, check_in_method, is_overstay, overstay_minutes,
          excused, leave_reason, turnover_verified_at
        ) VALUES (
          $1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::uuid, $6::uuid, $7::date,
          $8::public.manager_member_attendances_status_enum, NULLIF($9::varchar, ''), NULLIF($10::varchar, ''),
          $11::public.manager_member_attendances_check_in_method_enum, $12::boolean, 0,
          $13::boolean, $14, CASE WHEN $16::text = 'SET' THEN NOW() ELSE NULL END
        )
        ON CONFLICT (library_id, member_id, attendance_date, COALESCE(shift_id, '00000000-0000-0000-0000-000000000000'::uuid)) WHERE deleted_at IS NULL
        DO UPDATE SET
          status = EXCLUDED.status,
          in_time = COALESCE(EXCLUDED.in_time, public.manager_member_attendances.in_time),
          out_time = CASE WHEN $10::varchar IS NOT NULL THEN NULLIF($10::varchar, '') ELSE public.manager_member_attendances.out_time END,
          check_in_method = EXCLUDED.check_in_method,
          excused = EXCLUDED.excused,
          leave_reason = COALESCE(EXCLUDED.leave_reason, public.manager_member_attendances.leave_reason),
          is_overstay = COALESCE($15::boolean, public.manager_member_attendances.is_overstay),
          overstay_minutes = CASE WHEN $15::boolean = false THEN 0 ELSE public.manager_member_attendances.overstay_minutes END,
          turnover_verified_at = CASE
            WHEN $16::text = 'SET' THEN NOW()
            WHEN $16::text = 'CLEAR' THEN NULL
            ELSE public.manager_member_attendances.turnover_verified_at
          END,
          updated_at = NOW()
        RETURNING id::text AS id`,
        [recordId, libraryId, member.branch_id, member.id, member.shift_id, member.seat_id, targetDate, dbStatus, dto.inTime ?? defaultInTime, dto.outTime ?? null, dbMethod, resolvedOverstay ?? false, resolvedExcused, sanitizedReason, resolvedOverstay, turnoverAction],
      );
      const insertedRows = Array.isArray(insertedRaw) ? ((Array.isArray(insertedRaw[0]) ? insertedRaw[0] : insertedRaw) as Array<{ id?: string }>) : [];
      if (insertedRows[0]?.id) recordId = insertedRows[0].id;
    }

    await recalculateConsecutiveAbsentDaysTx(manager, libraryId, member.branch_id, member.id);
    await applyServerOverstayFineTx(manager, libraryId, member.branch_id, member.id, targetDate, dto);

    const saved = await this.readRepository.findById(manager, libraryId, recordId, member.branch_id);
    if (!saved) throw new ManagerAttendanceDailyNotFoundException('Marked attendance record could not be reloaded.');
    return { record: saved, previousStatus: existing?.status ?? null };
  }
}
