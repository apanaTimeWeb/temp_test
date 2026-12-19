'use client';
// RESPONSIBILITY: Standalone host-neutral test harness mounting dashboard_overview with QueryClientProvider and NextIntlClientProvider.
import enMessages from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_en.json';
import hiMessages from '@/app/frontend_admin/admin_dashboard/dashboard_overview/locales/admin_dashboard_overview_hi.json';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState, type ReactNode } from 'react';

export interface AdminDashboardOverviewHarnessProps {
  children: ReactNode;
  locale?: 'en' | 'hi';
}

/**
 * Isolated mounting wrapper enabling unit/component tests and standalone preview
 * across English and Hindi locales without requiring full host bootstrap.
 */
export default function AdminDashboardOverviewHarness({
  children,
  locale = 'en',
}: AdminDashboardOverviewHarnessProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false },
        },
      }),
  );
  const messages = locale === 'hi' ? hiMessages : enMessages;

  return (
    <div data-testid="admin-dashboard-dashboard-overview-harness">
      <QueryClientProvider client={queryClient}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </QueryClientProvider>
    </div>
  );
}
