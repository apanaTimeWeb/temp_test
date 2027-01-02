// RESPONSIBILITY: Paginated strict-Zod API client for manager attendance_staff with caller-owned Idempotency-Key (Rule 83).

import { MANAGER_ATTENDANCE_STAFF_API } from '@/app/frontend_manager/manager_attendance/attendance_staff/config/manager_attendance_staff.url_config';
import {
  STAFF_ATTENDANCE_MAX_PAGES,
  STAFF_ATTENDANCE_PAGE_LIMIT,
  type ManagerStaffAttendanceRecord,
  type ManagerStaffAttendanceStatus,
  type ManagerStaffLeaveRecord,
  type ManagerStaffLeaveType,
  type ManagerStaffRosterItem,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/constants/ManagerAttendanceStaffConstants';
import {
  ManagerStaffAttendanceListSchema,
  ManagerStaffAttendanceRecordSchema,
  ManagerStaffLeaveListSchema,
  ManagerStaffLeaveRecordSchema,
  ManagerStaffRosterListSchema,
} from '@/app/frontend_manager/manager_attendance/attendance_staff/schemas/ManagerAttendanceStaffApiSchema';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
import type { z } from 'zod';

async function fetchAllStaffPages<T>(
  baseUrl: string,
  extraParams: Record<string, string | undefined>,
  schema: z.ZodType<T[]>,
  fallbackError: string,
): Promise<T[]> {
  const combined: T[] = [];
  for (let page = 1; page <= STAFF_ATTENDANCE_MAX_PAGES; page += 1) {
    const qs = new URLSearchParams();
    qs.set('page', String(page));
    qs.set('limit', String(STAFF_ATTENDANCE_PAGE_LIMIT));
    for (const [k, v] of Object.entries(extraParams)) {
      if (v) qs.set(k, v);
    }
    const res = await apiFetch<unknown>(`${baseUrl}?${qs.toString()}`, { method: 'GET' });
    if (!res.success) {
      throw new ApiResponseError(res.message || fallbackError, {
        errorCode: res.errorCode,
        statusCode: res.statusCode,
        requestId: res.requestId,
      });
    }
    const parsed = schema.safeParse(res.data);
    if (!parsed.success) {
      throw new ApiResponseError(fallbackError, { requestId: res.requestId });
    }
    combined.push(...parsed.data);
    const hasMore = res.meta?.hasNextPage ?? false;
    if (!hasMore || parsed.data.length === 0) break;
  }
  return combined;
}

export function fetchManagerStaffRoster(branchId?: string | null): Promise<ManagerStaffRosterItem[]> {
  return fetchAllStaffPages(
    MANAGER_ATTENDANCE_STAFF_API.ROSTER,
    { branchId: branchId ?? undefined },
    ManagerStaffRosterListSchema,
    'Failed to load staff roster',
  );
}

export function fetchManagerStaffAttendance(
  date: string,
  branchId?: string | null,
): Promise<ManagerStaffAttendanceRecord[]> {
  return fetchAllStaffPages(
    MANAGER_ATTENDANCE_STAFF_API.LIST,
    { date, branchId: branchId ?? undefined },
    ManagerStaffAttendanceListSchema,
    'Failed to load staff attendance',
  );
}

export function fetchManagerStaffLeaves(branchId?: string | null): Promise<ManagerStaffLeaveRecord[]> {
  return fetchAllStaffPages(
    MANAGER_ATTENDANCE_STAFF_API.LEAVES,
    { branchId: branchId ?? undefined },
    ManagerStaffLeaveListSchema,
    'Failed to load staff leave requests',
  );
}

export async function submitManagerStaffPunch(
  payload: {
    staffId: string;
    attendanceDate: string;
    action: 'CHECK_IN' | 'CHECK_OUT' | 'MARK';
    status?: ManagerStaffAttendanceStatus;
    shiftName?: string;
    note?: string;
    branchId?: string;
  },
  idempotencyKey: string,
): Promise<ManagerStaffAttendanceRecord> {
  const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_STAFF_API.PUNCH, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throw new ApiResponseError(res.message || 'Failed to update staff attendance', {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
      validationErrors: res.validationErrors,
    });
  }
  const parsed = ManagerStaffAttendanceRecordSchema.safeParse(res.data);
  if (!parsed.success) {
    throw new ApiResponseError('Unexpected staff attendance response', { requestId: res.requestId });
  }
  return parsed.data;
}

export async function createManagerStaffLeave(
  payload: {
    staffId: string;
    fromDate: string;
    toDate: string;
    leaveType: ManagerStaffLeaveType;
    reason: string;
    branchId?: string;
  },
  idempotencyKey: string,
): Promise<ManagerStaffLeaveRecord> {
  const res = await apiFetch<unknown>(MANAGER_ATTENDANCE_STAFF_API.LEAVES, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throw new ApiResponseError(res.message || 'Failed to submit leave request', {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
      validationErrors: res.validationErrors,
    });
  }
  const parsed = ManagerStaffLeaveRecordSchema.safeParse(res.data);
  if (!parsed.success) {
    throw new ApiResponseError('Unexpected leave request response', { requestId: res.requestId });
  }
  return parsed.data;
}
