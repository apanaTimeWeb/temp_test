'use client';

import {
  createFinanceSubscriptionsTestQueryClient,
  MANAGER_FINANCE_SUBSCRIPTIONS_TEST_MESSAGES,
} from '@/app/frontend_manager/manager_finance/finance_subscriptions/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerFinanceSubscriptionsHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createFinanceSubscriptionsTestQueryClient());
  return (
    <NextIntlClientProvider locale="en" messages={MANAGER_FINANCE_SUBSCRIPTIONS_TEST_MESSAGES}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </NextIntlClientProvider>
  );
}
