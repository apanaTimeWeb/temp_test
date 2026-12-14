'use client';

import {
  createTestQueryClient,
  finesPaymentsTestMessages,
} from '@/app/frontend_manager/manager_finance/finance_fines_payments/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerFinanceFinesPaymentsHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={finesPaymentsTestMessages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
