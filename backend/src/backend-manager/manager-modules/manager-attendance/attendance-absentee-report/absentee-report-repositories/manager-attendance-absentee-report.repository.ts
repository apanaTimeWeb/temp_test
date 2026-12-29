// RESPONSIBILITY: Concern-split transactional write repository for absentee parent notifications and excused leave (Rules 7, 0G, 41, 95).
// FLOW: ManagerAttendanceAbsenteeReportService -> ManagerAttendanceAbsenteeReportRepository -> PostgreSQL

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import {
  MANAGER_ABSENTEE_REPORT_DEFAULT_LEAVE_DURATION,
  MANAGER_ABSENTEE_REPORT_DEFAULT_LEAVE_REASON,
  ManagerAttendanceRecordStatus,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';
import {
  ManagerAttendanceAbsenteeReportConflictException,
  ManagerAttendanceAbsenteeReportNotFoundException,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-exceptions/manager-attendance-absentee-report.exceptions.js';
import { ManagerAttendanceAbsenteeReportReadRepository } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-read.repository.js';
import { recalculateAbsenteeStreakTx } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-streak.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';
import type { SetAbsenteeExcusedLeaveDto } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.js';

function extractReturning<T>(raw: unknown): T[] {
  if (!Array.isArray(raw)) return [];
  return (Array.isArray(raw[0]) ? raw[0] : raw) as T[];
}

/**
 * [Scope: TENANT_DB] Transactional writes on public.manager_member_attendances (owner: attendance-daily).
 */
@Injectable()
export class ManagerAttendanceAbsenteeReportRepository {
  constructor(private readonly readRepository: ManagerAttendanceAbsenteeReportReadRepository) {}

  private async lockMember(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    branchId?: string,
  ): Promise<{ id: string; branch_id: string; status?: string }> {
    const rows = (await manager.query(
      `SELECT id::text AS id, branch_id::text AS branch_id, status::text AS status
         FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid
          AND ($3::uuid IS NULL OR branch_id = $3::uuid)
          AND deleted_at IS NULL
        FOR UPDATE`,
      [libraryId, memberId, branchId ?? null],
    )) as Array<{ id: string; branch_id: string; status?: string }>;
    if (!rows[0]) throw new ManagerAttendanceAbsenteeReportNotFoundException('Member not found in tenant/branch scope.');
    if (rows[0].status && rows[0].status.toUpperCase() !== 'ACTIVE') {
      throw new ManagerAttendanceAbsenteeReportConflictException(`Cannot update absentee record for ${rows[0].status} member.`);
    }
    return rows[0];
  }

  /**
   * Marks the latest ABSENT/EXCUSED attendance row as parent_notified inside tenant/branch scope, or upserts today's business date row.
   */
  async notifyParent(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    businessDate: string,
    branchId?: string,
  ): Promise<ManagerAbsenteeReportRowDomain> {
    const member = await this.lockMember(manager, libraryId, memberId, branchId);

    const updated = extractReturning<{ id: string }>(
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET parent_notified = true, updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $3::uuid
            AND id = (
              SELECT id FROM public.manager_member_attendances
               WHERE library_id = $1::uuid AND branch_id = $3::uuid AND member_id = $2::uuid
                 AND status::text IN ('ABSENT', 'EXCUSED') AND deleted_at IS NULL
               ORDER BY attendance_date DESC, id DESC LIMIT 1
            )
          RETURNING id::text AS id`,
        [libraryId, memberId, member.branch_id],
      ),
    );
    if (!updated[0]) {
      const inserted = extractReturning<{ id: string }>(
        await manager.query(
          `INSERT INTO public.manager_member_attendances (
             id, library_id, branch_id, member_id, attendance_date, status, parent_notified
           ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6::public.manager_member_attendances_status_enum, true)
           ON CONFLICT (library_id, member_id, attendance_date, COALESCE(shift_id, '00000000-0000-0000-0000-000000000000'::uuid)) WHERE deleted_at IS NULL
           DO UPDATE SET parent_notified = true, updated_at = NOW()
           WHERE public.manager_member_attendances.status::text IN ('ABSENT', 'EXCUSED')
           RETURNING id::text AS id`,
          [randomUUID(), libraryId, member.branch_id, memberId, businessDate, ManagerAttendanceRecordStatus.ABSENT],
        ),
      );
      if (!inserted[0]) {
        throw new ManagerAttendanceAbsenteeReportConflictException('Today attendance is already marked PRESENT/LATE; cannot record absentee notification on today row.');
      }
    }

    await recalculateAbsenteeStreakTx(manager, libraryId, member.branch_id, memberId);
    const row = await this.readRepository.findMemberReportRow(manager, libraryId, memberId, member.branch_id);
    if (!row) throw new ManagerAttendanceAbsenteeReportNotFoundException('Updated absentee member could not be reloaded.');
    return row;
  }

  /**
   * Persists or revokes excused leave status with explicit PG enum cast inside tenant/branch scope.
   */
  async setExcusedLeave(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    dto: SetAbsenteeExcusedLeaveDto,
    businessDate: string,
    branchId?: string,
  ): Promise<ManagerAbsenteeReportRowDomain> {
    const member = await this.lockMember(manager, libraryId, memberId, branchId);
    const nextStatus = dto.excused ? ManagerAttendanceRecordStatus.EXCUSED : ManagerAttendanceRecordStatus.ABSENT;
    const nextReason = dto.excused ? (dto.leaveReason?.trim() || MANAGER_ABSENTEE_REPORT_DEFAULT_LEAVE_REASON) : null;
    const nextDuration = dto.excused ? (dto.leaveDuration?.trim() || MANAGER_ABSENTEE_REPORT_DEFAULT_LEAVE_DURATION) : null;

    const updated = extractReturning<{ id: string }>(
      await manager.query(
        `UPDATE public.manager_member_attendances
            SET excused = $3::boolean,
                leave_reason = $4,
                leave_duration = $5,
                status = $6::public.manager_member_attendances_status_enum,
                updated_at = NOW()
          WHERE library_id = $1::uuid AND branch_id = $7::uuid
            AND id = (
              SELECT id FROM public.manager_member_attendances
               WHERE library_id = $1::uuid AND branch_id = $7::uuid AND member_id = $2::uuid
                 AND status::text IN ('ABSENT', 'EXCUSED') AND deleted_at IS NULL
               ORDER BY attendance_date DESC, id DESC LIMIT 1
            )
          RETURNING id::text AS id`,
        [libraryId, memberId, dto.excused, nextReason, nextDuration, nextStatus, member.branch_id],
      ),
    );
    if (!updated[0]) {
      const inserted = extractReturning<{ id: string }>(
        await manager.query(
          `INSERT INTO public.manager_member_attendances (
             id, library_id, branch_id, member_id, attendance_date, status, excused, leave_reason, leave_duration
           ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6::public.manager_member_attendances_status_enum, $7::boolean, $8, $9)
           ON CONFLICT (library_id, member_id, attendance_date, COALESCE(shift_id, '00000000-0000-0000-0000-000000000000'::uuid)) WHERE deleted_at IS NULL
           DO UPDATE SET
             status = EXCLUDED.status,
             excused = EXCLUDED.excused,
             leave_reason = EXCLUDED.leave_reason,
             leave_duration = EXCLUDED.leave_duration,
             updated_at = NOW()
           WHERE public.manager_member_attendances.status::text IN ('ABSENT', 'EXCUSED')
           RETURNING id::text AS id`,
          [randomUUID(), libraryId, member.branch_id, memberId, businessDate, nextStatus, dto.excused, nextReason, nextDuration],
        ),
      );
      if (!inserted[0]) {
        throw new ManagerAttendanceAbsenteeReportConflictException('Today attendance is already marked PRESENT/LATE; cannot overwrite with absentee/excused leave.');
      }
    }

    await recalculateAbsenteeStreakTx(manager, libraryId, member.branch_id, memberId);
    const row = await this.readRepository.findMemberReportRow(manager, libraryId, memberId, member.branch_id);
    if (!row) throw new ManagerAttendanceAbsenteeReportNotFoundException('Updated absentee member could not be reloaded.');
    return row;
  }
}
