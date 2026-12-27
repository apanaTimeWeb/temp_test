// RESPONSIBILITY: Zero-dependency local RAG markdown mapper for manager-attendance/attendance-staff GET endpoints with PII scrubbing (Rule 117).
// FLOW: ManagerAttendanceStaffQueryController (?format=rag) -> manager-attendance-staff-rag.mapper -> text/markdown

import type {
  ManagerStaffAttendanceRecord,
  ManagerStaffLeaveRecord,
  ManagerStaffRosterItem,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-constants/manager-attendance-staff.constants.js';

function sanitizeText(value: string | null | undefined): string {
  return String(value ?? '').replace(/\r?\n/g, ' ').trim();
}

/**
 * Formats staff attendance rows as PII-free markdown summary (strips staffId, staffName, and free-text notes).
 */
export function mapManagerStaffAttendanceToRag(
  records: readonly ManagerStaffAttendanceRecord[],
): string {
  if (records.length === 0) {
    return '# Staff Attendance Summary\n\n- No staff attendance records found for the requested scope.';
  }
  const counts = new Map<string, number>();
  for (const row of records) {
    const status = sanitizeText(row.status).toUpperCase() || 'UNKNOWN';
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  const lines = Array.from(counts.entries()).map(([status, count]) => `- ${status}: ${count}`);
  const sampleDate = sanitizeText(records[0]?.attendanceDate) || '—';
  return ['# Staff Attendance Summary', '', `- Date: ${sampleDate}`, `- Total Records: ${records.length}`, ...lines].join('\n');
}

/**
 * Formats active staff roster as PII-free markdown summary (strips id, staffCode, and name).
 */
export function mapManagerStaffRosterToRag(
  items: readonly ManagerStaffRosterItem[],
): string {
  if (items.length === 0) {
    return '# Staff Roster Summary\n\n- No active staff members found in current branch scope.';
  }
  const roleCounts = new Map<string, number>();
  for (const item of items) {
    const role = sanitizeText(item.roleLabel) || 'STAFF';
    roleCounts.set(role, (roleCounts.get(role) ?? 0) + 1);
  }
  const lines = Array.from(roleCounts.entries()).map(([role, count]) => `- ${role}: ${count}`);
  return ['# Staff Roster Summary', '', `- Active Staff Count: ${items.length}`, ...lines].join('\n');
}

/**
 * Formats staff leave requests as PII-free markdown summary (strips staffId, staffName, and free-text reason).
 */
export function mapManagerStaffLeavesToRag(
  leaves: readonly ManagerStaffLeaveRecord[],
): string {
  if (leaves.length === 0) {
    return '# Staff Leave Requests Summary\n\n- No leave requests found in current branch scope.';
  }
  const lines = leaves.map(
    (leave) =>
      `- [${sanitizeText(leave.status).toUpperCase() || 'PENDING'}] ${sanitizeText(leave.leaveType).toUpperCase() || 'LEAVE'} (${sanitizeText(leave.fromDate)} to ${sanitizeText(leave.toDate)}, ${leave.daysCount} day(s))`,
  );
  return ['# Staff Leave Requests Summary', '', `- Total Requests: ${leaves.length}`, ...lines].join('\n');
}
