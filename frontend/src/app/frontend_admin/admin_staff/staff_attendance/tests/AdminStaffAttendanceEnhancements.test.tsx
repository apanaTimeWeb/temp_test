import { describe, expect, it } from 'vitest';
import { renderHook } from '@testing-library/react';
import { vi } from 'vitest';
import {
  ADMIN_STAFF_ATTENDANCE_QUERY_KEYS,
  buildStaffAttendanceScopeKey,
} from '@/app/frontend_admin/admin_staff/staff_attendance/api/admin_staff_attendance.query_keys';
import { ADMIN_STAFF_ATTENDANCE_ROUTES } from '@/app/frontend_admin/admin_staff/staff_attendance/config/admin_staff_attendance.url_config';
import {
  ADMIN_STAFF_ATTENDANCE_HTTP_STATUS,
  ADMIN_STAFF_ATTENDANCE_SKELETON_KPIS,
  ADMIN_STAFF_ATTENDANCE_SKELETON_ROWS,
} from '@/app/frontend_admin/admin_staff/staff_attendance/constants/admin_staff_attendance.constants';
import {
  escapeAttendanceCsvCell,
  escapeAttendanceExcelCell,
} from '@/app/frontend_admin/admin_staff/staff_attendance/utils/adminStaffAttendanceExports';
import {
  resolveAdminStaffAttendanceErrorMessage,
  toAttendanceIsoTimestampForDate,
} from '@/app/frontend_admin/admin_staff/staff_attendance/utils/resolveAdminStaffAttendanceErrorMessage';
import { ApiResponseError } from '@/lib/apiSchema';

describe('staff_attendance enhancements', () => {
  it('sanitizes unsafe internal/Prisma/SQL/raw-code/5xx ApiResponseError messages', () => {
    const err = new ApiResponseError('PrismaClientKnownRequestError: SQL syntax stack trace', {
      statusCode: ADMIN_STAFF_ATTENDANCE_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    });
    expect(resolveAdminStaffAttendanceErrorMessage(err, { generic: 'Safe fallback' })).toBe('Safe fallback');
    expect(resolveAdminStaffAttendanceErrorMessage(new ApiResponseError('STAFF_ATTENDANCE_DB_ERROR'), { generic: 'Safe fallback' })).toBe('Safe fallback');
    expect(resolveAdminStaffAttendanceErrorMessage(new ApiResponseError('relation "admin_staff_attendance" does not exist'), { generic: 'Safe fallback' })).toBe('Safe fallback');
    expect(resolveAdminStaffAttendanceErrorMessage(new ApiResponseError('Gateway timeout', { statusCode: 504 }), { timeout: 'Timed out' })).toBe('Timed out');
    expect(resolveAdminStaffAttendanceErrorMessage(new ApiResponseError('Server crash', { statusCode: 500 }), { generic: 'Safe fallback' })).toBe('Safe fallback');
  });

  it('maps timeout and network errors and converts 12h/24h clocks to ISO timestamps', () => {
    const timeoutErr = new ApiResponseError('timeout', {
      statusCode: ADMIN_STAFF_ATTENDANCE_HTTP_STATUS.REQUEST_TIMEOUT,
    });
    const networkErr = new ApiResponseError('offline', { errorCode: 'NETWORK_ERROR' });
    expect(resolveAdminStaffAttendanceErrorMessage(timeoutErr, { timeout: 'Timed out' })).toBe('Timed out');
    expect(resolveAdminStaffAttendanceErrorMessage(networkErr, { network: 'No internet' })).toBe('No internet');
    expect(toAttendanceIsoTimestampForDate('2026-12-15', '07:20 AM')).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(toAttendanceIsoTimestampForDate('2026-12-15', '15:35')).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it('neutralizes formula injection and escapes HTML in CSV and Excel cells', () => {
    expect(escapeAttendanceCsvCell('=CMD|"/C calc"!A0')).toBe(`"'=CMD|""/C calc""!A0"`);
    expect(escapeAttendanceExcelCell('=1+1<script>&"\'')).toBe("&#39;=1+1&lt;script&gt;&amp;&quot;&#39;");
    expect(escapeAttendanceCsvCell(8.25)).toBe('"8.25"');
  });

  it('includes role, libraryId, branchId, and userId in query and scope keys', () => {
    const scopeA = { role: 'admin', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-1' };
    const scopeB = { role: 'library_owner', libraryId: 'lib-1', branchId: 'br-1', userId: 'u-2' };
    expect(buildStaffAttendanceScopeKey(scopeA)).not.toBe(buildStaffAttendanceScopeKey(scopeB));
    expect(ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.logs(scopeA)).not.toEqual(
      ADMIN_STAFF_ATTENDANCE_QUERY_KEYS.logs(scopeB),
    );
  });

  it('exports stable skeleton keys and module-owned canonical index route', () => {
    expect(ADMIN_STAFF_ATTENDANCE_SKELETON_KPIS.length).toBe(4);
    expect(ADMIN_STAFF_ATTENDANCE_SKELETON_ROWS.length).toBe(5);
    expect(ADMIN_STAFF_ATTENDANCE_ROUTES.INDEX).toBe('/admin/admin_staff/staff_attendance');
  });

  it('normalizes empty globalBranchId safely to all in useAdminStaffAttendance', async () => {
    vi.doMock('@/app/frontend_admin/lib/adminBranchContext', () => ({
      useAdminBranch: () => ({ selectedBranchId: '' }),
    }));
    vi.doMock('@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState', () => ({
      useAdminApplicationInfrastructureUrlQueryState: (_k: string, initial: unknown) => [initial, vi.fn()],
    }));
    vi.doMock('@/app/frontend_admin/admin_staff/staff_attendance/hooks/useAdminStaffAttendanceData', () => ({
      useAdminStaffAttendanceData: () => ({
        records: [], rosterSlots: [], leaveRequests: [],
        regularizeRecord: vi.fn(), decideLeave: vi.fn(),
        isRegularizing: false, isDecidingLeave: false, pendingLeaveId: null,
        isLoading: false, isError: false, error: null, errorMessage: '', reload: vi.fn(),
      }),
    }));
    const { useAdminStaffAttendance } = await import('@/app/frontend_admin/admin_staff/staff_attendance/hooks/useAdminStaffAttendance');
    const { result } = renderHook(() => useAdminStaffAttendance());
    expect(result.current.filters.selectedBranchId).toBe('all');
    vi.doUnmock('@/app/frontend_admin/lib/adminBranchContext');
    vi.doUnmock('@/app/frontend_admin/lib/useAdminApplicationInfrastructureUrlQueryState');
    vi.doUnmock('@/app/frontend_admin/admin_staff/staff_attendance/hooks/useAdminStaffAttendanceData');
  });
});
