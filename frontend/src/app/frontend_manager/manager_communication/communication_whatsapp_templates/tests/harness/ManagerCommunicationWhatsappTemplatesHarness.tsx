'use client';

import {
  createTestQueryClient,
  whatsappTemplatesTestMessages,
} from '@/app/frontend_manager/manager_communication/communication_whatsapp_templates/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerCommunicationWhatsappTemplatesHarness({
  children,
  locale = 'en',
}: {
  children: ReactNode;
  locale?: 'en' | 'hi';
}) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={locale} messages={whatsappTemplatesTestMessages[locale]}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
