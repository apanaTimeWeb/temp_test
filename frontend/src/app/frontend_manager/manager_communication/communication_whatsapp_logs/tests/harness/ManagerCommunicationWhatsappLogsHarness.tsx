'use client';

import {
  createTestQueryClient,
  whatsappLogsTestMessages,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_logs/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerCommunicationWhatsappLogsHarness({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={whatsappLogsTestMessages}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
