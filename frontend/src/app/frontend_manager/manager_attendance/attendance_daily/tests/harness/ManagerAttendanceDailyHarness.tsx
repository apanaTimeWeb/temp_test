'use client';

import {
  createAttendanceDailyTestQueryClient,
  MANAGER_ATTENDANCE_DAILY_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_attendance/attendance_daily/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerAttendanceDailyHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createAttendanceDailyTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_ATTENDANCE_DAILY_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
