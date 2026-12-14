'use client';

import {
  createAttendanceAbsenteeReportTestQueryClient,
  MANAGER_ATTENDANCE_ABSENTEE_REPORT_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerAttendanceAbsenteeReportHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createAttendanceAbsenteeReportTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_ATTENDANCE_ABSENTEE_REPORT_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
