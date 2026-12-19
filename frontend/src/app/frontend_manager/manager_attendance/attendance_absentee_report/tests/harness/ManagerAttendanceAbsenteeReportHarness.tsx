'use client';

import {
  createAttendanceAbsenteeReportTestQueryClient,
  MANAGER_ATTENDANCE_ABSENTEE_REPORT_TEST_MESSAGES,
  MANAGER_ATTENDANCE_ABSENTEE_REPORT_TEST_MESSAGES_HI,
} from '@/app/frontend_manager/manager_attendance/attendance_absentee_report/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerAttendanceAbsenteeReportHarness({
  children,
  locale = 'en',
}: {
  children: ReactNode;
  locale?: 'en' | 'hi';
}) {
  const [queryClient] = useState(() => createAttendanceAbsenteeReportTestQueryClient());
  const messages =
    locale === 'hi'
      ? MANAGER_ATTENDANCE_ABSENTEE_REPORT_TEST_MESSAGES_HI
      : MANAGER_ATTENDANCE_ABSENTEE_REPORT_TEST_MESSAGES;
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
