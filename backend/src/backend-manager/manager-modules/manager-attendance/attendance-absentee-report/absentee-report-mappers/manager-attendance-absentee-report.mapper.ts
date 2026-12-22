// RESPONSIBILITY: Pure row-to-domain mapper and CSV injection sanitizer for manager absentee report (Rules 70, 89).
// FLOW: read/write repositories | service -> ManagerAttendanceAbsenteeReportMapper -> Domain / CSV

import { MANAGER_ABSENTEE_REPORT_DEFAULT_SHIFT } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-constants/manager-attendance-absentee-report.constants.js';

import type { ManagerAbsenteeReportRowDomain } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-domain/manager-attendance-absentee-report.domain.js';
import type { ManagerAbsenteeDbRow } from '@/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-types/manager-attendance-absentee-report.types.js';

const CSV_FORMULA_PREFIX_RE = /^[\u0000-\u0020]*[=+\-@]/;

/**
 * Escapes a CSV cell per RFC 4180 and neutralizes spreadsheet formula injection (Rule 17/46).
 */
export function escapeCsvCell(raw: string): string {
  const safe = CSV_FORMULA_PREFIX_RE.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

/**
 * Pure mapper converting DB absentee rows into ManagerAbsenteeReportRowDomain.
 */
export class ManagerAttendanceAbsenteeReportMapper {
  static toDomain(row: ManagerAbsenteeDbRow): ManagerAbsenteeReportRowDomain {
    return {
      memberId: row.member_id,
      branchId: row.branch_id,
      name: row.name,
      smartId: row.member_code,
      shift: row.shift_name ?? MANAGER_ABSENTEE_REPORT_DEFAULT_SHIFT,
      daysAbsent: Number(row.consecutive_absent_days ?? 0),
      lastSeen: row.last_seen ?? 'N/A',
      parentPhone: row.parent_phone ?? null,
      parentEmail: row.parent_email ?? null,
      parentNotified: Boolean(row.parent_notified),
      excused: Boolean(row.excused),
      leaveReason: row.leave_reason ?? null,
      leaveDuration: row.leave_duration ?? null,
    };
  }

  static toEntity<T extends Record<string, unknown>>(domain: T): T {
    return { ...domain };
  }
}
