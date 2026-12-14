'use client';

import {
  createTestQueryClient,
  securityDepositsTestMessages,
} from '@/app/frontend_manager/manager_finance/finance_security_deposits/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerFinanceSecurityDepositsHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={securityDepositsTestMessages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
