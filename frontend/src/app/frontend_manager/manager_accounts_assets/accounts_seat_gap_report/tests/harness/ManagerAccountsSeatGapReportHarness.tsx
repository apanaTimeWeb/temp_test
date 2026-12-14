'use client';

import {
  createTestQueryClient,
  seatGapReportTestMessages,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerAccountsSeatGapReportHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={seatGapReportTestMessages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
