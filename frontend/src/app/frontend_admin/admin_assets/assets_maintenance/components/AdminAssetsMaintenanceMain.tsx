// RESPONSIBILITY: Thin error-bounded shell providing local EN/HI messages until merged into admin_merged locales.
// FLOW: page.tsx -> AdminAssetsMaintenanceMain -> AdminErrorBoundary -> AdminAssetsMaintenancePage

'use client';

import { AdminAssetsMaintenancePage } from '@/app/frontend_admin/admin_assets/assets_maintenance/components/AdminAssetsMaintenancePage';
import enMessages from '@/app/frontend_admin/admin_assets/assets_maintenance/locales/admin_assets_maintenance_en.json';
import hiMessages from '@/app/frontend_admin/admin_assets/assets_maintenance/locales/admin_assets_maintenance_hi.json';
import AdminErrorBoundary from '@/app/frontend_admin/components/ui/admin-primitives/AdminPrimitiveErrorBoundary';
import { NextIntlClientProvider, useLocale, useMessages, useTranslations } from 'next-intl';
import { useMemo } from 'react';

export default function AdminAssetsMaintenanceMain() {
  const tNav = useTranslations('ADMIN_NAVIGATION');
  const locale = useLocale();
  const parentMessages = useMessages();

  const mergedMessages = useMemo(() => {
    const localBundle = locale === 'hi' ? hiMessages : enMessages;
    return {
      ...localBundle,
      ...(parentMessages as Record<string, unknown>),
    };
  }, [locale, parentMessages]);

  return (
    <AdminErrorBoundary
      title={tNav('ROUTE_ERROR_TITLE')}
      description={tNav('ROUTE_ERROR_DESCRIPTION')}
      retryLabel={tNav('ROUTE_ERROR_RETRY')}
    >
      <NextIntlClientProvider locale={locale} messages={mergedMessages}>
        <AdminAssetsMaintenancePage />
      </NextIntlClientProvider>
    </AdminErrorBoundary>
  );
}
