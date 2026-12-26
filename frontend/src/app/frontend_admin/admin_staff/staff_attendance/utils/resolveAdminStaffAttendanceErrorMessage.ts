// RESPONSIBILITY: Safe localized error sanitizer and attendance clock-time ISO converter.
import { ADMIN_STAFF_ATTENDANCE_HTTP_STATUS } from '@/app/frontend_admin/admin_staff/staff_attendance/constants/admin_staff_attendance.constants';
import { ApiResponseError } from '@/lib/apiSchema';

export interface StaffAttendanceErrorMessages {
  network: string;
  timeout: string;
  generic: string;
}

const UNSAFE_MESSAGE_PATTERN =
  /(?:sql|prisma|typeorm|postgres|relation\s+"|column\s+"|select\s+.+\s+from|insert\s+into|update\s+.+\s+set|delete\s+from|syntax|stack|traceback|econn|enotfound|typeerror|referenceerror|cannot read|undefined is not|fetch failed|networkerror|exception|internal server error)/i;

const RAW_BACKEND_CODE_PATTERN = /^[A-Z][A-Z0-9_.:-]{3,}$/;

const DEFAULT_MESSAGES: StaffAttendanceErrorMessages = {
  network: 'Network error. Please check your connection and try again.',
  timeout: 'Request timed out. Please try again.',
  generic: 'Unable to complete staff attendance request. Please try again.',
};

export function resolveAdminStaffAttendanceErrorMessage(
  error: unknown,
  messages: Partial<StaffAttendanceErrorMessages> = {},
): string {
  const dict: StaffAttendanceErrorMessages = {
    network: messages.network ?? DEFAULT_MESSAGES.network,
    timeout: messages.timeout ?? DEFAULT_MESSAGES.timeout,
    generic: messages.generic ?? DEFAULT_MESSAGES.generic,
  };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return dict.network;
  }

  if (error instanceof ApiResponseError) {
    if (
      error.statusCode === ADMIN_STAFF_ATTENDANCE_HTTP_STATUS.REQUEST_TIMEOUT ||
      error.statusCode === ADMIN_STAFF_ATTENDANCE_HTTP_STATUS.GATEWAY_TIMEOUT ||
      error.errorCode === 'TIMEOUT'
    ) {
      return dict.timeout;
    }
    if (error.errorCode === 'NETWORK_ERROR') {
      return dict.network;
    }
    if (typeof error.statusCode === 'number' && error.statusCode >= ADMIN_STAFF_ATTENDANCE_HTTP_STATUS.INTERNAL_SERVER_ERROR) {
      return dict.generic;
    }
    const candidate = error.message.trim();
    if (
      candidate.length > 0 &&
      candidate.length <= 180 &&
      !RAW_BACKEND_CODE_PATTERN.test(candidate) &&
      !UNSAFE_MESSAGE_PATTERN.test(candidate)
    ) {
      return candidate;
    }
    return dict.generic;
  }

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('timeout') || lower.includes('aborted')) return dict.timeout;
    if (lower.includes('network') || lower.includes('failed to fetch')) return dict.network;
  }

  return dict.generic;
}

function formatLocalOffsetIso(attendanceDate: string, h: number, min: number): string | undefined {
  const hh = String(h).padStart(2, '0');
  const mm = String(min).padStart(2, '0');
  const d = new Date(`${attendanceDate}T${hh}:${mm}:00`);
  if (Number.isNaN(d.getTime())) return undefined;
  const offsetMin = -d.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const absMin = Math.abs(offsetMin);
  const oh = String(Math.floor(absMin / 60)).padStart(2, '0');
  const om = String(absMin % 60).padStart(2, '0');
  return `${attendanceDate}T${hh}:${mm}:00${sign}${oh}:${om}`;
}

export function toAttendanceIsoTimestampForDate(attendanceDate: string, rawClock?: string): string | undefined {
  const trimmed = rawClock?.trim();
  if (!trimmed) return undefined;
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed) && !Number.isNaN(Date.parse(trimmed))) {
    return trimmed;
  }
  const m12 = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(trimmed);
  if (m12 && m12[1] && m12[2] && m12[3]) {
    let h = Number(m12[1]);
    const min = Number(m12[2]);
    const meridiem = m12[3].toUpperCase();
    if (meridiem === 'PM' && h < 12) h += 12;
    if (meridiem === 'AM' && h === 12) h = 0;
    return formatLocalOffsetIso(attendanceDate, h, min);
  }
  const m24 = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (m24 && m24[1] && m24[2]) {
    const h = Number(m24[1]);
    const min = Number(m24[2]);
    if (h >= 0 && h <= 23 && min >= 0 && min <= 59) {
      return formatLocalOffsetIso(attendanceDate, h, min);
    }
  }
  return undefined;
}

export function toAttendanceApiError(
  res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string },
  fallbackMessage: string,
): ApiResponseError {
  return new ApiResponseError(res.message || fallbackMessage, {
    errorCode: res.errorCode,
    statusCode: res.statusCode,
    requestId: res.requestId,
  });
}

export function toLocalCalendarIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
