'use client';

import {
  complaintsTestMessages,
  createTestQueryClient,
} from '@/app/frontend_manager/manager_communication/communication_complaints/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerCommunicationComplaintsHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={complaintsTestMessages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
