// RESPONSIBILITY: Parameterized SQL repository for manager absentee report and parent notification logging.
// FLOW: ManagerAttendanceAbsenteeReportService -> ManagerAttendanceAbsenteeReportRepository -> PostgreSQL (manager_member_attendances, admin_members, admin_shifts)

import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';

import { ManagerAttendanceAbsenteeReportNotFoundException } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-exceptions/manager-attendance-absentee-report.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';
import type {
  ManagerAbsenteeReportQueryDto,
  SetAbsenteeExcusedLeaveDto,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.js';

interface AbsenteeRow {
  member_id: string;
  branch_id: string;
  name: string;
  member_code: string;
  shift_name: string | null;
  consecutive_absent_days: number;
  last_seen: string | null;
  parent_phone: string | null;
  parent_email: string | null;
  parent_notified: boolean;
  excused: boolean;
  leave_reason: string | null;
  leave_duration: string | null;
}

/**
 * [Scope: TENANT_DB] manager-attendance-absentee-report.repository implementation.
 */
@Injectable()
export class ManagerAttendanceAbsenteeReportRepository {
  async listAbsentees(
    manager: EntityManager,
    libraryId: string,
    query: ManagerAbsenteeReportQueryDto,
  ): Promise<ManagerAbsenteeReportRowDomain[]> {
    const minDays = query.minDays ?? 1;
    const params: unknown[] = [libraryId, minDays];
    let where = `m.library_id = $1::uuid AND m.deleted_at IS NULL AND m.status = 'ACTIVE' AND COALESCE(m.consecutive_absent_days, 0) >= $2`;
    if (query.branchId) {
      params.push(query.branchId);
      where += ` AND m.branch_id = $${params.length}::uuid`;
    }

    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 100));
    const offset = (page - 1) * limit;
    params.push(limit, offset);

    const rows = (await manager.query(
      `SELECT
        m.id AS member_id,
        m.branch_id,
        m.name,
        m.member_code,
        sh.name AS shift_name,
        COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days,
        (SELECT MAX(a.attendance_date)::text
           FROM public.manager_member_attendances a
          WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
            AND a.status::text IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT', 'LATE')) AS last_seen,
        m.parent_phone,
        m.email AS parent_email,
        COALESCE((
          SELECT a.parent_notified
            FROM public.manager_member_attendances a
           WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
             AND a.status::text IN ('ABSENT', 'EXCUSED')
           ORDER BY a.attendance_date DESC LIMIT 1
        ), false) AS parent_notified,
        COALESCE((
          SELECT a.excused
            FROM public.manager_member_attendances a
           WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
             AND a.status::text IN ('ABSENT', 'EXCUSED')
           ORDER BY a.attendance_date DESC LIMIT 1
        ), false) AS excused,
        (SELECT a.leave_reason
           FROM public.manager_member_attendances a
          WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
            AND a.status::text IN ('ABSENT', 'EXCUSED')
          ORDER BY a.attendance_date DESC LIMIT 1) AS leave_reason,
        (SELECT a.leave_duration
           FROM public.manager_member_attendances a
          WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
            AND a.status::text IN ('ABSENT', 'EXCUSED')
          ORDER BY a.attendance_date DESC LIMIT 1) AS leave_duration
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
      WHERE ${where}
      ORDER BY m.consecutive_absent_days DESC, m.name ASC
      LIMIT $${params.length - 1}::int OFFSET $${params.length}::int`,
      params,
    )) as AbsenteeRow[];

    return rows.map((r) => ({
      memberId: r.member_id,
      branchId: r.branch_id,
      name: r.name,
      smartId: r.member_code,
      shift: r.shift_name ?? 'Full Day',
      daysAbsent: r.consecutive_absent_days,
      lastSeen: r.last_seen ?? 'N/A',
      parentPhone: r.parent_phone,
      parentEmail: r.parent_email,
      parentNotified: Boolean(r.parent_notified),
      excused: Boolean(r.excused),
      leaveReason: r.leave_reason,
      leaveDuration: r.leave_duration,
    }));
  }

  private async findMemberReportRow(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
  ): Promise<ManagerAbsenteeReportRowDomain> {
    const detailRows = (await manager.query(
      `SELECT
        m.id AS member_id,
        m.branch_id,
        m.name,
        m.member_code,
        sh.name AS shift_name,
        COALESCE(m.consecutive_absent_days, 0)::int AS consecutive_absent_days,
        (SELECT MAX(a.attendance_date)::text
           FROM public.manager_member_attendances a
          WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
            AND a.status::text IN ('PRESENT', 'CHECKED_IN', 'CHECKED_OUT', 'LATE')) AS last_seen,
        m.parent_phone,
        m.email AS parent_email,
        COALESCE((
          SELECT a.parent_notified
            FROM public.manager_member_attendances a
           WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
             AND a.status::text IN ('ABSENT', 'EXCUSED')
           ORDER BY a.attendance_date DESC LIMIT 1
        ), false) AS parent_notified,
        COALESCE((
          SELECT a.excused
            FROM public.manager_member_attendances a
           WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
             AND a.status::text IN ('ABSENT', 'EXCUSED')
           ORDER BY a.attendance_date DESC LIMIT 1
        ), false) AS excused,
        (SELECT a.leave_reason
           FROM public.manager_member_attendances a
          WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
            AND a.status::text IN ('ABSENT', 'EXCUSED')
          ORDER BY a.attendance_date DESC LIMIT 1) AS leave_reason,
        (SELECT a.leave_duration
           FROM public.manager_member_attendances a
          WHERE a.library_id = m.library_id AND a.member_id = m.id AND a.deleted_at IS NULL
            AND a.status::text IN ('ABSENT', 'EXCUSED')
          ORDER BY a.attendance_date DESC LIMIT 1) AS leave_duration
       FROM public.admin_members m
       LEFT JOIN public.admin_shifts sh ON sh.id = m.shift_id AND sh.library_id = m.library_id AND sh.deleted_at IS NULL
      WHERE m.library_id = $1::uuid AND m.id = $2::uuid AND m.deleted_at IS NULL`,
      [libraryId, memberId],
    )) as AbsenteeRow[];
    const r = detailRows[0];
    if (!r) throw new ManagerAttendanceAbsenteeReportNotFoundException('Member not found');

    return {
      memberId: r.member_id,
      branchId: r.branch_id,
      name: r.name,
      smartId: r.member_code,
      shift: r.shift_name ?? 'Full Day',
      daysAbsent: r.consecutive_absent_days,
      lastSeen: r.last_seen ?? 'N/A',
      parentPhone: r.parent_phone,
      parentEmail: r.parent_email,
      parentNotified: Boolean(r.parent_notified),
      excused: Boolean(r.excused),
      leaveReason: r.leave_reason,
      leaveDuration: r.leave_duration,
    };
  }

  async notifyParent(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
  ): Promise<ManagerAbsenteeReportRowDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string }>;

    const member = memberRows[0];
    if (!member) throw new ManagerAttendanceAbsenteeReportNotFoundException('Member not found');

    const updRaw = await manager.query(
      `UPDATE public.manager_member_attendances
          SET parent_notified = true, updated_at = NOW()
        WHERE library_id = $1::uuid
          AND id = (
            SELECT id FROM public.manager_member_attendances
             WHERE library_id = $1::uuid AND member_id = $2::uuid
               AND status::text IN ('ABSENT', 'EXCUSED') AND deleted_at IS NULL
             ORDER BY attendance_date DESC LIMIT 1
          )
        RETURNING id`,
      [libraryId, memberId],
    );
    const updated = (Array.isArray(updRaw[0]) ? updRaw[0] : updRaw) as Array<{ id: string }>;
    if (!updated[0]) {
      await manager.query(
        `INSERT INTO public.manager_member_attendances (
           id, library_id, branch_id, member_id, attendance_date, status, parent_notified
         ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, CURRENT_DATE, 'ABSENT', true)
         ON CONFLICT (library_id, member_id, attendance_date)
         DO UPDATE SET parent_notified = true, updated_at = NOW()`,
        [randomUUID(), libraryId, member.branch_id, memberId],
      );
    }

    return this.findMemberReportRow(manager, libraryId, memberId);
  }

  async setExcusedLeave(
    manager: EntityManager,
    libraryId: string,
    memberId: string,
    dto: SetAbsenteeExcusedLeaveDto,
  ): Promise<ManagerAbsenteeReportRowDomain> {
    const memberRows = (await manager.query(
      `SELECT id, branch_id FROM public.admin_members
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, memberId],
    )) as Array<{ id: string; branch_id: string }>;

    const member = memberRows[0];
    if (!member) throw new ManagerAttendanceAbsenteeReportNotFoundException('Member not found');

    const nextStatus = dto.excused ? 'EXCUSED' : 'ABSENT';
    const nextReason = dto.excused ? (dto.leaveReason?.trim() || 'Authorized Leave') : null;
    const nextDuration = dto.excused ? (dto.leaveDuration?.trim() || '10 Days') : null;

    const updRaw = await manager.query(
      `UPDATE public.manager_member_attendances
          SET excused = $3,
              leave_reason = $4,
              leave_duration = $5,
              status = $6,
              updated_at = NOW()
        WHERE library_id = $1::uuid
          AND id = (
            SELECT id FROM public.manager_member_attendances
             WHERE library_id = $1::uuid AND member_id = $2::uuid
               AND status::text IN ('ABSENT', 'EXCUSED') AND deleted_at IS NULL
             ORDER BY attendance_date DESC LIMIT 1
          )
        RETURNING id`,
      [libraryId, memberId, dto.excused, nextReason, nextDuration, nextStatus],
    );
    const updated = (Array.isArray(updRaw[0]) ? updRaw[0] : updRaw) as Array<{ id: string }>;
    if (!updated[0]) {
      await manager.query(
        `INSERT INTO public.manager_member_attendances (
           id, library_id, branch_id, member_id, attendance_date, status, excused, leave_reason, leave_duration
         ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, CURRENT_DATE, $5, $6, $7, $8)
         ON CONFLICT (library_id, member_id, attendance_date)
         DO UPDATE SET
           status = EXCLUDED.status,
           excused = EXCLUDED.excused,
           leave_reason = EXCLUDED.leave_reason,
           leave_duration = EXCLUDED.leave_duration,
           updated_at = NOW()`,
        [randomUUID(), libraryId, member.branch_id, memberId, nextStatus, dto.excused, nextReason, nextDuration],
      );
    }

    return this.findMemberReportRow(manager, libraryId, memberId);
  }
}
