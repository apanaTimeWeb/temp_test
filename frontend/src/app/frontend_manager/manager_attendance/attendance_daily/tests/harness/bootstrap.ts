import enMessages from '@/app/frontend_manager/manager_attendance/attendance_daily/locales/manager_attendance_daily_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_attendance/attendance_daily/locales/manager_attendance_daily_domain_hi.json';
import { QueryClient } from '@tanstack/react-query';

export function createAttendanceDailyTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_ATTENDANCE_DAILY_TEST_MESSAGES = enMessages;
export const MANAGER_ATTENDANCE_DAILY_TEST_MESSAGES_HI = hiMessages;
