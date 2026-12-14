'use client';

import {
  createTestQueryClient,
  paymentPromisesTestMessages,
} from '@/app/frontend_manager/manager_finance/finance_payment_promises/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerFinancePaymentPromisesHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={paymentPromisesTestMessages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
