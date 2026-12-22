'use client';

import {
  createTestQueryClient,
  notificationCenterTestMessages,
} from '@/app/frontend_manager/manager_communication/communication_notification_center/tests/harness/bootstrap';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

export function ManagerCommunicationNotificationCenterHarness({
  children,
  locale = 'en',
}: {
  children: ReactNode;
  locale?: 'en' | 'hi';
}) {
  const [queryClient] = useState(() => createTestQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={locale} messages={notificationCenterTestMessages[locale]}>
        {children}
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
