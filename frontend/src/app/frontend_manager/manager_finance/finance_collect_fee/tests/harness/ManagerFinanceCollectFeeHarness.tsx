'use client';

import {
  createFinanceCollectFeeTestQueryClient,
  MANAGER_FINANCE_COLLECT_FEE_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerFinanceCollectFeeHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createFinanceCollectFeeTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_FINANCE_COLLECT_FEE_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
