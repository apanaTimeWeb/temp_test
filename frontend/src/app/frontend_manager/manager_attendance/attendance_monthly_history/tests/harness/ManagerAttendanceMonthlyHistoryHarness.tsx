'use client';

import {
  createAttendanceMonthlyHistoryTestQueryClient,
  MANAGER_ATTENDANCE_MONTHLY_HISTORY_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_attendance/attendance_monthly_history/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerAttendanceMonthlyHistoryHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createAttendanceMonthlyHistoryTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_ATTENDANCE_MONTHLY_HISTORY_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
