'use client';

import {
  createAttendanceQrScannerTestQueryClient,
  MANAGER_ATTENDANCE_QR_SCANNER_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_attendance/attendance_qr_scanner/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerAttendanceQrScannerHarness({
  children,
  locale = 'en',
}: {
  children: ReactNode;
  locale?: 'en' | 'hi';
}) {
  const [queryClient] = useState(() => createAttendanceQrScannerTestQueryClient());
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={MANAGER_ATTENDANCE_QR_SCANNER_TEST_MESSAGES[locale]}
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
