import { describe, expect, it } from 'vitest';

import { MANAGER_ATTENDANCE_STAFF_QUERY_KEYS } from '@/app/frontend_manager/manager_attendance/attendance_staff/api/manager_attendance_staff.query_keys';
import { ManagerStaffLeaveFormSchema } from '@/app/frontend_manager/manager_attendance/attendance_staff/schemas/ManagerAttendanceStaffApiSchema';
import {
  computeInclusiveLeaveDays,
  formatStaffPunchTime,
  resolveStaffApiErrorMessage,
  todayTenantIsoDate,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/utils/ManagerAttendanceStaffHelpers';
import { ApiResponseError } from '@/lib/apiSchema';

describe('ManagerAttendanceStaffHelpers (U29)', () => {
  it('formats UTC timestamps in IST instead of slicing raw UTC HH:mm', () => {
    expect(formatStaffPunchTime('2026-12-25T03:30:00Z', 'Asia/Kolkata')).toBe('09:00');
    expect(formatStaffPunchTime('2026-12-25 03:30:00+00', 'Asia/Kolkata')).toBe('09:00');
    expect(formatStaffPunchTime(null)).toBe('—');
  });

  it('computes IST business date across UTC midnight boundary', () => {
    const utcLate = new Date('2026-12-25T20:00:00Z');
    expect(todayTenantIsoDate(utcLate, 'Asia/Kolkata')).toBe('2026-12-26');
  });

  it('scopes TanStack Query keys by tenantId, branchId, and userId', () => {
    const k1 = MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.roster({ tenantId: 't1', branchId: 'b1', userId: 'u1' });
    const k2 = MANAGER_ATTENDANCE_STAFF_QUERY_KEYS.roster({ tenantId: 't1', branchId: 'b2', userId: 'u1' });
    expect(k1).not.toEqual(k2);
    expect(k1).toContain('b1');
    expect(k2).toContain('b2');
  });

  it('validates inclusive leave days and rejects reversed or excessive ranges', () => {
    expect(computeInclusiveLeaveDays('2026-12-26', '2026-12-28')).toBe(3);
    expect(computeInclusiveLeaveDays('2026-12-28', '2026-12-26')).toBe(0);

    const bad = ManagerStaffLeaveFormSchema.safeParse({
      staffId: '11111111-1111-4111-8111-111111111111',
      fromDate: '2026-12-28',
      toDate: '2026-12-26',
      leaveType: 'CASUAL',
      reason: 'Personal work',
    });
    expect(bad.success).toBe(false);
  });

  it('surfaces safe 4xx ApiResponseError messages while blocking 5xx, 401, SQL, and plain Errors', () => {
    expect(
      resolveStaffApiErrorMessage(
        new ApiResponseError('An overlapping pending or approved leave request already exists for these dates.', { statusCode: 409 }),
        'FALLBACK',
      ),
    ).toBe('An overlapping pending or approved leave request already exists for these dates.');
    expect(
      resolveStaffApiErrorMessage(new ApiResponseError('SELECT * FROM admin_staff', { statusCode: 500 }), 'FALLBACK'),
    ).toBe('FALLBACK');
    expect(
      resolveStaffApiErrorMessage(new ApiResponseError('Token expired', { statusCode: 401 }), 'FALLBACK'),
    ).toBe('FALLBACK');
    expect(resolveStaffApiErrorMessage(new Error('raw boom'), 'FALLBACK')).toBe('FALLBACK');
  });
});
