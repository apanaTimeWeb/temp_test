import enMessages from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/locales/manager_attendance_qr_scanner_domain_en.json';
import hiMessages from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/locales/manager_attendance_qr_scanner_domain_hi.json';
import { QueryClient } from '@tanstack/react-query';

export function createAttendanceQrScannerTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export const MANAGER_ATTENDANCE_QR_SCANNER_TEST_MESSAGES = {
  en: enMessages,
  hi: hiMessages,
} as const;
