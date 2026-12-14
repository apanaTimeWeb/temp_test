'use client';

import { createTestQueryClient, renewalsTestMessages } from '@/app/frontend_manager/manager_finance/finance_renewals/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerFinanceRenewalsHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={renewalsTestMessages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
