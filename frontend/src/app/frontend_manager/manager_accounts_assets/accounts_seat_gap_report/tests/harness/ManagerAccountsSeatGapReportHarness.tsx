'use client';

import {
  createTestQueryClient,
  seatGapReportTestMessages,
  seatGapReportTestMessagesHi,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

interface Props {
  children: ReactNode;
  locale?: 'en' | 'hi';
}

export function ManagerAccountsSeatGapReportHarness({ children, locale = 'en' }: Props) {
  const [queryClient] = useState(() => createTestQueryClient());
  const messages = locale === 'hi' ? seatGapReportTestMessagesHi : seatGapReportTestMessages;
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={locale} messages={messages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
