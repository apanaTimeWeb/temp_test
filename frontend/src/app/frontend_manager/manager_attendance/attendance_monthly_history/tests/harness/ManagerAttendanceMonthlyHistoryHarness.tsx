'use client';

import {
  createAttendanceMonthlyHistoryTestQueryClient,
  MANAGER_ATTENDANCE_MONTHLY_HISTORY_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerAttendanceMonthlyHistoryHarness({
  children,
  locale = 'en',
}: {
  children: ReactNode;
  locale?: 'en' | 'hi';
}) {
  const [queryClient] = useState(() => createAttendanceMonthlyHistoryTestQueryClient());
  return (
    <NextIntlClientProvider
      locale={locale}
      messages={MANAGER_ATTENDANCE_MONTHLY_HISTORY_TEST_MESSAGES[locale]}
    >
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
