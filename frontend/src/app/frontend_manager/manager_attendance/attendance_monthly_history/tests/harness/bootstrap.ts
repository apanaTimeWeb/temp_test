import enMessages from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/locales/manager_attendance_monthly_history_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/locales/manager_attendance_monthly_history_domain_hi.json';
import { QueryClient } from '@tanstack/react-query';

export function createAttendanceMonthlyHistoryTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_ATTENDANCE_MONTHLY_HISTORY_TEST_MESSAGES = {
  en: enMessages,
  hi: hiMessages,
} as const;
