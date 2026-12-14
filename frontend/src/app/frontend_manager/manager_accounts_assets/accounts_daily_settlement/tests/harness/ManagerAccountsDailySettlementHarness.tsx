'use client';

import {
  createTestQueryClient,
  dailySettlementTestMessages,
} from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerAccountsDailySettlementHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={dailySettlementTestMessages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
