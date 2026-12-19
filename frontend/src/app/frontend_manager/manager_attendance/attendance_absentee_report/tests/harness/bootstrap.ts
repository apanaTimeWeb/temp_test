import enMessages from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/locales/manager_attendance_absentee_report_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/locales/manager_attendance_absentee_report_domain_hi.json';
import { QueryClient } from '@tanstack/react-query';

export function createAttendanceAbsenteeReportTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_ATTENDANCE_ABSENTEE_REPORT_TEST_MESSAGES = enMessages;
export const MANAGER_ATTENDANCE_ABSENTEE_REPORT_TEST_MESSAGES_HI = hiMessages;
